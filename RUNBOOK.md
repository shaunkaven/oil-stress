# U.S. Oil Buffer Stress Monitor Runbook

This runbook explains what runs, when it runs, and how to operate the local
development stack and the production-style data pipeline.

Author: Michael Puscar, michael@michaelpuscar.com,
https://michaelpuscar.com/. The public deployment is available at
https://michaelpuscar.com/oil-stress/.

## 1. Operating Model

The application has three separate concerns:

1. **Data aggregation**
   - Fetches external data server-side.
   - Archives raw responses under `data/raw/`.
   - Writes manifests under `data/manifests/`.
   - Normalizes observations under `data/normalized/`.
   - Derives dashboard-ready files under `data/derived/latest/`.

2. **API service**
   - FastAPI reads local files from `data/derived/latest/` and
     `data/normalized/`.
   - FastAPI does not fetch EIA/FRED/etc. during normal dashboard page loads.
   - Runs locally on `127.0.0.1:8710`.

3. **Frontend**
   - Vite/React app.
   - Calls only local API routes.
   - In development, Vite proxies `/oil-stress/api/*` and `/api/*` to FastAPI.
   - Runs locally on `127.0.0.1:5173`.

## 2. First-Time Local Setup

From the repository root:

```bash
cd /Users/mpuscar/code/oil-stress
```

Install frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

The backend virtual environment is created automatically by the scripts if it
does not exist.

Optional but recommended for real EIA aggregation:

```bash
export EIA_API_KEY=your_eia_key_here
```

If you do not set `EIA_API_KEY`, the EIA API may still work depending on EIA
limits and availability, but authenticated access is preferred.

Optional for market strip data:

```bash
export FRED_API_KEY=your_fred_key_here
```

If `FRED_API_KEY` is not set, the FRED fetcher is skipped and market strip cards
fall back to disabled or missing data.

Useful environment overrides:

```text
OILSTRESS_DATA_ROOT       defaults to ./data
OILSTRESS_CONFIG_DIR      defaults to ./config
OILSTRESS_API_HOST        defaults to 127.0.0.1
OILSTRESS_API_PORT        defaults to 8710
OILSTRESS_TIMEZONE        defaults to America/New_York
```

## 3. Normal Local Test Order

Run these from the repository root.

### Step 1: Aggregate Data

```bash
scripts/run_data_pipeline.sh
```

This runs:

```text
oilstress validate-config
oilstress scheduled-refresh
oilstress source-status
```

`scheduled-refresh` currently performs:

```text
fetch configured EIA Open Data series, or reuse existing raw EIA archive if the refresh is temporarily blocked
fetch optional FRED series only if FRED_API_KEY is set
normalize all archived raw responses
derive dashboard-ready JSON artifacts
```

Release 0.2 fetches 20 EIA Open Data series per run: national petroleum
inventory/flow/refinery/SPR series plus five PADD-level commercial crude stock
series. At the default 4 scheduled runs per day, that is roughly 80 EIA series
requests per day, plus optional FRED requests.

Release 0.3 also fetches EIA's latest available crude oil storage capacity XLSX
workbook once per scheduled refresh. EIA discontinued that report after the
March 2024 release, so it is treated as a static capacity baseline rather than a
live weekly feed.

Expected outputs:

```text
data/raw/
data/manifests/raw_file_index.jsonl
data/normalized/timeseries/metrics.json
data/normalized/capacity/crude_storage_capacity.json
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

### Step 2: Start API and Frontend

Preferred one-command development startup:

```bash
scripts/run_dev.sh
```

This starts:

```text
FastAPI: http://127.0.0.1:8710
Vite:    http://127.0.0.1:5173
```

Then open:

```text
http://127.0.0.1:5173/oil-stress/
```

### Alternative: Separate Terminals

Terminal 1:

```bash
scripts/run_api.sh
```

Terminal 2:

```bash
cd frontend
npm run dev
```

## 4. Command Reference

### Validate Configuration

Run on demand after editing `config/*.yaml`.

```bash
cd backend
.venv/bin/oilstress validate-config
```

Expected result:

```text
configuration valid
```

### Show Runtime Settings

Run when checking resolved data/config paths or API bind settings.

```bash
cd backend
.venv/bin/oilstress status
```

### Initialize Data Directories

Usually not needed because fetch, normalize, derive, and fixture commands create
base directories automatically.

```bash
cd backend
.venv/bin/oilstress init-data
```

### Fetch EIA Series Only

Run on demand for manual source refresh.

```bash
cd backend
.venv/bin/oilstress fetch --source eia_series
```

Cadence:

```text
production: daily catch-up, plus release-window watcher later
development: on demand
```

No new API key is required for release 0.2. The new PADD-level crude stock
series use the existing EIA Open Data API and `EIA_API_KEY`.

### Fetch FRED Series Only

Run on demand for market price series. This returns zero files unless
`FRED_API_KEY` is set.

```bash
cd backend
.venv/bin/oilstress fetch --source fred
```

### Fetch All Implemented Sources

Runs EIA Open Data, FRED, and EIA storage capacity fetchers. FRED is still
skipped when `FRED_API_KEY` is absent.

```bash
cd backend
.venv/bin/oilstress fetch --all
```

### Fetch EIA Storage Capacity Baseline Only

Run on demand when you want to refresh the static EIA crude storage capacity
baseline without running all source fetches.

```bash
cd backend
.venv/bin/oilstress fetch --source storage_capacity
```

No new API key is required. The source is EIA's latest available
`crudeoilstorage.xlsx` workbook.

### Normalize Raw Data

Run after fetches or after restoring raw data.

```bash
cd backend
.venv/bin/oilstress normalize --all
```

Cadence:

```text
production: after each successful fetch
development: on demand
```

### Derive Dashboard Files

Run after normalization, floor changes, alert-rule changes, or manual data edits.

```bash
cd backend
.venv/bin/oilstress derive --all
```

This writes KPI, stress chart, alert, source status, market strip, waterfall,
capacity utilization, Hormuz placeholder, API/EIA comparison placeholder, and
metric summary JSON artifacts into `data/derived/latest/`.

Cadence:

```text
production: after normalization and after config changes
development: on demand
```

### Rebuild From Local Raw Data

Run when you want to regenerate normalized and derived files without fetching
external sources.

```bash
cd backend
.venv/bin/oilstress rebuild --all
```

Cadence:

```text
on demand
```

### Print Source Status

Run after aggregation or when debugging dashboard freshness.

```bash
cd backend
.venv/bin/oilstress source-status
```

Cadence:

```text
on demand
```

### List Configured Metrics

Run when validating the registry or checking which metrics are currently
available to the pipeline.

```bash
cd backend
.venv/bin/oilstress list-metrics
```

### Rebuild Alerts

Alerts are already rebuilt by `derive --all` and `scheduled-refresh`. This
command is a focused alias that reruns derivation and prints alert-oriented
status.

```bash
cd backend
.venv/bin/oilstress alerts --all
```

### Seed Development Fixtures

Run only when you want sample data without real aggregation.

```bash
cd backend
.venv/bin/oilstress seed-fixtures
```

Cadence:

```text
on demand only
```

This overwrites only these fixture-backed files in `data/derived/latest/`:

```text
source_status.json
kpis.json
stress_chart.json
alerts.json
```

Do not use this after a successful real aggregation unless you intentionally
want sample dashboard data again. Fixture seeding does not create normalized
timeseries or the newer derived panel artifacts.

## 5. Production-Style Cadence

The current implementation supports the main scheduled refresh command:

```bash
oilstress scheduled-refresh
```

Recommended production cadence:

| Job | Command | Cadence | Purpose |
|---|---|---:|---|
| Scheduled refresh | `oilstress scheduled-refresh` | 4x daily: 05:00, 09:00, 15:00, 21:00 local/server time | Catch EIA revisions, refresh optional sources, normalize, derive, alert |
| EIA release watch | `oilstress eia-release-watch` | EIA release window, normally Wednesday 10:20-13:45 ET | Current implementation performs one catch-up pass; polling watcher is future work |
| Derive only | `oilstress derive --all` | On demand | Rebuild dashboard files after config/floor/alert changes |
| Rebuild | `oilstress rebuild --all` | On demand | Rebuild normalized and derived files from raw archive |
| API service | `uvicorn oilstress.api.app:create_app --factory --host 127.0.0.1 --port 8710` | Always on | Serve local data to frontend |

Systemd examples live under:

```text
config/systemd/
```

Current relevant files:

```text
oilstress-api.service
oilstress-scheduled-refresh.service
oilstress-scheduled-refresh.timer
oilstress-derive.service
oilstress-derive.timer
```

### Building Frontend Assets On Production

Do not deploy or reuse a zipped `frontend/node_modules/` directory. Install
frontend dependencies on the production machine so npm creates Linux-compatible
packages and command shims.

From `/home/michael_puscarburitica/oil-stress`:

```bash
cd frontend
rm -rf node_modules
npm ci
npm run build
```

If `npm ci` reports that `package-lock.json` is out of sync with
`package.json`, use `npm install` once, commit or preserve the resulting
lockfile, then run `npm run build` again.

### Mounting Under michaelpuscar.com/oil-stress/

The frontend is built with Vite base path `/oil-stress/`, and production API
requests are made under `/oil-stress/api/*`. Nginx should serve the static build
from `frontend/dist` and proxy only the oil-stress API prefix to FastAPI.

Add these locations inside the existing HTTPS `server` block, before the
catch-all `location /` block:

```nginx
location = /oil-stress {
    return 301 /oil-stress/;
}

location ^~ /oil-stress/api/ {
    proxy_pass http://127.0.0.1:8710/api/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location ^~ /oil-stress/assets/ {
    alias /home/michael_puscarburitica/oil-stress/frontend/dist/assets/;
    try_files $uri =404;
    expires 30d;
    add_header Cache-Control "public, immutable";
}

location /oil-stress/ {
    alias /home/michael_puscarburitica/oil-stress/frontend/dist/;
    index index.html;
    try_files $uri $uri/ /oil-stress/index.html;
}
```

Then verify and reload nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

FastAPI must be running on `127.0.0.1:8710` for dashboard data requests.

## 6. What Currently Runs Automatically

In local development, nothing runs automatically unless you start it.

You must run:

```bash
scripts/run_data_pipeline.sh
scripts/run_dev.sh
```

In production, systemd timers should run the data jobs and systemd should keep
the API service alive. Nginx serves the frontend and proxies
`/oil-stress/api/*`.

## 7. What Is Implemented Now

Implemented:

- EIA Open Data series fetch for national petroleum series and PADD-level
  commercial crude stock series.
- EIA storage capacity baseline XLSX fetch and parser.
- Optional FRED fetch only when `FRED_API_KEY` exists.
- Raw JSON archive.
- Raw manifest JSONL.
- JSON normalized store.
- Derived KPI, stress chart, alert, source status, metric summary, market strip,
  capacity utilization, Hormuz placeholder, API/EIA placeholder, and balance
  waterfall artifacts.
- FastAPI local-file endpoints for dashboard data, source registry/status,
  normalized timeseries, CSV export, and a minimal scenario calculator.
- Vite/React single-page dashboard with Simple and Advanced modes, regional
  crude inventory context, overview, modern low-water stress chart, client-side
  Scenario Lab, balance, flows, SPR, Hormuz, market, alerts, data, and
  methodology/metric detail drawers.

Current API surface:

```text
GET  /api/health
GET  /api/status
GET  /api/kpis
GET  /api/stress-chart
GET  /api/alerts
GET  /api/metrics
GET  /api/sources
GET  /api/timeseries
GET  /api/export.csv
GET  /api/waterfall
GET  /api/market-strip
GET  /api/capacity-utilization
GET  /api/hormuz
GET  /api/comparison/api-eia
POST /api/scenario
GET  /api/docs
```

The frontend currently computes its richer Scenario Lab in the browser from KPI
data. The backend `/api/scenario` route is a smaller deterministic calculator
that accepts current inventory, floor, baseline draw, import loss, SPR release,
export reduction, and demand response inputs.

Not yet implemented:

- EIA WPSR table crawler/parser.
- EIA release-window polling watcher.
- EIA dnav XLS fallback parser.
- DOE SPR contextual crawler.
- API WSB manual/provider ingestion.
- PortWatch/IEA Hormuz ingestion.
- Parquet storage.
- Full balance waterfall model with independently sourced balance components.
- Server-backed Scenario Lab parity with the richer frontend model and
  sensitivity matrix.
- Separate routed pages for Data Explorer, Source Status, Assumptions, and
  Methodology. The current app exposes these as dashboard sections/drawers and
  local API endpoints, not standalone routes.

## 8. Troubleshooting

### Dashboard Stays On Loading

Likely cause: FastAPI is not running.

Fix:

```bash
scripts/run_api.sh
```

Or restart both:

```bash
scripts/run_dev.sh
```

Check:

```bash
curl http://127.0.0.1:8710/api/status
```

For a pure process-health check:

```bash
curl http://127.0.0.1:8710/api/health
```

### Vite Shows Proxy ECONNREFUSED

Cause: Vite is running, but FastAPI is not listening on `127.0.0.1:8710`.

Fix:

```bash
scripts/run_api.sh
```

### API Returns Missing Data

Check whether derived files exist:

```bash
find data/derived/latest -maxdepth 1 -type f | sort
```

If files are missing, run:

```bash
scripts/run_data_pipeline.sh
```

If you seeded fixtures and the dashboard data panels still report missing
timeseries, run the full data pipeline. Fixtures only populate the core
dashboard JSON files.

### Market Strip Is Empty

Cause: FRED is optional and is skipped unless `FRED_API_KEY` exists.

Fix:

```bash
export FRED_API_KEY=your_fred_key_here
scripts/run_data_pipeline.sh
```

### Frontend Build Cannot Find `../lib/tsc.js`

Cause: `frontend/node_modules` is incomplete or was copied from another machine.
The TypeScript binary shim exists, but the package files it points to are
missing.

Fix on the production machine:

```bash
cd /home/michael_puscarburitica/oil-stress/frontend
rm -rf node_modules
npm ci
npm run build
```

### FastAPI Cannot Execute `.venv/bin/uvicorn`

Cause: `backend/.venv` is incomplete or was copied from another machine. The
`uvicorn` script exists, but its Python interpreter path is not valid on this
host.

Fix on the production machine:

```bash
cd /home/michael_puscarburitica/oil-stress/backend
rm -rf .venv
python3 -m venv .venv
.venv/bin/pip install -e '.[dev]'
```

Then start the API from the repository root:

```bash
cd /home/michael_puscarburitica/oil-stress
scripts/run_api.sh
```

### You Want To Confirm Crawl Output

```bash
find data/raw -type f | sort
wc -l data/manifests/raw_file_index.jsonl
cd backend
.venv/bin/oilstress source-status
```

### You Want To Confirm Tests

```bash
scripts/run_backend_tests.sh
scripts/run_frontend_tests.sh
cd frontend
npm run build
```

## 9. Safe Morning Test Sequence

Use this exact sequence:

```bash
cd /Users/mpuscar/code/oil-stress

export EIA_API_KEY=your_eia_key_here   # optional but recommended

scripts/run_data_pipeline.sh
scripts/run_dev.sh
```

Open:

```text
http://127.0.0.1:5173/oil-stress/
```

Expected result:

- Header shows latest EIA week.
- KPI cards show values.
- Inventory KPI cards can jump to the stress chart.
- Flow/refinery KPI cards show correct `mb/d` or `%` units.
- Stress chart renders inventory series.
- Scenario Lab renders client-side impact results.
- Balance, Flows, SPR, Market, Hormuz, Alerts, and Data sections render.
- Alerts panel renders derived alerts or an empty state.
