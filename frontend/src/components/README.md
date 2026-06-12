# Frontend Components Module

Reusable React components live here. Components should be presentational unless
they own a small, explicit interaction.

## Current Components

- `ConfidenceBadge`: Visual source-confidence label.
- `DataFreshnessBanner`: Header-level source freshness context.
- `KpiCard`: Compact metric card used in the dashboard grid.
- `StressChart`: ECharts-based stress chart fed by `/api/stress-chart`.

## Maintenance

- Components that display values must include units and source context.
- Add accessibility labels for icon-only controls.
- Keep visual severity states text-labeled, not color-only.
