from pathlib import Path

from oilstress.config.loader import AppConfig
from oilstress.data.normalize import normalize_all
from oilstress.derive.metrics import derive_all
from oilstress.storage.atomic import read_json, write_json_atomic


def test_normalize_and_derive_from_eia_raw_fixture(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))
    source_key = "WCESTUS1"
    raw_path = tmp_path / "raw" / "eia" / "series" / f"source_key={source_key}" / "2026-06-01_response.json"
    write_json_atomic(
        raw_path,
        {
            "response": {
                "data": [
                    {"period": "2026-05-08", "value": 446100},
                    {"period": "2026-05-15", "value": 445000},
                    {"period": "2026-05-22", "value": 441700},
                ]
            }
        },
    )
    config = AppConfig(
        sources={"eia_open_data": {"confidence": "OFFICIAL"}},
        metrics={
            "commercial_crude_ex_spr": {
                "label": "Commercial Crude Stocks Excluding SPR",
                "category": "inventory",
                "source_priority": ["eia_open_data"],
                "eia_series_id": "PET.WCESTUS1.W",
                "eia_source_key": source_key,
                "unit_source": "Mbbl",
                "unit_display": "MMbbl",
                "cadence": "weekly",
                "confidence": "OFFICIAL",
                "include_in_kpis": True,
                "include_in_stress_chart": True,
            }
        },
        alerts={},
        floors={},
    )

    records = normalize_all(config)
    result = derive_all(config)

    assert len(records) == 3
    assert records[-1]["normalized_value"] == 441.7
    assert result["kpis"][0]["metric_id"] == "commercial_crude_ex_spr"
    assert (tmp_path / "derived" / "latest" / "kpis.json").exists()
    assert read_json(tmp_path / "derived" / "latest" / "stress_chart.json")["series"][0]["points"][-1]["value"] == 441.7

