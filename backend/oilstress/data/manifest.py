"""Raw file manifest writer."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any


def sha256_bytes(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def append_raw_manifest(data_root: Path, entry: dict[str, Any]) -> dict[str, Any]:
    """Append one JSONL raw manifest record."""

    manifest_dir = data_root / "manifests"
    manifest_dir.mkdir(parents=True, exist_ok=True)
    record = {
        "raw_file_id": str(uuid.uuid4()),
        "fetched_at_utc": datetime.now(UTC).isoformat(),
        **entry,
    }
    manifest_path = manifest_dir / "raw_file_index.jsonl"
    with manifest_path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, sort_keys=True) + "\n")
    return record

