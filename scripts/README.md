# Scripts Module

Operational scripts for local development and deployment live here.

## Current Scripts

- `build_frontend.sh`: Install/build frontend assets.
- `run_backend_tests.sh`: Run backend pytest suite.
- `run_frontend_tests.sh`: Run frontend node tests.
- `run_data_pipeline.sh`: Validate config, fetch configured sources, normalize,
  derive dashboard artifacts, and print source status.
- `run_api.sh`: Start the FastAPI service on `127.0.0.1:8710`.
- `run_dev.sh`: Start FastAPI and Vite together for local dashboard testing.

## Maintenance

- Scripts should be idempotent where practical.
- Prefer explicit commands over hidden shell magic.
- Update this README when new scripts are added.
