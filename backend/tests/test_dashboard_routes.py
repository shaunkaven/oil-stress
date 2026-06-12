import pytest
from fastapi import HTTPException

from oilstress.api.routes_dashboard import alerts, kpis, status, stress_chart
from tests.fixtures import write_dashboard_fixtures


def test_dashboard_routes_read_local_derived_files(tmp_path, monkeypatch) -> None:
    write_dashboard_fixtures(tmp_path)
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))

    assert status()["latest_eia_report_week_end"] == "2026-05-22"
    assert kpis()["kpis"][0]["metric_id"] == "commercial_crude_ex_spr"
    assert stress_chart()["series"][0]["metric_id"] == "commercial_crude_ex_spr"
    assert alerts()["alerts"] == []


def test_missing_required_dashboard_file_returns_503(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))

    with pytest.raises(HTTPException) as exc:
        kpis()

    assert exc.value.status_code == 503
    assert exc.value.detail["error"] == "initial_data_missing"


def test_missing_status_file_returns_bootstrap_status(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))

    payload = status()

    assert payload["latest_eia_report_week_end"] is None
    assert payload["warnings"] == ["No source status artifact exists yet."]

