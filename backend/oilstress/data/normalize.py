"""Normalize archived raw provider responses into canonical local records."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from oilstress.config.loader import AppConfig, load_config
from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import read_json, write_json_atomic


def normalize_value(value: float, unit_source: str, unit_display: str) -> float:
    """Convert source units into UI units."""

    if unit_source in {"Mbbl", "kb/d"} and unit_display in {"MMbbl", "mb/d"}:
        return value / 1000.0
    return value


def _extract_eia_rows(payload: dict[str, Any]) -> list[dict[str, Any]]:
    response = payload.get("response", payload)
    data = response.get("data", [])
    if isinstance(data, dict):
        data = data.get("data", [])
    if not isinstance(data, list):
        return []
    rows = []
    for row in data:
        if not isinstance(row, dict):
            continue
        period = row.get("period") or row.get("date")
        value = row.get("value")
        if value in (None, "", "NA") or not period:
            continue
        try:
            rows.append({"period": str(period), "value": float(value)})
        except (TypeError, ValueError):
            continue
    return rows


def _extract_fred_rows(payload: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for row in payload.get("observations", []):
        value = row.get("value")
        if value in (None, ".", ""):
            continue
        try:
            rows.append({"period": str(row["date"]), "value": float(value)})
        except (KeyError, TypeError, ValueError):
            continue
    return rows


def _latest_raw_file(directory: Path) -> Path | None:
    files = sorted(directory.glob("*_response.json"))
    return files[-1] if files else None


def normalize_all(config: AppConfig | None = None) -> list[dict[str, Any]]:
    """Normalize all currently archived raw responses into one JSON record set."""

    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    config = config or load_config()
    records: list[dict[str, Any]] = []
    normalized_at = datetime.now(UTC).isoformat()

    for metric_id, metric in config.metrics.items():
        raw_file: Path | None = None
        rows: list[dict[str, Any]] = []
        source_id = ""
        source_key = ""

        if metric.get("eia_source_key"):
            source_key = metric["eia_source_key"]
            raw_file = _latest_raw_file(paths.raw / "eia" / "series" / f"source_key={source_key}")
            if raw_file:
                rows = _extract_eia_rows(read_json(raw_file))
                source_id = "eia_open_data"
        elif metric.get("fred_series_id"):
            source_key = metric["fred_series_id"]
            raw_file = _latest_raw_file(paths.raw / "fred" / source_key)
            if raw_file:
                rows = _extract_fred_rows(read_json(raw_file))
                source_id = "fred"

        for row in rows:
            normalized = normalize_value(float(row["value"]), metric["unit_source"], metric["unit_display"])
            records.append(
                {
                    "metric_id": metric_id,
                    "metric_label": metric["label"],
                    "period_start": None,
                    "period_end": row["period"],
                    "period_type": "weekly" if metric.get("cadence") == "weekly" else "daily",
                    "report_week_end": row["period"] if metric.get("cadence") == "weekly" else None,
                    "release_date": None,
                    "value": float(row["value"]),
                    "unit": metric["unit_source"],
                    "normalized_value": normalized,
                    "normalized_unit": metric["unit_display"],
                    "source_id": source_id,
                    "source_key": source_key,
                    "source_confidence": metric["confidence"],
                    "source_url": None,
                    "raw_file_id": None,
                    "raw_file_path": str(raw_file) if raw_file else None,
                    "fetched_at_utc": None,
                    "updated_at_utc": normalized_at,
                    "is_latest_for_period": True,
                    "quality_flags": [],
                    "notes": None,
                }
            )

    records.sort(key=lambda item: (item["metric_id"], item["period_end"]))
    out_path = paths.normalized / "timeseries" / "metrics.json"
    write_json_atomic(
        out_path,
        {
            "generated_at_utc": normalized_at,
            "records": records,
        },
    )
    return records

