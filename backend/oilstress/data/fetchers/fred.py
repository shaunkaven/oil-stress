"""FRED market data fetcher."""

from __future__ import annotations

import json
import os
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import quote, urlencode

from oilstress.config.loader import AppConfig, load_config
from oilstress.data.http import fetch_bytes
from oilstress.data.manifest import append_raw_manifest, sha256_bytes
from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import write_json_atomic


def fred_url(series_id: str) -> str:
    base_url = os.getenv("FRED_BASE_URL", "https://api.stlouisfed.org/fred")
    api_key = os.getenv("FRED_API_KEY", "")
    params = {"series_id": series_id, "file_type": "json"}
    if api_key:
        params["api_key"] = api_key
    return f"{base_url}/series/observations?{urlencode(params)}"


def fetch_fred(config: AppConfig | None = None) -> list[dict[str, object]]:
    if not os.getenv("FRED_API_KEY"):
        return []

    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    config = config or load_config()
    fetched: list[dict[str, object]] = []
    fetch_date = datetime.now(UTC).date().isoformat()

    for metric_id, metric in config.metrics.items():
        series_id = metric.get("fred_series_id")
        if not series_id:
            continue
        response = fetch_bytes(fred_url(series_id))
        raw_dir = paths.raw / "fred" / series_id
        raw_path = raw_dir / f"{fetch_date}_response.json"
        raw_payload = json.loads(response.content.decode("utf-8"))
        write_json_atomic(raw_path, raw_payload)
        manifest = append_raw_manifest(
            paths.root,
            {
                "source_id": "fred",
                "source_confidence": "MARKET",
                "metric_id": metric_id,
                "source_key": series_id,
                "source_url": fred_url(series_id).split("&api_key=")[0],
                "local_path": str(raw_path),
                "http_status": response.status,
                "content_type": response.content_type,
                "content_length": len(response.content),
                "sha256": sha256_bytes(response.content),
                "etag": response.etag,
                "last_modified": response.last_modified,
                "parser": "fred_json_v1",
                "parser_status": "pending",
            },
        )
        fetched.append(manifest)
    return fetched

