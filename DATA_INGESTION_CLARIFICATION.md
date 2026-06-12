# Data Ingestion Clarification

This file documents the current v0.3 data-access model.

## Architecture

The application uses scheduled server-side ingestion with persistent filesystem
storage. The browser never calls EIA, FRED, or any other external data provider.

```text
External sources
  -> Python CLI fetchers run manually or by systemd
  -> data/raw/
  -> data/manifests/raw_file_index.jsonl
  -> data/normalized/
  -> data/derived/latest/
  -> FastAPI on 127.0.0.1:8710
  -> Nginx /oil-stress/api/* proxy
  -> Vite/React frontend
```

Normal dashboard requests read local derived or normalized files. Scenario
calculations are computed on demand from local latest values and user inputs;
they do not fetch external data.

## Implemented Sources

| Source | Publisher | What | Cadence in product | Key |
|---|---|---|---|---|
| EIA Open Data petroleum series | U.S. Energy Information Administration | Weekly national petroleum inventories, flows, refinery inputs/utilization, SPR stocks, Cushing stocks, and PADD-level commercial crude stocks excluding SPR | Checked by scheduled refresh, normally 4x daily in production; underlying EIA observations are weekly | `EIA_API_KEY` recommended |
| FRED market series | Federal Reserve Bank of St. Louis | WTI and Brent spot price context | Checked by scheduled refresh when configured; underlying observations are daily/business-day market series | `FRED_API_KEY` optional |
| EIA crude storage capacity workbook | U.S. Energy Information Administration | Working capacity and net available shell capacity for U.S., PADDs, and Cushing | Fetched by scheduled refresh, but treated as a static baseline because EIA discontinued the report after the March 2024 release | No key |

## Implemented Commands

Run the full local pipeline from the repository root:

```bash
scripts/run_data_pipeline.sh
```

The production systemd timer runs the same core path:

```bash
cd backend
.venv/bin/oilstress scheduled-refresh
```

Focused fetch commands:

```bash
cd backend
.venv/bin/oilstress fetch --source eia_series
.venv/bin/oilstress fetch --source fred
.venv/bin/oilstress fetch --source storage_capacity
```

Rebuild from local raw files:

```bash
cd backend
.venv/bin/oilstress normalize --all
.venv/bin/oilstress derive --all
```

## Current Outputs

Raw and normalized files:

```text
data/raw/
data/manifests/raw_file_index.jsonl
data/normalized/timeseries/metrics.json
data/normalized/capacity/crude_storage_capacity.json
```

Derived dashboard artifacts:

```text
data/derived/latest/source_status.json
data/derived/latest/kpis.json
data/derived/latest/stress_chart.json
data/derived/latest/alerts.json
data/derived/latest/metric_summaries.json
data/derived/latest/market_strip.json
data/derived/latest/waterfall.json
data/derived/latest/capacity_utilization.json
data/derived/latest/hormuz_panel.json
data/derived/latest/comparison_api_eia.json
```

## Non-Goals And Guardrails

- Do not call external data providers from React.
- Do not embed API keys in frontend code or committed files.
- Do not fetch external source data during normal FastAPI dashboard requests.
- Do not treat EIA weekly observations as real-time or daily inventory data.
- Do not fail the whole dashboard because optional FRED data is unavailable.
- Do not overwrite raw source archives without preserving manifest entries.
- Do not require MySQL, Postgres, or Parquet for the current implementation.

## Roadmap Items Not Implemented

The broader specs mention future or optional integrations. These are not part
of the current v0.3 code path:

- EIA WPSR table crawler/parser and release-date extraction.
- Polling release-window watcher beyond the current one-pass catch-up command.
- API WSB preview ingestion.
- PortWatch/IEA Hormuz ingestion.
- CME/ICE futures or crack-spread feeds.
- Parquet canonical storage.
