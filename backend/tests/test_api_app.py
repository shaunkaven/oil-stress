from oilstress.api.app import create_app


def test_create_app_registers_bootstrap_routes() -> None:
    app = create_app()
    paths = {route.path for route in app.routes}

    assert "/api/health" in paths
    assert "/api/status" in paths
    assert "/api/kpis" in paths
    assert "/api/metrics" in paths
    assert "/api/sources" in paths
    assert "/api/timeseries" in paths
    assert "/api/export.csv" in paths
    assert "/api/stress-chart" in paths
    assert "/api/alerts" in paths
    assert "/api/waterfall" in paths
    assert "/api/market-strip" in paths
    assert "/api/hormuz" in paths
    assert "/api/comparison/api-eia" in paths
    assert "/api/scenario" in paths
