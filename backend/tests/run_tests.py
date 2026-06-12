"""Dependency-light backend test runner.

This runner exists so the foundation tests remain executable before the Python
development dependencies are installed. Pytest remains the preferred runner once
the backend environment is set up.
"""

from __future__ import annotations

import tempfile
import os
import sys
import argparse
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from oilstress.derive.scenario import calculate_weeks_to_floor, run_scenario
from oilstress.cli import cmd_seed_fixtures
from oilstress.models.scenario import ScenarioInput
from oilstress.paths import DataPaths
from oilstress.storage.atomic import read_json, write_json_atomic


def test_paths() -> None:
    with tempfile.TemporaryDirectory() as directory:
        tmp_path = Path(directory)
        paths = DataPaths.from_root(tmp_path)
        assert paths.raw == tmp_path.resolve() / "raw"
        assert paths.latest == tmp_path.resolve() / "derived" / "latest"
        paths.ensure_base_dirs()
        assert paths.raw.is_dir()
        assert paths.latest.is_dir()


def test_atomic_json() -> None:
    with tempfile.TemporaryDirectory() as directory:
        target = Path(directory) / "derived" / "latest" / "status.json"
        payload = {"status": "ok", "values": [1, 2, 3]}
        write_json_atomic(target, payload)
        assert read_json(target) == payload


def test_scenario() -> None:
    assert calculate_weeks_to_floor(450.0, 400.0, -1.0) is None
    assert calculate_weeks_to_floor(390.0, 400.0, 2.0) == 0.0

    result = run_scenario(
        ScenarioInput(
            current_inventory_mmbbl=450.0,
            floor_mmbbl=400.0,
            baseline_draw_mmbbl_per_week=2.0,
            import_loss_mbd=1.0,
            spr_release_mbd=0.25,
            export_reduction_mbd=0.25,
        )
    )
    assert result.adjusted_draw_mmbbl_per_week == 5.5
    assert round(result.weeks_to_floor or 0, 2) == 9.09


def test_local_dashboard_files() -> None:
    from oilstress.api.routes_dashboard import kpis

    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        write_json_atomic(
            root / "derived" / "latest" / "kpis.json",
            {"generated_at_utc": "fixture", "kpis": [{"metric_id": "commercial_crude_ex_spr"}]},
        )
        old_root = os.environ.get("OILSTRESS_DATA_ROOT")
        os.environ["OILSTRESS_DATA_ROOT"] = str(root)
        try:
            assert kpis()["kpis"][0]["metric_id"] == "commercial_crude_ex_spr"
        finally:
            if old_root is None:
                os.environ.pop("OILSTRESS_DATA_ROOT", None)
            else:
                os.environ["OILSTRESS_DATA_ROOT"] = old_root


def test_seed_fixtures_command() -> None:
    with tempfile.TemporaryDirectory() as directory:
        old_root = os.environ.get("OILSTRESS_DATA_ROOT")
        os.environ["OILSTRESS_DATA_ROOT"] = directory
        try:
            cmd_seed_fixtures(argparse.Namespace())
            assert (Path(directory) / "derived" / "latest" / "kpis.json").exists()
        finally:
            if old_root is None:
                os.environ.pop("OILSTRESS_DATA_ROOT", None)
            else:
                os.environ["OILSTRESS_DATA_ROOT"] = old_root


def main() -> int:
    tests = (test_paths, test_atomic_json, test_scenario, test_local_dashboard_files, test_seed_fixtures_command)
    for test in tests:
        test()
        print(f"PASS {test.__name__}")
    print(f"{len(tests)} backend test groups passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
