"""Atomic filesystem write helpers."""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from typing import Any


def write_json_atomic(path: Path, payload: Any) -> None:
    """Write JSON by replacing the target path atomically.

    The function writes into the target directory, fsyncs the temporary file,
    and then uses `os.replace`, which is atomic on POSIX filesystems when the
    source and destination are on the same mount.
    """

    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=path.parent)
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, indent=2, sort_keys=True)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, path)
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        finally:
            raise


def read_json(path: Path) -> Any:
    """Read a UTF-8 JSON artifact."""

    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)

