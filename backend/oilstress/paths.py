"""Canonical filesystem layout helpers.

All persistent paths are derived from one configurable data root. Keeping this
logic centralized reduces the risk of source fetchers writing outside the audit
tree or using inconsistent cache locations.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class DataPaths:
    """Resolved data directories used by the backend."""

    root: Path
    raw: Path
    normalized: Path
    derived: Path
    latest: Path
    cache: Path
    manifests: Path
    manual: Path
    logs: Path
    locks: Path
    tmp: Path

    @classmethod
    def from_root(cls, root: Path) -> "DataPaths":
        root = root.resolve()
        return cls(
            root=root,
            raw=root / "raw",
            normalized=root / "normalized",
            derived=root / "derived",
            latest=root / "derived" / "latest",
            cache=root / "cache",
            manifests=root / "manifests",
            manual=root / "manual",
            logs=root / "logs",
            locks=root / "locks",
            tmp=root / "tmp",
        )

    def ensure_base_dirs(self) -> None:
        """Create the base directory set required for local operation."""

        for path in (
            self.raw,
            self.normalized,
            self.latest,
            self.cache,
            self.manifests,
            self.manual,
            self.logs,
            self.locks,
            self.tmp,
        ):
            path.mkdir(parents=True, exist_ok=True)

