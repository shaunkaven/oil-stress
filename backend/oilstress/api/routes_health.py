"""Health and bootstrap status routes."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter

from oilstress import __version__

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, str]:
    """Return a lightweight process health response."""

    return {
        "status": "ok",
        "service": "oilstress-api",
        "version": __version__,
        "checked_at_utc": datetime.now(UTC).isoformat(),
    }


