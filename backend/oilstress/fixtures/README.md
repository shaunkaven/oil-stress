# Backend Fixtures Module

This module contains development fixtures that mirror the dashboard-ready files
normally generated under `data/derived/latest/`.

## Maintenance

- Keep fixture shapes aligned with API response contracts.
- Fixtures may use plausible sample values, but they must be clearly labeled as
  fixture data.
- Do not treat these files as source-of-record data; production responses must
  come from scheduled ingestion and derivation.

