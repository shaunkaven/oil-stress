# Frontend Tests

The first frontend tests use Node's built-in test runner so they can execute
before the Vite dependency tree is installed. As the UI grows, add browser or
component tests for user interactions.

Run from `frontend/`:

```bash
npm test
```

`no_external_domains.test.mjs` scans frontend source and, when present, the
built `dist/` bundle to guard the rule that the browser must not embed external
provider URLs.
