"""FastAPI application factory."""

from __future__ import annotations

from fastapi import FastAPI

from oilstress.api.routes_dashboard import router as dashboard_router
from oilstress.api.routes_health import router as health_router
from oilstress.api.routes_scenario import router as scenario_router


def create_app() -> FastAPI:
    """Create the internal API application."""

    app = FastAPI(
        title="U.S. Oil Buffer Stress Monitor API",
        version="0.1.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
    )
    app.include_router(health_router, prefix="/api")
    app.include_router(dashboard_router, prefix="/api")
    app.include_router(scenario_router, prefix="/api")
    return app


app = create_app()
