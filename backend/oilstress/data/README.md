# Backend Data Module

This module owns scheduled/admin data acquisition, raw archiving,
normalization, source status, and rebuild orchestration.

## Maintenance

- Fetchers may call external providers only from CLI or scheduled jobs.
- API request handlers must read local normalized or derived files instead.
- Raw responses must be archived with manifest entries before normalization.
- Add tests with mocked responses for every fetcher and parser.

