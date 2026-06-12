import argparse

import pytest

from oilstress import cli
from oilstress.storage.atomic import write_json_atomic


def test_scheduled_refresh_continues_with_existing_eia_raw_when_fetch_fails(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))
    write_json_atomic(
        tmp_path / "raw" / "eia" / "series" / "source_key=WCESTUS1" / "2026-06-01_response.json",
        {"response": {"data": [{"period": "2026-05-22", "value": 441700}]}},
    )

    calls = []

    def fake_cmd_fetch(args):
        calls.append(args.source)
        if args.source == "eia_series":
            raise RuntimeError("HTTP 403 fetching EIA")
        return 0

    monkeypatch.setattr(cli, "cmd_fetch", fake_cmd_fetch)
    monkeypatch.setattr(cli, "cmd_normalize", lambda args: 0)
    monkeypatch.setattr(cli, "cmd_derive", lambda args: 0)

    assert cli.cmd_scheduled_refresh(argparse.Namespace()) == 0
    assert calls == ["eia_series", "fred", "storage_capacity"]


def test_scheduled_refresh_fails_without_existing_eia_raw_when_fetch_fails(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))

    def fake_cmd_fetch(args):
        raise RuntimeError("HTTP 403 fetching EIA")

    monkeypatch.setattr(cli, "cmd_fetch", fake_cmd_fetch)

    with pytest.raises(RuntimeError):
        cli.cmd_scheduled_refresh(argparse.Namespace())


def test_scheduled_refresh_continues_with_existing_capacity_when_capacity_fetch_fails(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("OILSTRESS_DATA_ROOT", str(tmp_path))
    write_json_atomic(
        tmp_path / "normalized" / "capacity" / "crude_storage_capacity.json",
        {"records": [{"region_id": "us", "working_capacity_mmbbl": 683.7}]},
    )

    calls = []

    def fake_cmd_fetch(args):
        calls.append(args.source)
        if args.source == "storage_capacity":
            raise RuntimeError("Network error fetching storage capacity")
        return 0

    monkeypatch.setattr(cli, "cmd_fetch", fake_cmd_fetch)
    monkeypatch.setattr(cli, "cmd_normalize", lambda args: 0)
    monkeypatch.setattr(cli, "cmd_derive", lambda args: 0)

    assert cli.cmd_scheduled_refresh(argparse.Namespace()) == 0
    assert calls == ["eia_series", "fred", "storage_capacity"]
