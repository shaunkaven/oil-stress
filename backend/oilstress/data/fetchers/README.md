# Backend Fetchers Module

Fetchers call external data providers from CLI/scheduled jobs, archive exact raw
responses, and write raw manifests. They must never run from normal FastAPI
dashboard read requests.

## Current Fetchers

- `eia_series.py`: EIA Open Data series route for configured petroleum metrics.
- `fred.py`: FRED observations route for configured market metrics.

## Maintenance

- Add mocked fetcher tests for each provider.
- Use config registry definitions; do not hardcode metric source IDs in fetchers
  except for provider-specific URL templates.
- Optional provider failure should update status and not block EIA-derived
  dashboard outputs.

