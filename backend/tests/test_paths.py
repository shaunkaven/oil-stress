from pathlib import Path

from oilstress.paths import DataPaths


def test_data_paths_resolve_expected_directories(tmp_path: Path) -> None:
    paths = DataPaths.from_root(tmp_path)

    assert paths.raw == tmp_path.resolve() / "raw"
    assert paths.latest == tmp_path.resolve() / "derived" / "latest"
    assert paths.tmp == tmp_path.resolve() / "tmp"


def test_ensure_base_dirs_creates_expected_tree(tmp_path: Path) -> None:
    paths = DataPaths.from_root(tmp_path)
    paths.ensure_base_dirs()

    assert paths.raw.is_dir()
    assert paths.normalized.is_dir()
    assert paths.latest.is_dir()
    assert paths.tmp.is_dir()

