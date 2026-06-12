from oilstress.config.loader import AppConfig
from oilstress.data.fetchers import eia_series
from oilstress.data.http import HttpResponse


def test_eia_fetcher_archives_raw_response(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))
    monkeypatch.setenv("EIA_API_KEY", "test-key")

    def fake_fetch(url: str):
        return HttpResponse(
            url=url,
            status=200,
            content=b'{"response":{"data":[{"period":"2026-05-22","value":441700}]}}',
            content_type="application/json",
            etag="abc",
            last_modified=None,
        )

    monkeypatch.setattr(eia_series, "fetch_bytes", fake_fetch)
    config = AppConfig(
        sources={"eia_open_data": {"confidence": "OFFICIAL"}},
        metrics={
            "commercial_crude_ex_spr": {
                "label": "Commercial Crude Stocks Excluding SPR",
                "category": "inventory",
                "source_priority": ["eia_open_data"],
                "eia_series_id": "PET.WCESTUS1.W",
                "eia_source_key": "WCESTUS1",
                "unit_source": "Mbbl",
                "unit_display": "MMbbl",
                "cadence": "weekly",
                "confidence": "OFFICIAL",
            }
        },
        alerts={},
        floors={},
    )

    manifests = eia_series.fetch_eia_series(config)

    assert len(manifests) == 1
    assert (tmp_path / "raw" / "eia" / "series" / "source_key=WCESTUS1").exists()
    assert (tmp_path / "manifests" / "raw_file_index.jsonl").exists()
