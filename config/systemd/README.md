# Systemd Configuration Module

This directory contains example service and timer units for production Linux
deployments.

## Maintenance

- Keep paths aligned with deployment scripts and nginx config.
- Use environment files for secrets.
- Add timers when new scheduled jobs are introduced.

`oilstress-scheduled-refresh.*` is the main production data aggregation timer.
