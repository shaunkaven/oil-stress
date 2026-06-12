# Backend Tests

Backend tests use `pytest` and should avoid network calls. They focus on
deterministic behavior that must remain stable as source fetchers and API routes
grow.

Run from `backend/`:

```bash
python -m pytest
```

Before pytest is installed, use the dependency-light runner:

```bash
python3 tests/run_tests.py
```

Add or update tests whenever backend modules change.
