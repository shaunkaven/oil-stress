"""EIA Open Data series fetcher."""

from __future__ import annotations

import json
import os
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import quote

from oilstress.config.loader import AppConfig, load_config
from oilstress.data.http import fetch_bytes
from oilstress.data.manifest import append_raw_manifest, sha256_bytes
from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import write_json_atomic


def eia_series_url(series_id: str) -> str:
    base_url = os.getenv("EIA_BASE_URL", "https://api.eia.gov/v2")
    api_key = os.getenv("EIA_API_KEY", "")
    url = f"{base_url}/seriesid/{quote(series_id, safe='')}"
    if api_key:
        url = f"{url}?api_key={quote(api_key)}"
    return url


def fetch_eia_series(config: AppConfig | None = None, *, source: str = "eia_series") -> list[dict[str, object]]:
    """Fetch configured EIA series and archive raw JSON responses."""

    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    config = config or load_config()
    fetched: list[dict[str, object]] = []
    fetch_date = datetime.now(UTC).date().isoformat()

    for metric_id, metric in config.metrics.items():
        series_id = metric.get("eia_series_id")
        source_key = metric.get("eia_source_key") or series_id
        if not series_id or "eia_open_data" not in metric.get("source_priority", []):
            continue

        url = eia_series_url(series_id)
        response = fetch_bytes(url)
        raw_dir = paths.raw / "eia" / "series" / f"source_key={source_key}"
        raw_path = raw_dir / f"{fetch_date}_response.json"
        raw_payload = json.loads(response.content.decode("utf-8"))
        write_json_atomic(raw_path, raw_payload)

        manifest = append_raw_manifest(
            paths.root,
            {
                "source_id": "eia_open_data",
                "source_confidence": "OFFICIAL",
                "metric_id": metric_id,
                "source_key": source_key,
                "source_url": url.split("?api_key=")[0],
                "local_path": str(raw_path),
                "http_status": response.status,
                "content_type": response.content_type,
                "content_length": len(response.content),
                "sha256": sha256_bytes(response.content),
                "etag": response.etag,
                "last_modified": response.last_modified,
                "parser": "eia_series_json_v1",
                "parser_status": "pending",
            },
        )
        fetched.append(manifest)

    return fetched

