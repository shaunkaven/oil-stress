# Backend Models Module

This module defines stable identifiers and lightweight schema helpers shared by
fetchers, derived calculations, API responses, and frontend contracts.

## Current Contents

- `constants.py`: Confidence badge values, unit constants, and initial metric
  identifiers.
- `scenario.py`: Dataclasses for the first deterministic scenario calculation.

## Maintenance

- Treat metric IDs as API contracts. Rename only with migration support.
- Add schema tests when a model gains validation or conversion behavior.
- Keep confidence labels aligned with `SPECS.md` and `SCREENS.md`.

