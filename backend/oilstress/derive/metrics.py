"""Derived dashboard artifact builders."""

from __future__ import annotations

import math
from collections import defaultdict
from datetime import UTC, datetime
from statistics import mean
from typing import Any

from oilstress.config.loader import AppConfig, load_config
from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import read_json, write_json_atomic


def _percentile_rank(values: list[float], current: float) -> float:
    if not values:
        return 0.0
    below_or_equal = sum(1 for value in values if value <= current)
    return round((below_or_equal / len(values)) * 100.0, 1)


def _floor(values: list[float]) -> float:
    if not values:
        return 0.0
    sorted_values = sorted(values)
    index = max(0, math.floor((len(sorted_values) - 1) * 0.05))
    return round(sorted_values[index], 1)


def _weeks_to_floor(current: float, floor: float, draw: float) -> float | None:
    if current <= floor:
        return 0.0
    if draw <= 0:
        return None
    return round((current - floor) / draw, 1)


def _records_by_metric(records: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for record in records:
        grouped[record["metric_id"]].append(record)
    for metric_records in grouped.values():
        metric_records.sort(key=lambda item: item["period_end"])
    return grouped


def derive_all(config: AppConfig | None = None) -> dict[str, Any]:
    """Build dashboard-ready latest JSON artifacts from normalized records."""

    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    config = config or load_config()
    normalized_path = paths.normalized / "timeseries" / "metrics.json"
    if not normalized_path.exists():
        raise FileNotFoundError(f"Missing normalized data: {normalized_path}")

    payload = read_json(normalized_path)
    records = payload.get("records", [])
    grouped = _records_by_metric(records)
    generated_at = datetime.now(UTC).isoformat()
    kpis: list[dict[str, Any]] = []
    stress_series: list[dict[str, Any]] = []
    latest_week = None

    for metric_id, metric in config.metrics.items():
        metric_records = grouped.get(metric_id, [])
        if not metric_records:
            continue
        latest = metric_records[-1]
        previous = metric_records[-2] if len(metric_records) > 1 else None
        values = [float(record["normalized_value"]) for record in metric_records]
        changes = [
            float(metric_records[index]["normalized_value"]) - float(metric_records[index - 1]["normalized_value"])
            for index in range(1, len(metric_records))
        ]
        wow_change = changes[-1] if changes else 0.0
        four_week_avg_change = mean(changes[-4:]) if changes else 0.0
        floor_value = _floor(values)
        current = float(latest["normalized_value"])
        draw_rate = max(0.0, -four_week_avg_change)
        weeks = _weeks_to_floor(current, floor_value, draw_rate)
        latest_week = max(latest_week or latest["period_end"], latest["period_end"])

        summary = {
            "metric_id": metric_id,
            "label": metric["label"],
            "group": metric["category"],
            "value": round(current, 3),
            "unit": metric["unit_display"],
            "wow_change": round(wow_change, 3),
            "wow_change_unit": metric["unit_display"],
            "wow_pct_change": round((wow_change / float(previous["normalized_value"])) * 100.0, 2)
            if previous and float(previous["normalized_value"]) != 0
            else 0.0,
            "four_week_avg_change": round(four_week_avg_change, 3),
            "eight_week_avg_change": round(mean(changes[-8:]), 3) if changes else 0.0,
            "draw_streak_weeks": _draw_streak(changes),
            "historical_percentile": _percentile_rank(values, current),
            "seasonal_percentile_5y": _percentile_rank(values[-260:], current),
            "selected_floor_method": "historical_p05",
            "selected_floor_value": floor_value,
            "weeks_to_floor": weeks,
            "source_confidence": latest["source_confidence"],
            "source_id": latest["source_id"],
            "source_label": latest["source_id"],
            "source_freshness": "fresh",
            "last_updated_utc": latest["updated_at_utc"],
            "latest_report_week_end": latest["report_week_end"],
            "flags": ["official" if latest["source_confidence"] == "OFFICIAL" else "market"],
        }
        if metric.get("include_in_kpis"):
            kpis.append(summary)

        if metric.get("include_in_stress_chart") and metric["category"] == "inventory":
            projection = []
            for index in range(1, 27):
                projection.append(
                    {
                        "period_end": f"week+{index}",
                        "value": round(current - (draw_rate * index), 3),
                    }
                )
            stress_series.append(
                {
                    "metric_id": metric_id,
                    "label": metric["label"],
                    "source_confidence": latest["source_confidence"],
                    "points": [
                        {"period_end": record["period_end"], "value": round(float(record["normalized_value"]), 3)}
                        for record in metric_records[-520:]
                    ],
                    "floor": {
                        "method": "historical_p05",
                        "label": "Historical 5th percentile",
                        "value": floor_value,
                        "source_confidence": "DERIVED",
                    },
                    "projection": projection,
                }
            )

    freshness = {
        "latest_eia_report_week_end": latest_week,
        "latest_eia_release_date": None,
        "latest_successful_refresh_utc": generated_at,
        "stale_sources": [],
        "warnings": [],
    }
    write_json_atomic(paths.latest / "kpis.json", {"generated_at_utc": generated_at, "data_freshness": freshness, "kpis": kpis})
    write_json_atomic(
        paths.latest / "stress_chart.json",
        {
            "generated_at_utc": generated_at,
            "data_freshness": freshness,
            "default_metric_id": "commercial_crude_ex_spr",
            "unit": "MMbbl",
            "series": stress_series,
        },
    )
    write_json_atomic(paths.latest / "source_status.json", _source_status(generated_at, latest_week, freshness))
    write_json_atomic(paths.latest / "alerts.json", _alerts(generated_at, freshness, kpis))
    write_json_atomic(paths.latest / "metric_summaries.json", {"generated_at_utc": generated_at, "metrics": kpis})
    write_json_atomic(paths.latest / "market_strip.json", _market_strip(generated_at, freshness, grouped, config))
    write_json_atomic(paths.latest / "waterfall.json", _waterfall(generated_at, freshness, kpis))
    write_json_atomic(paths.latest / "capacity_utilization.json", _capacity_utilization(generated_at, freshness, kpis, paths))
    write_json_atomic(paths.latest / "hormuz_panel.json", _disabled_panel(generated_at, freshness, "portwatch"))
    write_json_atomic(paths.latest / "comparison_api_eia.json", _disabled_panel(generated_at, freshness, "api_wsb"))
    return {"kpis": kpis, "stress_series": stress_series}


def _draw_streak(changes: list[float]) -> int:
    streak = 0
    for change in reversed(changes):
        if change < 0:
            streak += 1
        else:
            break
    return streak


def _source_status(generated_at: str, latest_week: str | None, freshness: dict[str, Any]) -> dict[str, Any]:
    return {
        "generated_at_utc": generated_at,
        "latest_eia_report_week_end": latest_week,
        "latest_eia_release_date": None,
        "latest_successful_refresh_utc": generated_at,
        "sources": [
            {
                "source_id": "eia_open_data",
                "confidence": "OFFICIAL",
                "enabled": True,
                "status": "fresh" if latest_week else "unknown",
                "last_success_utc": generated_at,
                "latest_period": latest_week,
                "latest_raw_file": None,
                "warnings": [],
            }
        ],
        "jobs": [{"job_id": "derive", "last_status": "success", "last_run_utc": generated_at, "duration_seconds": 0.0}],
        "warnings": freshness.get("warnings", []),
    }


def _alerts(generated_at: str, freshness: dict[str, Any], kpis: list[dict[str, Any]]) -> dict[str, Any]:
    alerts = []
    for kpi in kpis:
        severity = None
        if kpi["weeks_to_floor"] is not None and kpi["weeks_to_floor"] <= 4:
            severity = "critical"
        elif kpi["historical_percentile"] <= 10:
            severity = "warning"
        elif kpi["historical_percentile"] <= 25:
            severity = "watch"
        if severity:
            alerts.append(
                {
                    "alert_id": f"{kpi['metric_id']}-{severity}",
                    "severity": severity,
                    "metric_id": kpi["metric_id"],
                    "title": f"{kpi['label']} stress signal",
                    "message": f"{kpi['label']} is at the {kpi['historical_percentile']} historical percentile.",
                    "triggered_at_utc": generated_at,
                    "source_confidence": "DERIVED",
                    "status": "active",
                }
            )
    return {"generated_at_utc": generated_at, "data_freshness": freshness, "alerts": alerts}


def _market_strip(
    generated_at: str, freshness: dict[str, Any], grouped: dict[str, list[dict[str, Any]]], config: AppConfig
) -> dict[str, Any]:
    cards = []
    for metric_id, metric in config.metrics.items():
        if not metric.get("include_in_market_strip"):
            continue
        records = grouped.get(metric_id, [])
        if records:
            latest = records[-1]
            cards.append(
                {
                    "metric_id": metric_id,
                    "label": metric["label"],
                    "value": latest["normalized_value"],
                    "unit": metric["unit_display"],
                    "period_end": latest["period_end"],
                    "source_confidence": latest["source_confidence"],
                    "status": "fresh",
                }
            )
        else:
            cards.append(
                {
                    "metric_id": metric_id,
                    "label": metric["label"],
                    "value": None,
                    "unit": metric["unit_display"],
                    "period_end": None,
                    "source_confidence": "MARKET",
                    "status": "disabled_or_missing",
                }
            )
    return {"generated_at_utc": generated_at, "data_freshness": freshness, "cards": cards}


def _waterfall(generated_at: str, freshness: dict[str, Any], kpis: list[dict[str, Any]]) -> dict[str, Any]:
    contributions = [
        {
            "metric_id": kpi["metric_id"],
            "label": kpi["label"],
            "change": kpi["wow_change"],
            "unit": kpi["wow_change_unit"],
            "source_confidence": kpi["source_confidence"],
        }
        for kpi in kpis
        if kpi["metric_id"] in {"commercial_crude_ex_spr", "crude_imports_total", "crude_exports", "refinery_crude_inputs"}
    ]
    return {"generated_at_utc": generated_at, "data_freshness": freshness, "contributions": contributions}


def _capacity_utilization(
    generated_at: str, freshness: dict[str, Any], kpis: list[dict[str, Any]], paths: DataPaths
) -> dict[str, Any]:
    capacity_path = paths.normalized / "capacity" / "crude_storage_capacity.json"
    if not capacity_path.exists():
        return {
            "generated_at_utc": generated_at,
            "data_freshness": {
                **freshness,
                "warnings": [*freshness.get("warnings", []), "EIA storage capacity baseline has not been fetched yet."],
            },
            "status": "missing",
            "source": None,
            "items": [],
        }

    capacity_payload = read_json(capacity_path)
    capacity_by_region = {item["region_id"]: item for item in capacity_payload.get("records", [])}
    kpi_by_metric = {kpi["metric_id"]: kpi for kpi in kpis}
    region_metrics = [
        ("us", "commercial_crude_ex_spr"),
        ("padd1", "commercial_crude_ex_spr_padd1"),
        ("padd2", "commercial_crude_ex_spr_padd2"),
        ("padd3", "commercial_crude_ex_spr_padd3"),
        ("padd4", "commercial_crude_ex_spr_padd4"),
        ("padd5", "commercial_crude_ex_spr_padd5"),
        ("cushing", "cushing_crude_stocks"),
    ]
    items = []
    for region_id, metric_id in region_metrics:
        capacity = capacity_by_region.get(region_id)
        kpi = kpi_by_metric.get(metric_id)
        if not capacity or not kpi:
            continue
        working_capacity = capacity.get("working_capacity_mmbbl")
        inventory = kpi.get("value")
        utilization = round((inventory / working_capacity) * 100.0, 1) if working_capacity and inventory is not None else None
        spare_capacity = round(working_capacity - inventory, 1) if working_capacity and inventory is not None else None
        items.append(
            {
                "region_id": region_id,
                "label": capacity["label"],
                "metric_id": metric_id,
                "inventory_mmbbl": inventory,
                "working_capacity_mmbbl": working_capacity,
                "net_available_shell_capacity_mmbbl": capacity.get("net_available_shell_capacity_mmbbl"),
                "spare_working_capacity_mmbbl": spare_capacity,
                "utilization_pct": utilization,
                "capacity_as_of_date": capacity.get("as_of_date"),
                "inventory_period_end": kpi.get("latest_report_week_end"),
                "source_confidence": "OFFICIAL",
            }
        )

    return {
        "generated_at_utc": generated_at,
        "data_freshness": freshness,
        "status": "ok" if items else "empty",
        "source": capacity_payload.get("source"),
        "items": items,
    }


def _disabled_panel(generated_at: str, freshness: dict[str, Any], source_id: str) -> dict[str, Any]:
    return {
        "generated_at_utc": generated_at,
        "data_freshness": {
            **freshness,
            "warnings": [*freshness.get("warnings", []), f"{source_id} is not configured or has no local data yet."],
        },
        "status": "disabled_or_missing",
        "source_id": source_id,
        "items": [],
    }
