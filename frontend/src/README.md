# Frontend Source Module

This directory contains the React application source. The code is organized by
responsibility so data contracts, state, reusable components, and styling remain
easy to inspect.

## Maintenance

- Keep source confidence labels visible wherever values are rendered.
- Prefer small components with explicit props over hidden global coupling.
- Add tests for utilities and data transformations as they are introduced.
- Do not put source-specific calculations here; call the internal API.

