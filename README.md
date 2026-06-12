# U.S. Oil Buffer Stress Monitor

This repository implements the U.S. Oil Buffer Stress Monitor described in
`SPECS.md` and `SCREENS.md`.

Author: Michael Puscar

- Email: michael@michaelpuscar.com
- Website: https://michaelpuscar.com/
- Live application: https://michaelpuscar.com/oil-stress/

The application is organized as a filesystem-first data product:

- `backend/`: Python package with CLI, FastAPI service, storage helpers, derived
  metric logic, and tests.
- `frontend/`: Vite + React + TypeScript single-page application.
- `config/`: Source, floor, alert, scenario, nginx, and service configuration.
- `scripts/`: Operational helper scripts for local development and deployment.
- `data/`: Development data root. Production can point elsewhere with
  `OILSTRESS_DATA_ROOT`.

## Current Release

The current release is v0.3. It includes scheduled EIA/FRED ingestion, derived
dashboard artifacts, a FastAPI local-file API, Simple and Advanced dashboard
views, regional crude stock context, and capacity-adjusted reserve context based
on EIA's latest available crude oil storage capacity workbook.

The dashboard is U.S.-focused. It uses official EIA petroleum data plus optional
FRED market price data; it does not call external providers from the browser.

## Universal Maintenance Rules

Every module created in this repository must include:

1. A local `README.md` describing its purpose, structure, and maintenance rules.
2. Executable tests where practical.
3. Human-readable code comments for non-obvious behavior and public interfaces.

When a module changes, run that module's tests before considering the change
complete.

## Local Verification

Backend tests:

```bash
scripts/run_backend_tests.sh
```

Frontend tests:

```bash
scripts/run_frontend_tests.sh
```

The frontend also supports the normal Vite workflow after dependencies are
installed:

```bash
scripts/run_dev.sh
```

The Vite frontend is served at `http://127.0.0.1:5173/oil-stress/` and proxies
both `/oil-stress/api/*` and `/api/*` to FastAPI on `127.0.0.1:8710`. If you
prefer separate terminals:

```bash
scripts/run_api.sh
cd frontend
npm run dev
```

## Data Sources

The implemented aggregation path fetches configured EIA Open Data series from
`config/series_registry.yaml`, optional FRED market series, and EIA's latest
available crude oil storage capacity workbook. It archives raw files under
`data/raw/`, writes `data/manifests/raw_file_index.jsonl`, normalizes records
under `data/normalized/`, and derives dashboard files under
`data/derived/latest/`.

Set an EIA key if available:

```bash
export EIA_API_KEY=your_key_here
```

Optional FRED market cards require:

```bash
export FRED_API_KEY=your_key_here
```

No additional key is required for the EIA storage capacity workbook.

Run the full local pipeline:

```bash
scripts/run_data_pipeline.sh
```

Equivalent scheduled-refresh commands:

```bash
cd backend
.venv/bin/oilstress validate-config
.venv/bin/oilstress scheduled-refresh
.venv/bin/oilstress source-status
```

Focused manual commands are also available:

```bash
cd backend
.venv/bin/oilstress fetch --source eia_series
.venv/bin/oilstress fetch --source fred
.venv/bin/oilstress fetch --source storage_capacity
.venv/bin/oilstress normalize --all
.venv/bin/oilstress derive --all
```

If you need sample data before running external aggregation:

```bash
cd backend
.venv/bin/oilstress seed-fixtures
```

## Deployment Shape

Production deployment is expected to use:

- FastAPI listening on `127.0.0.1:8710`.
- Nginx serving the built frontend under `/oil-stress/`.
- Nginx proxying `/oil-stress/api/*` to the FastAPI service.
- A systemd API service plus a scheduled refresh timer.

See `RUNBOOK.md` for production commands and nginx/systemd examples.

## License

This project is dedicated to the public domain under CC0 1.0 Universal. See
`LICENSE`.
