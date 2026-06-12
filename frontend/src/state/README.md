# Frontend State Module

This module will hold dashboard, scenario, alert, and URL-state stores. The
initial phase keeps state local until the API fixture contracts and chart
interactions are in place.

## Maintenance

- Keep URL-relevant state serializable.
- Prefer explicit actions over ad hoc object mutation.
- Add tests for state serialization and restore behavior.

