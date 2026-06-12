# Backend Config Module

This module loads and validates YAML configuration from the configured
`OILSTRESS_CONFIG_DIR`.

## Maintenance

- Keep config parsing side-effect free.
- Validate source and metric registries before fetch or derive jobs run.
- Prefer config-driven metric definitions over hardcoded source IDs.

