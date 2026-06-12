from pathlib import Path

from oilstress.storage.atomic import write_json_atomic


def write_dashboard_fixtures(root: Path) -> None:
    latest = root / "derived" / "latest"
    write_json_atomic(
        latest / "source_status.json",
        {
            "generated_at_utc": "2026-06-01T12:00:00Z",
            "latest_eia_report_week_end": "2026-05-22",
            "latest_eia_release_date": "2026-05-28",
            "latest_successful_refresh_utc": "2026-06-01T11:55:00Z",
            "sources": [],
            "jobs": [],
            "warnings": [],
        },
    )
    write_json_atomic(
        latest / "kpis.json",
        {
            "generated_at_utc": "2026-06-01T12:00:00Z",
            "data_freshness": {"warnings": []},
            "kpis": [{"metric_id": "commercial_crude_ex_spr", "value": 441.7, "unit": "MMbbl"}],
        },
    )
    write_json_atomic(
        latest / "stress_chart.json",
        {
            "generated_at_utc": "2026-06-01T12:00:00Z",
            "data_freshness": {"warnings": []},
            "series": [{"metric_id": "commercial_crude_ex_spr", "points": []}],
        },
    )
    write_json_atomic(
        latest / "alerts.json",
        {
            "generated_at_utc": "2026-06-01T12:00:00Z",
            "data_freshness": {"warnings": []},
            "alerts": [],
        },
    )

