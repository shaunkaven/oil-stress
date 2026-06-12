# Frontend Module

The frontend is a Vite + React + TypeScript single-page application served by
Nginx in production under `/oil-stress/`. It renders the oil stress console and
calls the internal FastAPI service through local API routes.

## Structure

- `src/main.tsx`: React bootstrap.
- `src/App.tsx`: Dashboard, About page, Simple/Advanced mode, and panel shell.
- `src/api/`: API client and frontend data contracts.
- `src/components/`: Reusable UI components.
- `src/state/`: Client-side state helpers.
- `src/styles/`: Design tokens and global styling.
- `src/utils/`: Formatting, unit, date, and URL-state helpers.
- `tests/`: Dependency-light executable tests.

## Maintenance Rules

- Every displayed metric must show units, date context, and confidence/source
  badges once real data is connected.
- Keep visualization components focused on display; calculations belong in the
  backend unless they are purely presentational.
- Add tests for formatting, URL state, API contracts, and interaction behavior.
- Preserve panel-level loading, stale, empty, partial, and error states.

## Development

Install dependencies:

```bash
npm install
```

Run tests:

```bash
npm test
```

Start Vite:

```bash
npm run dev
```

Build production assets:

```bash
npm run build
```
