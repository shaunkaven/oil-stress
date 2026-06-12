"""Command line entrypoint for data and operational jobs."""

from __future__ import annotations

import argparse
import json
from importlib.resources import files
from pathlib import Path

from oilstress.paths import DataPaths
from oilstress.settings import load_settings
from oilstress.storage.atomic import read_json, write_json_atomic
from oilstress.config.loader import load_config, validate_config
from oilstress.data.fetchers.eia_series import fetch_eia_series
from oilstress.data.fetchers.fred import fetch_fred
from oilstress.data.fetchers.storage_capacity import fetch_storage_capacity
from oilstress.data.normalize import normalize_all
from oilstress.derive.metrics import derive_all


def _add_all_flag(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--all", action="store_true", help="Run the command for all configured sources or metrics.")


def _add_source_flag(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--source", help="Run the command for one source, such as eia_series or fred.")


def cmd_status(_: argparse.Namespace) -> int:
    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    payload = {
        "env": settings.env,
        "data_root": str(paths.root),
        "config_dir": str(settings.config_dir),
        "api": f"{settings.api_host}:{settings.api_port}",
    }
    print(json.dumps(payload, indent=2, sort_keys=True))
    return 0


def cmd_init_data(_: argparse.Namespace) -> int:
    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    print(f"initialized data directories under {paths.root}")
    return 0


def cmd_seed_fixtures(_: argparse.Namespace) -> int:
    """Copy packaged development fixtures into the configured data root."""

    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    paths.ensure_base_dirs()
    fixture_root = files("oilstress.fixtures").joinpath("derived_latest")
    seeded = []

    for fixture_name in ("source_status.json", "kpis.json", "stress_chart.json", "alerts.json"):
        payload = read_json(Path(str(fixture_root.joinpath(fixture_name))))
        write_json_atomic(paths.latest / fixture_name, payload)
        seeded.append(fixture_name)

    print(f"seeded development fixtures into {paths.latest}: {', '.join(seeded)}")
    return 0


def cmd_validate_config(_: argparse.Namespace) -> int:
    errors = validate_config()
    if errors:
        for error in errors:
            print(f"ERROR {error}")
        return 1
    print("configuration valid")
    return 0


def cmd_fetch(args: argparse.Namespace) -> int:
    config = load_config()
    source = args.source
    fetched = []
    if args.all or source in (None, "eia_series"):
        fetched.extend(fetch_eia_series(config))
    if args.all or source == "fred":
        fetched.extend(fetch_fred(config))
    if args.all or source == "storage_capacity":
        fetched.extend(fetch_storage_capacity())
    if source and source not in {"eia_series", "fred", "storage_capacity"}:
        print(f"source {source} is not implemented yet")
        return 2
    print(f"fetched {len(fetched)} raw files")
    return 0


def _has_existing_eia_raw() -> bool:
    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    return any((paths.raw / "eia" / "series").glob("source_key=*/*_response.json"))


def _has_existing_storage_capacity() -> bool:
    settings = load_settings()
    paths = DataPaths.from_root(settings.data_root)
    return (paths.normalized / "capacity" / "crude_storage_capacity.json").exists()


def cmd_normalize(_: argparse.Namespace) -> int:
    records = normalize_all()
    print(f"normalized {len(records)} observations")
    return 0


def cmd_derive(_: argparse.Namespace) -> int:
    result = derive_all()
    print(f"derived {len(result['kpis'])} KPI rows and {len(result['stress_series'])} stress series")
    return 0


def cmd_alerts(_: argparse.Namespace) -> int:
    result = derive_all()
    print(f"rebuilt alerts from {len(result['kpis'])} KPI rows")
    return 0


def cmd_scheduled_refresh(args: argparse.Namespace) -> int:
    fetch_args = argparse.Namespace(all=False, source="eia_series")
    try:
        fetch_status = cmd_fetch(fetch_args)
        if fetch_status != 0:
            return fetch_status
    except RuntimeError as exc:
        if not _has_existing_eia_raw():
            raise
        print(f"WARNING EIA fetch failed; continuing with existing raw EIA archive: {exc}")

    fred_status = cmd_fetch(argparse.Namespace(all=False, source="fred"))
    if fred_status != 0:
        return fred_status
    try:
        storage_capacity_status = cmd_fetch(argparse.Namespace(all=False, source="storage_capacity"))
        if storage_capacity_status != 0:
            return storage_capacity_status
    except RuntimeError as exc:
        if not _has_existing_storage_capacity():
            raise
        print(f"WARNING storage capacity fetch failed; continuing with existing capacity baseline: {exc}")
    cmd_normalize(args)
    cmd_derive(args)
    return 0


def cmd_rebuild(args: argparse.Namespace) -> int:
    cmd_normalize(args)
    cmd_derive(args)
    return 0


def cmd_source_status(_: argparse.Namespace) -> int:
    settings = load_settings()
    path = DataPaths.from_root(settings.data_root).latest / "source_status.json"
    if not path.exists():
        print("source status missing")
        return 1
    print(json.dumps(read_json(path), indent=2, sort_keys=True))
    return 0


def cmd_list_metrics(_: argparse.Namespace) -> int:
    config = load_config()
    for metric_id, metric in config.metrics.items():
        print(f"{metric_id}\t{metric.get('label')}\t{metric.get('category')}")
    return 0


def cmd_eia_release_watch(args: argparse.Namespace) -> int:
    # The first implementation performs one EIA catch-up pass. A polling
    # release-window loop will build on this command without changing callers.
    return cmd_scheduled_refresh(args)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="oilstress")
    subcommands = parser.add_subparsers(dest="command", required=True)

    subcommands.add_parser("status", help="Show resolved runtime settings.").set_defaults(func=cmd_status)
    subcommands.add_parser("init-data", help="Create the development data layout.").set_defaults(func=cmd_init_data)
    subcommands.add_parser("seed-fixtures", help="Seed development derived/latest fixture files.").set_defaults(
        func=cmd_seed_fixtures
    )
    subcommands.add_parser("validate-config", help="Validate source and metric configuration.").set_defaults(
        func=cmd_validate_config
    )
    subcommands.add_parser("source-status", help="Print derived/latest source status.").set_defaults(func=cmd_source_status)
    subcommands.add_parser("list-metrics", help="List configured metrics.").set_defaults(func=cmd_list_metrics)
    subcommands.add_parser("scheduled-refresh", help="Fetch, normalize, derive, and alert.").set_defaults(
        func=cmd_scheduled_refresh
    )
    subcommands.add_parser("eia-release-watch", help="Run one EIA release catch-up pass.").set_defaults(
        func=cmd_eia_release_watch
    )

    fetch_parser = subcommands.add_parser("fetch", help="Run fetch job.")
    _add_all_flag(fetch_parser)
    _add_source_flag(fetch_parser)
    fetch_parser.set_defaults(func=cmd_fetch)

    for name, func in (
        ("normalize", cmd_normalize),
        ("derive", cmd_derive),
        ("alerts", cmd_alerts),
        ("rebuild", cmd_rebuild),
    ):
        command_parser = subcommands.add_parser(name, help=f"Run {name} job.")
        _add_all_flag(command_parser)
        command_parser.set_defaults(func=func)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
