# Backend Storage Module

This module contains filesystem persistence helpers. The product is
filesystem-first, so storage helpers must prioritize auditability,
rebuildability, and safe writes.

## Current Contents

- `atomic.py`: JSON serialization and atomic replacement helpers.

## Maintenance

- New write helpers must use temporary files and atomic rename.
- Final artifacts should never be partially written in place.
- Keep helpers deterministic and covered by tests.
- Storage code should not know business-specific metric formulas.

