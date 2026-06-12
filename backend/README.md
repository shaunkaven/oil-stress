# Backend Module

The backend is the internal Python service for the U.S. Oil Buffer Stress
Monitor. It owns data ingestion, filesystem persistence, derived metrics,
scenario modeling, alerts, exports, and the FastAPI interface consumed by the
frontend.

## Structure

- `oilstress/settings.py`: Environment-backed runtime settings.
- `oilstress/paths.py`: Canonical filesystem layout helpers.
- `oilstress/storage/atomic.py`: Atomic JSON writes for audit-safe persistence.
- `oilstress/models/`: Shared constants and lightweight schema helpers.
- `oilstress/derive/`: Deterministic derived calculations.
- `oilstress/api/`: FastAPI application and route modules.
- `oilstress/cli.py`: Required command entrypoint.
- `tests/`: Executable pytest tests.

## Maintenance Rules

- Keep source parsing and derived calculations in Python, not in the frontend.
- Preserve raw source files and write derived artifacts atomically.
- Add tests for every deterministic helper and every bug fix.
- Avoid network access in unit tests. Use fixtures for source responses.
- Do not commit API keys, raw production data, or generated cache files.

## Development

Install dependencies in an isolated environment:

```bash
python -m venv .venv
. .venv/bin/activate
pip install -e ".[dev]"
```

Run tests:

```bash
python -m pytest
```

Run the API locally after dependencies are installed:

```bash
uvicorn oilstress.api.app:create_app --factory --reload --host 127.0.0.1 --port 8710
```

Run common CLI commands:

```bash
.venv/bin/oilstress status
.venv/bin/oilstress validate-config
.venv/bin/oilstress scheduled-refresh
.venv/bin/oilstress source-status
```

The default development data root is the repository-level `data/` directory,
even when commands are run from inside `backend/`.

## Data Aggregation Commands

Validate config:

```bash
.venv/bin/oilstress validate-config
```

Fetch EIA Open Data series:

```bash
EIA_API_KEY=your_key .venv/bin/oilstress fetch --source eia_series
```

Fetch the EIA crude storage capacity baseline:

```bash
.venv/bin/oilstress fetch --source storage_capacity
```

Normalize raw responses:

```bash
.venv/bin/oilstress normalize --all
```

Build dashboard-ready API files:

```bash
.venv/bin/oilstress derive --all
```

Run the full scheduled path locally:

```bash
.venv/bin/oilstress scheduled-refresh
```

FRED market fetching is implemented but optional; it is skipped unless
`FRED_API_KEY` is set. The storage capacity workbook is public and does not
require a new key.
