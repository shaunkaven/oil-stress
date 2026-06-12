# Frontend Lib Module

Pure frontend domain helpers live here. They transform data already returned by
the internal FastAPI service; they must not fetch external data or embed external
provider URLs.

## Maintenance

- Keep helpers deterministic and testable.
- Do not hallucinate metrics. Return unavailable states when inputs are missing.
- Keep units explicit in function names and returned objects.

