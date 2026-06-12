# Backend API Module

This module exposes the internal FastAPI service consumed by the Vite/React
frontend. It is not intended as a public third-party API.

## Current Contents

- `app.py`: FastAPI application factory.
- `local_files.py`: Local derived-artifact reader used by dashboard routes.
- `routes_dashboard.py`: Local-file dashboard read endpoints.
- `routes_health.py`: Health/status bootstrap routes.
- `routes_scenario.py`: Initial scenario calculation route.

## Maintenance

- Keep route responses compatible with frontend Zod contracts.
- API routes should read derived artifacts or call deterministic calculators;
  source parsing belongs in data modules and scheduled CLI jobs.
- Optional source failures must degrade panel-level responses instead of
  crashing the entire dashboard.
