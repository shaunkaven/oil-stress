# Configuration Module

This module contains environment-independent configuration for sources, floors,
alerts, scenarios, nginx, and systemd service templates.

## Files

- `app.yaml`: Application defaults.
- `sources.yaml`: External data source registry and confidence labels.
- `series_registry.yaml`: Metric-to-source mapping used by fetchers and
  derivation.
- `floors.yaml`: Initial stress-floor assumptions.
- `alerts.yaml`: Initial alert thresholds.
- `scenario_defaults.yaml`: Scenario presets and bounds.
- `nginx.conf.example`: Frontend/static plus API reverse proxy example.
- `systemd/`: Service and timer templates.

## Maintenance

- Do not store secrets in config files. Use environment variables.
- Keep source confidence values aligned with backend/frontend enums.
- Treat operational floors as assumptions unless a specific source is cited.
- Review scenario defaults whenever the scenario engine changes.
