"""Dashboard read endpoints backed by local derived files."""

from __future__ import annotations

import csv
from io import StringIO

from fastapi import APIRouter
from fastapi.responses import Response

from oilstress.api.local_files import read_latest_json
from oilstress.config.loader import load_config
from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import read_json

router = APIRouter(tags=["dashboard"])


@router.get("/status")
def status() -> dict[str, object]:
    """Return source and job status from `derived/latest/source_status.json`."""

    status_payload = read_latest_json("source_status.json", required=False)
    if status_payload is None:
        return {
            "generated_at_utc": None,
            "latest_eia_report_week_end": None,
            "latest_eia_release_date": None,
            "latest_successful_refresh_utc": None,
            "sources": [],
            "jobs": [],
            "warnings": ["No source status artifact exists yet."],
        }
    return status_payload


@router.get("/kpis")
def kpis() -> dict[str, object]:
    """Return KPI summaries from `derived/latest/kpis.json`."""

    return read_latest_json("kpis.json")


@router.get("/stress-chart")
def stress_chart() -> dict[str, object]:
    """Return stress chart data from `derived/latest/stress_chart.json`."""

    return read_latest_json("stress_chart.json")


@router.get("/alerts")
def alerts() -> dict[str, object]:
    """Return active alerts from `derived/latest/alerts.json`."""

    return read_latest_json("alerts.json")


@router.get("/metrics")
def metrics() -> dict[str, object]:
    """Return configured metric metadata."""

    config = load_config()
    return {"metrics": [{"metric_id": metric_id, **metric} for metric_id, metric in config.metrics.items()]}


@router.get("/sources")
def sources() -> dict[str, object]:
    """Return source registry plus current status."""

    config = load_config()
    status_payload = read_latest_json("source_status.json", required=False) or {"sources": []}
    return {"sources": config.sources, "status": status_payload.get("sources", [])}


@router.get("/timeseries")
def timeseries() -> dict[str, object]:
    """Return normalized time-series records from the local normalized store."""

    settings = load_settings()
    path = DataPaths.from_root(settings.data_root).normalized / "timeseries" / "metrics.json"
    if not path.exists():
        return {"generated_at_utc": None, "records": []}
    return read_json(path)


@router.get("/export.csv")
def export_csv() -> Response:
    """Export normalized local observations as CSV."""

    payload = timeseries()
    records = payload.get("records", [])
    output = StringIO()
    fieldnames = [
        "metric_id",
        "metric_label",
        "period_end",
        "normalized_value",
        "normalized_unit",
        "source_id",
        "source_confidence",
    ]
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    for record in records:
        writer.writerow({field: record.get(field) for field in fieldnames})
    return Response(content=output.getvalue(), media_type="text/csv")


@router.get("/waterfall")
def waterfall() -> dict[str, object]:
    return read_latest_json("waterfall.json", required=False) or {
        "status": "missing",
        "contributions": [],
        "data_freshness": {"warnings": ["Waterfall artifact has not been derived yet."]},
    }


@router.get("/market-strip")
def market_strip() -> dict[str, object]:
    return read_latest_json("market_strip.json", required=False) or {
        "status": "missing",
        "cards": [],
        "data_freshness": {"warnings": ["Market strip artifact has not been derived yet."]},
    }


@router.get("/capacity-utilization")
def capacity_utilization() -> dict[str, object]:
    return read_latest_json("capacity_utilization.json", required=False) or {
        "status": "missing",
        "source": None,
        "items": [],
        "data_freshness": {"warnings": ["Capacity utilization artifact has not been derived yet."]},
    }


@router.get("/hormuz")
def hormuz() -> dict[str, object]:
    return read_latest_json("hormuz_panel.json", required=False) or {
        "status": "disabled_or_missing",
        "items": [],
        "data_freshness": {"warnings": ["Hormuz source is not configured or has no local data yet."]},
    }


@router.get("/comparison/api-eia")
def comparison_api_eia() -> dict[str, object]:
    return read_latest_json("comparison_api_eia.json", required=False) or {
        "status": "disabled_or_missing",
        "items": [],
        "data_freshness": {"warnings": ["API WSB source is not configured or has no local data yet."]},
    }
