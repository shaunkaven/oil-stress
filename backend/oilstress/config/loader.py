"""YAML configuration loader and registry validation."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml

from oilstress.settings import load_settings


@dataclass(frozen=True)
class AppConfig:
    sources: dict[str, Any]
    metrics: dict[str, Any]
    alerts: dict[str, Any]
    floors: dict[str, Any]


def load_yaml(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        payload = yaml.safe_load(handle) or {}
    if not isinstance(payload, dict):
        raise ValueError(f"{path} must contain a YAML mapping")
    return payload


def load_config() -> AppConfig:
    settings = load_settings()
    config_dir = settings.config_dir
    sources = load_yaml(config_dir / "sources.yaml").get("sources", {})
    metrics = load_yaml(config_dir / "series_registry.yaml").get("metrics", {})
    alerts = load_yaml(config_dir / "alerts.yaml").get("alerts", {})
    floors = load_yaml(config_dir / "floors.yaml").get("floors", {})
    return AppConfig(sources=sources, metrics=metrics, alerts=alerts, floors=floors)


def validate_config(config: AppConfig | None = None) -> list[str]:
    """Return validation errors for source and metric registries."""

    config = config or load_config()
    errors: list[str] = []
    allowed_confidence = {
        "OFFICIAL",
        "PREVIEW",
        "MARKET",
        "SHIPPING_ESTIMATE",
        "SCENARIO",
        "CONFIG_ASSUMPTION",
        "DERIVED",
    }

    if not config.sources:
        errors.append("sources.yaml has no sources")
    if not config.metrics:
        errors.append("series_registry.yaml has no metrics")

    for metric_id, metric in config.metrics.items():
        for field in ("label", "category", "unit_source", "unit_display", "cadence", "confidence"):
            if field not in metric:
                errors.append(f"{metric_id} missing {field}")
        if metric.get("confidence") not in allowed_confidence:
            errors.append(f"{metric_id} has invalid confidence {metric.get('confidence')}")
        for source_id in metric.get("source_priority", []):
            if source_id not in config.sources:
                errors.append(f"{metric_id} references unknown source {source_id}")
        if "eia_open_data" in metric.get("source_priority", []) and not metric.get("eia_series_id"):
            errors.append(f"{metric_id} is EIA-backed but missing eia_series_id")
        if "fred" in metric.get("source_priority", []) and not metric.get("fred_series_id"):
            errors.append(f"{metric_id} is FRED-backed but missing fred_series_id")

    return errors

