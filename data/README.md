# Development Data Root

This directory is the repository-local development data root. Runtime artifacts
under this directory are ignored by git except for documentation and `.gitkeep`.

Production deployments should set `OILSTRESS_DATA_ROOT` to the deployed data
directory, for example `/home/michael_puscarburitica/oil-stress/data` on the
current michaelpuscar.com host.

## Maintenance

- Do not commit raw source snapshots, cache files, manifests, or generated
  derived data.
- Use `.venv/bin/oilstress init-data` from `backend/` to create the development
  directory tree.
