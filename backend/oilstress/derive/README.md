# Backend Derive Module

This module contains deterministic calculations built from normalized data:
rolling changes, weeks-to-floor, stress scores, scenario outputs, waterfalls,
and alerts.

## Current Contents

- `metrics.py`: Main normalized-timeseries to dashboard-artifact derivation.
- `scenario.py`: Scenario draw-rate and weeks-to-floor calculation.

## Maintenance

- Calculations must be unit-explicit.
- Scenario outputs are assumptions, not forecasts; API/UI labels must preserve
  that distinction.
- Every formula change needs tests that include edge cases such as builds,
  zero draws, and inventory already below floor.
