import argparse

from oilstress.cli import cmd_seed_fixtures


def test_seed_fixtures_copies_dashboard_artifacts(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))

    result = cmd_seed_fixtures(argparse.Namespace())

    assert result == 0
    assert (tmp_path / "derived" / "latest" / "source_status.json").exists()
    assert (tmp_path / "derived" / "latest" / "kpis.json").exists()
    assert (tmp_path / "derived" / "latest" / "stress_chart.json").exists()
    assert (tmp_path / "derived" / "latest" / "alerts.json").exists()

