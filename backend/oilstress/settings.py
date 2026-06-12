"""Runtime settings for the backend.

The module deliberately uses the standard library only so CLI and tests can run
before optional production dependencies are installed.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA_ROOT = REPO_ROOT / "data"
DEFAULT_CONFIG_DIR = REPO_ROOT / "config"


@dataclass(frozen=True)
class Settings:
    """Environment-backed settings used by CLI, API, and data jobs."""

    env: str
    data_root: Path
    config_dir: Path
    timezone: str
    api_host: str
    api_port: int
    log_level: str


def _path_from_env(name: str, default: str) -> Path:
    return Path(os.getenv(name, default)).expanduser()


def load_settings() -> Settings:
    """Load settings from environment variables with development defaults."""

    return Settings(
        env=os.getenv("OILSTRESS_ENV", "development"),
        data_root=_path_from_env("OILSTRESS_DATA_ROOT", str(DEFAULT_DATA_ROOT)),
        config_dir=_path_from_env("OILSTRESS_CONFIG_DIR", str(DEFAULT_CONFIG_DIR)),
        timezone=os.getenv("OILSTRESS_TIMEZONE", "America/New_York"),
        api_host=os.getenv("OILSTRESS_API_HOST", "127.0.0.1"),
        api_port=int(os.getenv("OILSTRESS_API_PORT", "8710")),
        log_level=os.getenv("LOG_LEVEL", "INFO"),
    )
