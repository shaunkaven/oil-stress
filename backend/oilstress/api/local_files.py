"""Read dashboard-ready API artifacts from the local derived data directory."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import HTTPException

from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import read_json


def latest_dir() -> Path:
    """Return the configured `derived/latest` directory."""

    settings = load_settings()
    return DataPaths.from_root(settings.data_root).latest


def read_latest_json(filename: str, *, required: bool = True) -> Any:
    """Read a dashboard-ready JSON artifact.

    Normal dashboard requests must serve local files, not external providers. A
    missing required artifact means ingestion/derivation has not produced enough
    local data for that panel yet.
    """

    path = latest_dir() / filename
    if not path.exists():
        if not required:
            return None
        raise HTTPException(
            status_code=503,
            detail={
                "error": "initial_data_missing",
                "message": (
                    f"Required local artifact {filename} is missing. "
                    "Run oilstress ingestion/derivation or seed development fixtures."
                ),
            },
        )
    return read_json(path)

