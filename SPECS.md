# SPECS.md — U.S. Oil Buffer Stress Monitor / Tank Bottom Monitor

**Version:** 1.0  
**Target platform:** Ubuntu Linux 22.04 LTS or 24.04 LTS  
**Runtime stack:** Python + FastAPI internal service + Vite/React frontend + Nginx  
**Persistence model:** Filesystem-first data lake; no required MySQL/Postgres. Optional DuckDB for local analytics only.  
**Primary purpose:** Track U.S. petroleum inventory stress, Strategic Petroleum Reserve drawdowns/refills, commercial crude stocks, product inventories, imports, exports, refining activity, and scenario-adjusted approach to user-defined “tank bottom” / stress floors.

---

## 0. Product summary

Build a one-page interactive web application called the **U.S. Oil Buffer Stress Monitor**. The application answers three questions:

1. **How much physical petroleum cushion does the United States have right now?**
2. **Why did that cushion change in the latest reporting period?**
3. **How fast could the United States approach operational stress floors under current draw rates or under a Hormuz/import/refinery/SPR-release scenario?**

The system must be built as a production-grade 1.0 release, not a minimal MVP. It must include data ingestion, persistent storage, validation, derived metrics, internal API, frontend visualization, scenario modeling, alerting, export/share functionality, and operational tooling.

The application must be explicit about confidence level:

- **Official**: EIA/DOE data, source of record.
- **Preview**: API Weekly Statistical Bulletin or other pre-EIA estimates.
- **Market**: price, futures, spread, settlement, or spot data.
- **Shipping estimate**: AIS/chokepoint data, subject to spoofing/dark-vessel limitations.
- **Scenario/model**: user-generated or model-generated projections.

No value may be shown without source metadata and freshness metadata.

---

## 1. Hard product requirements

### 1.1 Core features

The 1.0 product must include all of the following:

1. KPI cards for:
   - Strategic Petroleum Reserve crude stocks.
   - Commercial crude stocks excluding SPR.
   - Total crude stocks including SPR.
   - Cushing, Oklahoma crude stocks.
   - Total motor gasoline stocks.
   - Distillate fuel oil stocks.
   - Total crude and petroleum product stocks including SPR.
   - Total crude and petroleum product stocks excluding SPR.
   - U.S. crude imports.
   - U.S. crude exports.
   - U.S. crude production.
   - Refinery crude inputs.
   - Refinery utilization.
   - Total product supplied.
   - Brent/WTI spread or WTI/Brent spot pair if futures provider is unavailable.

2. Interactive “race to tank bottom” chart for:
   - SPR crude.
   - Commercial crude excluding SPR.
   - Total crude including SPR.
   - Cushing crude.
   - Gasoline.
   - Distillate.
   - Jet fuel.
   - Total crude and petroleum products including SPR.
   - Total crude and petroleum products excluding SPR.

3. Stress-floor selector for every inventory metric:
   - Historical low.
   - Historical 5th percentile.
   - Seasonal 5-year low.
   - Seasonal 5-year average.
   - Seasonal 10-year low.
   - User-defined floor.
   - Config-defined operational floor.
   - Config-defined emergency floor.

4. Projection lines:
   - Latest one-week draw/build rate.
   - 4-week average draw/build rate.
   - 8-week average draw/build rate.
   - 13-week average draw/build rate.
   - User-defined custom draw rate.
   - Scenario-adjusted draw rate.

5. Weekly balance/waterfall panel explaining what changed:
   - Crude production.
   - Crude imports.
   - Crude exports.
   - Refinery crude inputs.
   - SPR draw/refill.
   - Net imports.
   - Inventory change.
   - Residual/unaccounted adjustment.
   - Product stock changes.
   - Refinery utilization changes.

6. Hormuz/import/refining scenario engine:
   - Hormuz disruption percentage.
   - Duration.
   - Bypass capacity.
   - U.S. direct import exposure.
   - U.S. crude import loss.
   - U.S. export reduction.
   - SPR release rate.
   - SPR delivery lag.
   - Refinery run cut.
   - Domestic production response.
   - Demand response.
   - Product import response.
   - Product-specific stress outputs.

7. EIA/API comparison panel:
   - API preview inventory changes, if configured.
   - EIA official inventory changes.
   - Difference and percentage difference.
   - Accuracy history for API vs EIA where data exists.
   - Clear “preview, not official” badge.

8. Market confirmation strip:
   - WTI.
   - Brent.
   - Brent-WTI spread.
   - RBOB gasoline if available.
   - ULSD/heating oil if available.
   - Crack-spread proxies where source data is available.
   - WTI calendar spread if futures/settlement data is available.

9. Hormuz/chokepoint traffic panel:
   - Daily/regular chokepoint transit calls.
   - Estimated trade volume through the Strait of Hormuz.
   - Baseline comparison.
   - 7-day moving average.
   - AIS reliability warning.

10. Alerting:
    - Low inventory percentile alerts.
    - Abnormal draw/build alerts.
    - Cushing stress alerts.
    - SPR draw streak alerts.
    - API/EIA divergence alerts.
    - Data freshness alerts.
    - Market confirmation alerts.
    - Hormuz transit disruption alerts.
    - Refinery/product squeeze alerts.

11. Data exports:
    - CSV export for any metric and date range.
    - JSON export for current dashboard state.
    - Static PNG/SVG chart snapshot export if feasible.
    - Shareable URL query params for current UI state.

12. Persistent historical archive:
    - Raw source files retained.
    - Normalized canonical time series retained.
    - Derived metric snapshots retained.
    - Job-run manifests retained.
    - Alert history retained.
    - Scenario presets retained.

13. Operational dashboard/status:
    - Last successful data refresh.
    - Latest EIA week ending date.
    - Latest API preview date.
    - Latest PortWatch date.
    - Latest market-price date.
    - Source staleness warnings.
    - Job failures.

---

## 2. Non-negotiable accuracy rules

### 2.1 EIA is the source of record

For U.S. petroleum inventory, imports, exports, refinery inputs/utilization, product supplied, and weekly petroleum balances, the application must treat EIA as the official source of record.

Use EIA data in this priority order:

1. EIA Open Data API v2 or seriesid route for simple canonical time series.
2. EIA Weekly Petroleum Status Report CSV/XLS tables for table-level releases and latest weekly report context.
3. EIA legacy dnav XLS files as fallback for individual source keys.
4. EIA PDF only as a last resort for human verification; do not use PDF parsing as the primary production parser unless a CSV/XLS is unavailable.

### 2.2 Weekly official data, daily app refresh

The app must refresh daily, but must not pretend official EIA weekly inventory data is daily.

The app must distinguish:

- **Daily refresh**: application checks sources, updates market data, updates shipping data, rebuilds derived projections/alerts, and checks for new EIA releases.
- **Weekly official inventory update**: EIA weekly petroleum data release.
- **Weekly preview update**: API WSB or other preliminary data, if configured.
- **Daily market update**: FRED spot data, CME/ICE settlements, or another market-data provider.
- **Daily/regular shipping update**: PortWatch/IEA/AIS-derived chokepoint data.

### 2.3 “Tank bottom” must be labeled as an estimated stress floor

There is no single official universal U.S. oil “tank bottom.” The app must avoid implying otherwise.

The app must call this concept **stress floor** or **estimated tank-bottom proxy**. Display copy must make clear:

- Historical low is historical, not necessarily operational.
- 5th percentile is statistical, not physical.
- Custom floors are user assumptions.
- Config-defined operational floors are assumptions unless sourced.
- Capacity-based values are not equivalent to usable barrels.

### 2.4 Source confidence badges are mandatory

Every displayed metric must include one of these badges:

- `OFFICIAL`
- `PREVIEW`
- `MARKET`
- `SHIPPING_ESTIMATE`
- `SCENARIO`
- `CONFIG_ASSUMPTION`
- `DERIVED`

Derived values must show the source inputs used.

### 2.5 Units must be unambiguous

The application must use these default units:

- Inventory levels: **million barrels (MMbbl)**.
- EIA source storage: often **thousand barrels (Mbbl)**; normalize to MMbbl in derived/UI data.
- Flow rates: **million barrels per day (mb/d)** in UI; source data often thousand barrels per day.
- Weekly flow contributions: **million barrels per week (MMbbl/wk)**.
- Percent values: percent with one decimal place by default.
- Prices: USD/barrel or USD/gallon as applicable.

All internal schemas must carry unit metadata.

---

## 3. Architecture overview

### 3.1 Services

The app must consist of four main layers:

1. **Data layer**
   - Python source fetchers.
   - Raw file archive.
   - Normalization pipeline.
   - Derived metric builder.
   - Alert builder.
   - Scheduler.

2. **Internal API layer**
   - FastAPI service.
   - Reads derived JSON/Parquet cache from filesystem.
   - Serves data to frontend.
   - Accepts scenario POST requests and returns scenario projections.
   - Not intended as a public third-party API.

3. **Frontend UI layer**
   - Vite + React + TypeScript.
   - Interactive charts, KPI cards, toggles, sliders, comparison panels, exports.

4. **Nginx layer**
   - Serves built frontend assets.
   - Reverse-proxies `/api/*` to local FastAPI.
   - Handles gzip/brotli if available.
   - Provides TLS if deployed publicly.

### 3.2 Filesystem-first persistence

Persistent data must live under a configurable data root. Default:

```text
/var/lib/oil-stress/
```

Repository-local development default:

```text
./data/
```

The application must not require MySQL/Postgres. Use the filesystem as the primary persistence layer. Optional DuckDB may be used for local analytics/cache acceleration, but canonical data must remain rebuildable from raw files and normalized Parquet/JSON.

### 3.3 API independence

The frontend must not directly read source files. It must call the internal FastAPI service. This keeps source parsing, data shape, scenario logic, and validation in Python, while the frontend stays focused on visualization.

### 3.4 Rebuildability

The application must be able to rebuild all derived outputs from raw snapshots and normalized series.

Required rebuild commands:

```bash
python -m oilstress.cli fetch --all
python -m oilstress.cli normalize --all
python -m oilstress.cli derive --all
python -m oilstress.cli alerts --all
python -m oilstress.cli rebuild --all
```

---

## 4. Recommended repository layout

```text
oil-stress-monitor/
  SPECS.md
  README.md
  .env.example
  config/
    app.yaml
    sources.yaml
    series_registry.yaml
    floors.yaml
    alerts.yaml
    scenario_defaults.yaml
    nginx.conf.example
    systemd/
      oilstress-api.service
      oilstress-fetch.service
      oilstress-fetch.timer
      oilstress-eia-release-watch.service
      oilstress-eia-release-watch.timer
      oilstress-derive.service
      oilstress-derive.timer
  backend/
    pyproject.toml
    oilstress/
      __init__.py
      cli.py
      settings.py
      logging.py
      paths.py
      models/
        source.py
        series.py
        kpi.py
        scenario.py
        alert.py
        job.py
      api/
        app.py
        deps.py
        routes_health.py
        routes_status.py
        routes_metrics.py
        routes_timeseries.py
        routes_kpis.py
        routes_scenario.py
        routes_alerts.py
        routes_sources.py
        routes_exports.py
      data/
        fetchers/
          base.py
          eia_series.py
          eia_wpsr.py
          eia_dnav_xls.py
          doe_spr.py
          api_wsb.py
          fred.py
          market_provider.py
          portwatch.py
          iea_monitor.py
          baker_hughes.py
          manual_csv.py
        parsers/
          eia_wpsr_tables.py
          eia_xls_series.py
          fred.py
          portwatch.py
          api_wsb.py
        normalize.py
        validate.py
        manifest.py
        atomic.py
      derive/
        metrics.py
        seasonal.py
        projections.py
        waterfall.py
        scenario.py
        alerts.py
        prices.py
        confidence.py
      storage/
        parquet_store.py
        json_store.py
        raw_store.py
        cache.py
        duckdb_optional.py
      tests/
        fixtures/
        test_eia_series.py
        test_wpsr_parser.py
        test_derived_metrics.py
        test_scenario.py
        test_alerts.py
  frontend/
    package.json
    vite.config.ts
    tsconfig.json
    index.html
    src/
      main.tsx
      App.tsx
      api/
        client.ts
        types.ts
      state/
        dashboardStore.ts
        scenarioStore.ts
      components/
        KpiCard.tsx
        StressChart.tsx
        ScenarioPanel.tsx
        BalanceWaterfall.tsx
        SourceBadge.tsx
        AlertTray.tsx
        MetricSelector.tsx
        ReleaseStatus.tsx
        MarketStrip.tsx
        HormuzPanel.tsx
        EiaApiComparison.tsx
        DataFreshnessBanner.tsx
        ExportButton.tsx
      charts/
        chartConfig.ts
        stressChart.ts
        seasonalBands.ts
        waterfall.ts
      utils/
        units.ts
        formatting.ts
        dates.ts
        urlState.ts
      styles/
        globals.css
  scripts/
    install_ubuntu.sh
    build_frontend.sh
    deploy_local.sh
    backup_data.sh
    restore_data.sh
  data/                    # development only; ignored by git except .gitkeep
    .gitkeep
```

---

## 5. Ubuntu runtime requirements

### 5.1 System packages

Minimum packages:

```bash
sudo apt-get update
sudo apt-get install -y \
  python3.11 python3.11-venv python3-pip \
  nodejs npm \
  nginx \
  curl wget jq unzip \
  build-essential \
  libxml2 libxml2-dev libxslt1-dev \
  ca-certificates \
  git
```

If Ubuntu package Node is too old, install Node 20 LTS or later using NodeSource or `nvm`.

Recommended:

```bash
sudo apt-get install -y \
  sqlite3 \
  logrotate \
  certbot python3-certbot-nginx
```

SQLite is allowed for tiny operational metadata if needed, but not required. If used, it must not be the canonical store for metrics.

### 5.2 Python version

Use Python 3.11 or 3.12. Pin dependencies in `backend/pyproject.toml`.

Recommended backend dependencies:

```text
fastapi
uvicorn[standard]
gunicorn
pydantic>=2
pydantic-settings
httpx
requests
tenacity
pandas
polars
pyarrow
openpyxl
xlrd
python-dateutil
pytz
tzdata
orjson
PyYAML
beautifulsoup4
lxml
duckdb         # optional but recommended
pytest
pytest-cov
respx
```

### 5.3 Frontend version

Use:

- Vite.
- React.
- TypeScript.
- CSS modules, Tailwind, or plain CSS. Prefer Tailwind only if already comfortable; do not make styling block functional implementation.
- Chart library: **Apache ECharts** is recommended for performance and flexible overlays. Plotly is acceptable if the developer strongly prefers it.

Recommended frontend dependencies:

```text
@vitejs/plugin-react
react
react-dom
typescript
apache-echarts
echarts-for-react
zustand
zod
date-fns
lucide-react
```

---

## 6. Configuration

### 6.1 Environment variables

Create `.env.example`:

```bash
# Runtime
OILSTRESS_ENV=development
OILSTRESS_DATA_ROOT=./data
OILSTRESS_CONFIG_DIR=./config
OILSTRESS_TIMEZONE=America/New_York

# Internal API
OILSTRESS_API_HOST=127.0.0.1
OILSTRESS_API_PORT=8710
OILSTRESS_API_WORKERS=2

# EIA
EIA_API_KEY=
EIA_BASE_URL=https://api.eia.gov/v2
EIA_WPSR_BASE_URL=https://ir.eia.gov/wpsr
EIA_DNAV_BASE_URL=https://www.eia.gov/dnav/pet

# FRED
FRED_API_KEY=
FRED_BASE_URL=https://api.stlouisfed.org/fred

# Market provider
MARKET_PROVIDER=fred
CME_API_KEY=
ICE_API_KEY=
NASDAQ_DATA_LINK_API_KEY=

# API Weekly Statistical Bulletin provider
API_WSB_ENABLED=false
API_WSB_PROVIDER=manual_csv
API_WSB_MANUAL_DIR=./data/manual/api_wsb
API_WSB_USERNAME=
API_WSB_PASSWORD=

# PortWatch / chokepoints
PORTWATCH_ENABLED=true
PORTWATCH_DISCOVERY_URL=https://portwatch-imf-dataviz.hub.arcgis.com/search?collection=dataset
PORTWATCH_CHOKEPOINT_ID=chokepoint6

# Security
ALLOW_PUBLIC_API=false
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost

# Logging
LOG_LEVEL=INFO
```

Do not commit real API keys.

### 6.2 `config/app.yaml`

```yaml
app:
  name: "U.S. Oil Buffer Stress Monitor"
  timezone: "America/New_York"
  data_root: "/var/lib/oil-stress"
  default_as_of: "latest"
  default_unit_inventory: "MMbbl"
  default_unit_flow: "mb/d"
  default_projection_horizon_weeks: 26
  allow_scenario_save: true
  allow_csv_export: true
  allow_png_export: true

api:
  host: "127.0.0.1"
  port: 8710
  cache_ttl_seconds: 60
  max_series_points: 10000

frontend:
  default_metric_group: "core"
  default_floor_method: "seasonal_5y_low"
  default_draw_rate_method: "4w_avg"
  show_experimental_badges: true
```

### 6.3 `config/sources.yaml`

This file declares all external sources and confidence levels. It must be loaded at startup.

```yaml
sources:
  eia_open_data:
    label: "U.S. Energy Information Administration Open Data"
    confidence: "OFFICIAL"
    base_url: "https://api.eia.gov/v2"
    cadence: "weekly/monthly/daily depending on series"
    requires_key: true
    fallback: "eia_dnav_xls"

  eia_wpsr:
    label: "EIA Weekly Petroleum Status Report"
    confidence: "OFFICIAL"
    base_url: "https://www.eia.gov/petroleum/supply/weekly/"
    raw_base_url: "https://ir.eia.gov/wpsr"
    cadence: "weekly"
    release_timezone: "America/New_York"
    standard_release_time: "10:30"
    fallback_release_time_pdf: "13:00"

  eia_dnav_xls:
    label: "EIA dnav petroleum legacy XLS"
    confidence: "OFFICIAL"
    base_url: "https://www.eia.gov/dnav/pet"
    cadence: "weekly/monthly depending on series"

  doe_spr:
    label: "U.S. Department of Energy Strategic Petroleum Reserve"
    confidence: "OFFICIAL"
    urls:
      quick_facts: "https://www.energy.gov/hgeo/opr/spr-quick-facts"
      inventory: "https://www.energy.gov/ceser/spr-inventory"
      storage_sites: "https://www.energy.gov/hgeo/opr/spr-storage-sites"
    cadence: "periodic"

  api_wsb:
    label: "American Petroleum Institute Weekly Statistical Bulletin"
    confidence: "PREVIEW"
    url: "https://www.api.org/energy-insights/statistics/wsb"
    cadence: "weekly"
    release_timezone: "America/New_York"
    release_time: "16:30"
    requires_subscription: true

  fred:
    label: "FRED / Federal Reserve Bank of St. Louis"
    confidence: "MARKET"
    base_url: "https://api.stlouisfed.org/fred"
    cadence: "daily"
    requires_key: true

  cme:
    label: "CME Group Market Data"
    confidence: "MARKET"
    urls:
      wti_settlements: "https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.settlements.html"
      market_data_api: "https://dataservices.cmegroup.com/pages/CME-Data-Via-API"
    cadence: "daily/intraday depending on subscription"
    requires_subscription: true

  portwatch:
    label: "IMF PortWatch"
    confidence: "SHIPPING_ESTIMATE"
    urls:
      home: "https://portwatch.imf.org/"
      hormuz: "https://portwatch.imf.org/pages/chokepoint6"
      methodology: "https://portwatch.imf.org/pages/data-and-methodology"
      discovery: "https://portwatch-imf-dataviz.hub.arcgis.com/search?collection=dataset"
    cadence: "daily/regular"
    note: "AIS-based estimates can be affected by GPS jamming, AIS spoofing, and vessels going dark."

  iea_hormuz:
    label: "International Energy Agency Strait of Hormuz / Middle East chokepoints monitor"
    confidence: "SHIPPING_ESTIMATE"
    urls:
      hormuz_about: "https://www.iea.org/about/oil-security-and-emergency-response/strait-of-hormuz"
      monitor: "https://www.iea.org/data-and-statistics/data-tools/middle-east-maritime-chokepoints-shipping-monitor"
    cadence: "regular"
```

---

## 7. Filesystem data layout

Default data root:

```text
/var/lib/oil-stress/
```

Required structure:

```text
/var/lib/oil-stress/
  raw/
    eia/
      wpsr/
        yyyy-mm-dd_release/
          manifest.json
          table1.csv
          table1.xls
          table2.csv
          ...
          wpsrsummary.pdf
          wpsrall.pdf
      series/
        source_key=WCESTUS1/
          yyyy-mm-dd_fetch.json
          yyyy-mm-dd_response.json
          yyyy-mm-dd_raw.xls
      dnav_xls/
        WCESTUS1/
          yyyy-mm-dd_WCESTUS1w.xls
    doe_spr/
      yyyy-mm-dd/
        quick_facts.html
        storage_sites.html
        inventory.html
        parsed.json
    api_wsb/
      yyyy-mm-dd/
        manual.csv
        parsed.json
        manifest.json
    fred/
      DCOILWTICO/
        yyyy-mm-dd_response.json
      DCOILBRENTEU/
        yyyy-mm-dd_response.json
    market/
      cme/
      ice/
    portwatch/
      yyyy-mm-dd/
        discovery.json
        chokepoint6.json
        parsed.json
    iea/
      yyyy-mm-dd/
        hormuz_about.html
        monitor.html
        parsed.json
  normalized/
    timeseries/
      metrics.parquet
      metrics_latest.parquet
      metric_id=spr_crude_stocks/
        part-000.parquet
      metric_id=commercial_crude_ex_spr/
        part-000.parquet
    source_events.parquet
    release_calendar.parquet
    wpsr_tables.parquet
    source_metadata.json
  derived/
    latest/
      kpis.json
      metric_summaries.json
      stress_chart.json
      seasonal_bands.json
      waterfall.json
      comparison_api_eia.json
      market_strip.json
      hormuz_panel.json
      alerts.json
      source_status.json
    history/
      yyyy-mm-dd/
        kpis.json
        metric_summaries.json
        alerts.json
  cache/
    api/
      kpis_latest.json
      timeseries_core.json
      sources.json
  manifests/
    job_runs/
      yyyy-mm-dd/
        fetch_eia_wpsr.json
        fetch_eia_series.json
        derive_metrics.json
    raw_file_index.jsonl
    normalized_index.jsonl
  manual/
    api_wsb/
    floors/
    scenario_presets/
  logs/
    oilstress-fetch.log
    oilstress-api.log
    oilstress-derive.log
  locks/
    fetch_eia.lock
    derive.lock
  tmp/
```

### 7.1 Atomic write rule

All write operations must be atomic:

1. Write to `tmp/{uuid}.tmp`.
2. Flush and fsync if practical.
3. Rename to final path using atomic rename.
4. Update manifest after final file exists.

Never write partial JSON/Parquet directly to final paths.

### 7.2 Raw retention rule

Do not delete raw files by default. Raw files are the audit trail and rebuild source.

Add optional retention config only for development environments.

### 7.3 Normalized append rule

Normalized canonical time series should be append/rewrite safe:

- Rebuild from raw if necessary.
- Deduplicate by `(metric_id, period_end, source_id, source_key, report_week_end)`.
- If EIA revises data, store a new observation with updated `fetched_at` and `source_release_date`, but keep enough metadata to detect revision.
- `metrics_latest.parquet` may be overwritten as a convenience view.

---

## 8. Canonical schemas

### 8.1 Raw file manifest schema

Every raw fetch must create/update a manifest entry:

```json
{
  "raw_file_id": "uuid",
  "source_id": "eia_wpsr",
  "source_confidence": "OFFICIAL",
  "source_url": "https://ir.eia.gov/wpsr/table1.csv",
  "local_path": "/var/lib/oil-stress/raw/eia/wpsr/2026-05-28_release/table1.csv",
  "fetched_at_utc": "2026-05-28T16:02:31Z",
  "http_status": 200,
  "content_type": "text/csv",
  "content_length": 12345,
  "sha256": "...",
  "etag": "...",
  "last_modified": "...",
  "report_week_end": "2026-05-22",
  "release_date": "2026-05-28",
  "parser": "eia_wpsr_table_csv_v1",
  "parser_status": "pending|success|failed",
  "notes": []
}
```

### 8.2 Canonical time-series schema

Use Parquet for canonical normalized data.

Columns:

```text
metric_id: string
metric_label: string
period_start: date nullable
period_end: date
period_type: string                # daily, weekly, monthly, annual
report_week_end: date nullable
release_date: date nullable
value: float
unit: string                       # Mbbl, MMbbl, kb/d, mb/d, percent, USD/bbl, USD/gal
normalized_value: float            # default UI value in canonical display units
normalized_unit: string            # MMbbl, mb/d, percent, USD/bbl, etc.
source_id: string
source_key: string nullable
source_confidence: string
source_url: string nullable
raw_file_id: string nullable
fetched_at_utc: timestamp
updated_at_utc: timestamp
is_latest_for_period: bool
quality_flags: list<string>
notes: string nullable
```

### 8.3 KPI summary schema

`derived/latest/kpis.json`:

```json
{
  "as_of_utc": "2026-05-28T16:15:00Z",
  "latest_report_week_end": "2026-05-22",
  "latest_eia_release_date": "2026-05-28",
  "kpis": [
    {
      "metric_id": "spr_crude_stocks",
      "label": "SPR Crude Stocks",
      "group": "core_inventory",
      "value": 365.1,
      "unit": "MMbbl",
      "wow_change": -9.1,
      "wow_change_unit": "MMbbl",
      "wow_pct_change": -2.4,
      "four_week_avg_change": -4.3,
      "eight_week_avg_change": -3.1,
      "draw_streak_weeks": 6,
      "historical_percentile": 21.4,
      "seasonal_percentile_5y": 8.2,
      "selected_floor_method": "seasonal_5y_low",
      "selected_floor_value": 350.0,
      "weeks_to_floor": 3.5,
      "source_confidence": "OFFICIAL",
      "source_id": "eia_open_data",
      "source_label": "EIA",
      "source_freshness": "fresh",
      "last_updated_utc": "2026-05-28T16:12:00Z",
      "flags": ["official", "weekly"]
    }
  ]
}
```

### 8.4 Seasonal band schema

`derived/latest/seasonal_bands.json`:

```json
{
  "metric_id": "commercial_crude_ex_spr",
  "generated_at_utc": "2026-05-28T16:15:00Z",
  "basis": "week_of_year",
  "history_window_years": 5,
  "bands": [
    {
      "week": 1,
      "min": 410.1,
      "p05": 412.3,
      "p25": 420.4,
      "avg": 435.2,
      "p75": 450.9,
      "p95": 470.2,
      "max": 480.4
    }
  ]
}
```

### 8.5 Alert schema

`derived/latest/alerts.json`:

```json
{
  "generated_at_utc": "2026-05-28T16:15:00Z",
  "alerts": [
    {
      "alert_id": "uuid",
      "metric_id": "cushing_crude_stocks",
      "severity": "critical",
      "title": "Cushing below 10th seasonal percentile",
      "message": "Cushing stocks are 8.7% below the 5-year seasonal average and below the configured warning floor.",
      "triggered_at_utc": "2026-05-28T16:15:00Z",
      "report_week_end": "2026-05-22",
      "source_confidence": "DERIVED",
      "inputs": ["cushing_crude_stocks", "seasonal_band_cushing_crude_stocks"],
      "recommendation": "Review crude delivery hub stress and WTI calendar spread confirmation.",
      "dismissible": true
    }
  ]
}
```

### 8.6 Scenario request schema

The API must accept scenario requests in this shape:

```json
{
  "name": "50% Hormuz disruption for 8 weeks",
  "horizon_weeks": 12,
  "baseline_draw_method": "4w_avg",
  "floor_method": "seasonal_5y_low",
  "hormuz": {
    "disruption_pct": 50,
    "baseline_flow_mbd": 20.0,
    "bypass_capacity_mbd": 4.5,
    "bypass_utilization_pct": 80,
    "us_direct_import_loss_mbd": 0.5
  },
  "us_balance": {
    "spr_release_mbd": 1.0,
    "spr_delivery_lag_days": 13,
    "export_reduction_pct": 20,
    "refinery_run_cut_pct": 5,
    "domestic_production_delta_mbd": 0.0,
    "demand_response_pct": 2,
    "product_import_delta_mbd": 0.0
  },
  "product_model": {
    "enabled": true,
    "gasoline_yield_pct": null,
    "distillate_yield_pct": null,
    "jet_yield_pct": null
  }
}
```

### 8.7 Scenario response schema

```json
{
  "generated_at_utc": "2026-05-28T16:30:00Z",
  "assumptions": {},
  "summary": {
    "global_lost_flow_mbd": 5.5,
    "us_direct_import_loss_mbd": 0.5,
    "spr_barrels_used_mmbbl": 56.0,
    "commercial_crude_weeks_to_floor": 7.2,
    "spr_weeks_to_floor": 10.8,
    "gasoline_weeks_to_floor": 4.1,
    "distillate_weeks_to_floor": 5.6,
    "stress_score": 82
  },
  "paths": [
    {
      "metric_id": "commercial_crude_ex_spr",
      "unit": "MMbbl",
      "points": [
        {"week_index": 0, "date": "2026-05-22", "value": 441.7},
        {"week_index": 1, "date": "2026-05-29", "value": 435.2}
      ],
      "floor": 410.0,
      "breach_week_index": 7
    }
  ],
  "warnings": [
    "Product stock model uses approximate refinery-yield assumptions."
  ]
}
```

---

## 9. Source registry and metric registry

### 9.1 `config/series_registry.yaml`

This file is the central source-to-metric mapping. Implement it as data, not as hardcoded Python constants, except for validation enum values.

```yaml
metrics:
  spr_crude_stocks:
    label: "SPR Crude Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCSSTUS1.W"
    eia_source_key: "WCSSTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCSSTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  commercial_crude_ex_spr:
    label: "Commercial Crude Stocks Excluding SPR"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCESTUS1.W"
    eia_source_key: "WCESTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCESTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    comparability_note: "Commercial crude stock definitions changed historically. Default historical-floor calculations should use post-2016-10-07 unless configured otherwise."
    include_in_kpis: true
    include_in_stress_chart: true

  total_crude_incl_spr:
    label: "Total Crude Stocks Including SPR"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCRSTUS1.W"
    eia_source_key: "WCRSTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCRSTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  cushing_crude_stocks:
    label: "Cushing, OK Crude Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.W_EPC0_SAX_YCUOK_MBBL.W"
    eia_source_key: "W_EPC0_SAX_YCUOK_MBBL"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/W_EPC0_SAX_YCUOK_MBBLw.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  gasoline_total_stocks:
    label: "Total Motor Gasoline Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WGTSTUS1.W"
    eia_source_key: "WGTSTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WGTSTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  distillate_stocks:
    label: "Distillate Fuel Oil Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WDISTUS1.W"
    eia_source_key: "WDISTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WDISTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  jet_fuel_stocks:
    label: "Kerosene-Type Jet Fuel Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WKJSTUS1.W"
    eia_source_key: "WKJSTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WKJSTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: false
    include_in_stress_chart: true

  residual_fuel_stocks:
    label: "Residual Fuel Oil Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WRESTUS1.W"
    eia_source_key: "WRESTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WRESTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: false
    include_in_stress_chart: true

  propane_propylene_stocks:
    label: "Propane/Propylene Stocks"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WPRSTUS1.W"
    eia_source_key: "WPRSTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WPRSTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: false
    include_in_stress_chart: false

  total_petroleum_incl_spr:
    label: "Total Crude Oil and Petroleum Products Including SPR"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WTTSTUS1.W"
    eia_source_key: "WTTSTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WTTSTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  total_petroleum_ex_spr:
    label: "Total Crude Oil and Petroleum Products Excluding SPR"
    category: "inventory"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WTESTUS1.W"
    eia_source_key: "WTESTUS1"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WTESTUS1w.xls"
    unit_source: "Mbbl"
    unit_display: "MMbbl"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true
    include_in_stress_chart: true

  crude_production:
    label: "U.S. Crude Oil Field Production"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCRFPUS2.W"
    eia_source_key: "WCRFPUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCRFPUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  crude_imports_ex_spr:
    label: "U.S. Commercial Crude Imports Excluding SPR"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCEIMUS2.W"
    eia_source_key: "WCEIMUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCEIMUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  crude_imports_total:
    label: "U.S. Crude Imports"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCRIMUS2.W"
    eia_source_key: "WCRIMUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCRIMUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: false

  crude_exports:
    label: "U.S. Crude Exports"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCREXUS2.W"
    eia_source_key: "WCREXUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCREXUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  total_crude_products_exports:
    label: "U.S. Crude + Petroleum Product Exports"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WTTEXUS2.W"
    eia_source_key: "WTTEXUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WTTEXUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  refinery_crude_inputs:
    label: "Refinery Crude Inputs"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WCRRIUS2.W"
    eia_source_key: "WCRRIUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WCRRIUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  refinery_utilization:
    label: "Refinery Operable Capacity Utilization"
    category: "refining"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WPULEUS3.W"
    eia_source_key: "WPULEUS3"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WPULEUS3w.xls"
    unit_source: "percent"
    unit_display: "percent"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  total_product_supplied:
    label: "Total Petroleum Product Supplied"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WRPUPUS2.W"
    eia_source_key: "WRPUPUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WRPUPUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: true

  gasoline_product_supplied:
    label: "Finished Motor Gasoline Product Supplied"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WGFUPUS2.W"
    eia_source_key: "WGFUPUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WGFUPUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: false

  distillate_product_supplied:
    label: "Distillate Fuel Oil Product Supplied"
    category: "flow"
    source_priority: ["eia_open_data", "eia_dnav_xls", "eia_wpsr"]
    eia_series_id: "PET.WDIUPUS2.W"
    eia_source_key: "WDIUPUS2"
    dnav_xls_url: "https://www.eia.gov/dnav/pet/hist_xls/WDIUPUS2w.xls"
    unit_source: "kb/d"
    unit_display: "mb/d"
    cadence: "weekly"
    confidence: "OFFICIAL"
    include_in_kpis: false

  wti_spot:
    label: "WTI Spot Price"
    category: "market"
    source_priority: ["fred"]
    fred_series_id: "DCOILWTICO"
    unit_source: "USD/bbl"
    unit_display: "USD/bbl"
    cadence: "daily"
    confidence: "MARKET"
    include_in_market_strip: true

  brent_spot:
    label: "Brent Spot Price"
    category: "market"
    source_priority: ["fred"]
    fred_series_id: "DCOILBRENTEU"
    unit_source: "USD/bbl"
    unit_display: "USD/bbl"
    cadence: "daily"
    confidence: "MARKET"
    include_in_market_strip: true
```

### 9.2 Metric registry validation

At startup, validate:

- Every metric has a unique `metric_id`.
- Every metric has `label`, `category`, `unit_source`, `unit_display`, `cadence`, `confidence`.
- Every source listed in `source_priority` exists in `sources.yaml`.
- EIA series metrics must include either `eia_series_id`, `eia_source_key`, `dnav_xls_url`, or WPSR table mapping.
- FRED metrics must include `fred_series_id`.
- UI must not show a metric missing source metadata.

---

## 10. Data fetching layer

### 10.1 Fetcher interface

All fetchers must implement a common interface:

```python
class FetchResult(BaseModel):
    source_id: str
    success: bool
    fetched_at_utc: datetime
    raw_files: list[RawFileManifest]
    parsed_records: int = 0
    errors: list[str] = []
    warnings: list[str] = []

class BaseFetcher(Protocol):
    source_id: str
    def fetch(self, *, force: bool = False) -> FetchResult: ...
```

Fetchers must not directly update frontend cache. They only write raw files/manifests and optionally parsed staging files.

### 10.2 HTTP behavior

All HTTP fetchers must:

- Use a clear User-Agent, for example: `oil-stress-monitor/1.0 contact=your-email-if-configured`.
- Use timeouts: connect 10 seconds, read 60 seconds by default.
- Retry idempotent GET requests with exponential backoff.
- Respect HTTP 429 and 503 using backoff.
- Store response headers in manifest.
- Store response body raw when successful.
- For 304 Not Modified, record a successful no-change fetch event.
- On failure, do not delete prior data.

### 10.3 EIA Open Data / series fetcher

Fetcher: `backend/oilstress/data/fetchers/eia_series.py`

Purpose:

- Fetch canonical EIA time series in `series_registry.yaml`.
- Prefer EIA API v2 `seriesid` route where an `eia_series_id` exists.
- If API key is missing or API call fails, fallback to dnav XLS URL.

Request pattern:

```text
https://api.eia.gov/v2/seriesid/{series_id}?api_key={EIA_API_KEY}
```

For example:

```text
https://api.eia.gov/v2/seriesid/PET.WCESTUS1.W?api_key=...
```

Implementation details:

- Fetch full series on initial run.
- On subsequent runs, fetch at least the latest 104 weeks to catch revisions.
- Use `sort[0][column]=period`, `sort[0][direction]=desc`, and `length` if supported by the route.
- If the route returns unexpected shape, log and fallback to XLS.
- Normalize period dates to `period_end`.
- Convert source values to canonical display units.

Fallback dnav XLS:

```text
https://www.eia.gov/dnav/pet/hist_xls/{source_key}w.xls
```

For source keys that include underscores or nonstandard suffixes, use the explicit `dnav_xls_url` from the registry rather than trying to generate the URL.

### 10.4 EIA WPSR fetcher

Fetcher: `backend/oilstress/data/fetchers/eia_wpsr.py`

Purpose:

- Fetch the current WPSR landing page.
- Discover current release date, week-ending date, next release date, and table links.
- Fetch all relevant CSV and XLS tables.
- Fetch `wpsrsummary.pdf`, `overview.pdf`, and `wpsrall.pdf` for archive and manual verification.
- Parse WPSR tables that expose data not easily available from individual time series.

Source page:

```text
https://www.eia.gov/petroleum/supply/weekly/
```

Raw table base URL:

```text
https://ir.eia.gov/wpsr/
```

Known current table patterns:

```text
https://ir.eia.gov/wpsr/table1.csv
https://ir.eia.gov/wpsr/psw01.xls
https://ir.eia.gov/wpsr/table2.csv
https://ir.eia.gov/wpsr/psw02.xls
...
```

Do not assume these patterns are eternal. The fetcher must parse the WPSR landing page table links and use the links it discovers. Use patterns only as fallback.

Required WPSR tables to fetch:

- Table 1: U.S. Petroleum Balance Sheet.
- Table 2: U.S. Inputs and Production by PAD District.
- Table 3: Refiner and Blender Net Production.
- Table 4: Stocks of Crude Oil by PAD District, and Stocks of Petroleum Products, U.S. Totals.
- Table 5: Stocks of Total Motor Gasoline and Fuel Ethanol by PAD District.
- Table 5A: Stocks of Total Motor Gasoline and Fuel Ethanol by PAD District with Total Gasoline by Sub-PADD.
- Table 6: Stocks of Distillate, Kerosene-Type Jet Fuel, Residual Fuel Oil, and Propane/Propylene by PAD District.
- Table 7: Imports and Exports of Crude Oil and Products.
- Table 8: Preliminary Crude Imports by Country of Origin.
- Table 9: U.S. and PAD District Weekly Estimates.
- Table 11: Spot Prices of Crude Oil, Motor Gasoline, and Heating Oil.
- Table 12: Spot Prices of Ultra-Low Sulfur Diesel Fuel, Kerosene-Type Jet Fuel, and Propane.
- Table 14: U.S. Retail Motor Gasoline and On-Highway Diesel Fuel Prices.

Table 10 and Table 13 may be discontinued or partially unavailable; fetch and archive if present, but do not make app health depend on them.

### 10.5 EIA release watcher

EIA WPSR release is normally weekly. Implement a special release watcher around the expected release window.

Config:

```yaml
eia_release_watch:
  timezone: "America/New_York"
  standard_day: "Wednesday"
  standard_time: "10:30"
  polling_windows:
    - day: "Wednesday"
      start: "10:20"
      end: "13:45"
      interval_seconds: 120
    - day: "Thursday"
      start: "10:20"
      end: "13:45"
      interval_seconds: 120
  holiday_schedule_url: "https://www.eia.gov/petroleum/supply/weekly/schedule.php"
```

Implementation:

- Fetch EIA schedule page daily.
- Parse known alternate release dates when possible.
- If schedule parsing fails, fall back to Wednesday and Thursday polling windows.
- During release window, poll WPSR page and table CSVs.
- Detect new release by week-ending date or release date change.
- Once new release is detected, fetch all WPSR assets and run normalize + derive.
- If release delayed or no new data, show frontend stale/release-pending banner.

### 10.6 DOE SPR fetcher

Fetcher: `backend/oilstress/data/fetchers/doe_spr.py`

Purpose:

- Fetch DOE SPR quick facts, inventory page, and storage sites page.
- Extract site-level inventory and storage capacity when available.
- Extract sweet/sour breakdown when available.
- Extract maximum nominal drawdown capability and time-to-market notes when available.

Required pages:

```text
https://www.energy.gov/hgeo/opr/spr-quick-facts
https://www.energy.gov/ceser/spr-inventory
https://www.energy.gov/hgeo/opr/spr-storage-sites
```

Normalize to metrics:

- `spr_site_inventory_bayou_choctaw_sweet`
- `spr_site_inventory_bayou_choctaw_sour`
- `spr_site_inventory_big_hill_sweet`
- `spr_site_inventory_big_hill_sour`
- `spr_site_inventory_bryan_mound_sweet`
- `spr_site_inventory_bryan_mound_sour`
- `spr_site_inventory_west_hackberry_sweet`
- `spr_site_inventory_west_hackberry_sour`
- `spr_authorized_capacity_total`
- `spr_authorized_capacity_by_site`
- `spr_nominal_max_drawdown_mbd`
- `spr_time_to_market_days`

Site-level DOE pages may not be as regularly updated as EIA weekly SPR series. For total SPR barrels, the UI must prefer EIA weekly `spr_crude_stocks`. DOE site-level data should be displayed as contextual, with its own freshness label.

### 10.7 API Weekly Statistical Bulletin fetcher

Fetcher: `backend/oilstress/data/fetchers/api_wsb.py`

Purpose:

- Ingest API WSB preview numbers when configured.
- API WSB is a subscription product distributed through providers such as LSEG/ICE; do not assume public machine-readable data is available.
- Support a manual CSV ingestion mode by default.

Manual ingestion directory:

```text
/var/lib/oil-stress/manual/api_wsb/
```

Accepted manual CSV schema:

```csv
release_datetime_et,report_week_end,metric_id,change_mmbbl,level_mmbbl,source_note
2026-05-27T16:30:00-04:00,2026-05-22,commercial_crude_ex_spr,-2.8,,API WSB via manual entry
2026-05-27T16:30:00-04:00,2026-05-22,gasoline_total_stocks,-3.2,,API WSB via manual entry
2026-05-27T16:30:00-04:00,2026-05-22,distillate_stocks,1.1,,API WSB via manual entry
2026-05-27T16:30:00-04:00,2026-05-22,cushing_crude_stocks,-2.9,,API WSB via manual entry
```

Provider ingestion:

- Add pluggable provider interface for LSEG/ICE/Nasdaq/other licensed data.
- Provider credentials must be supplied through environment variables or encrypted secrets.
- Provider data must be normalized to the same preview schema.

UI rule:

- API values must always show `PREVIEW` badge.
- When EIA official data arrives for the same week, comparison panel must show difference and mark API data as superseded.

### 10.8 FRED fetcher

Fetcher: `backend/oilstress/data/fetchers/fred.py`

Purpose:

- Fetch daily WTI and Brent spot prices, and any other public FRED series configured.

Default FRED series:

- `DCOILWTICO`: WTI Cushing spot price.
- `DCOILBRENTEU`: Brent spot price.

FRED request pattern:

```text
https://api.stlouisfed.org/fred/series/observations?series_id={series_id}&api_key={FRED_API_KEY}&file_type=json
```

If no FRED API key is configured, support CSV fallback:

```text
https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILWTICO
```

FRED values may have missing days represented as `.`. Store them as null and exclude from price calculations.

### 10.9 Market provider fetcher

Fetcher: `backend/oilstress/data/fetchers/market_provider.py`

Purpose:

- Provide future extensibility for CME/ICE/Nasdaq Data Link/other providers.
- Fetch WTI futures settlements, Brent futures settlements, RBOB, ULSD, calendar spreads, and crack-spread inputs if credentials exist.

Priority:

1. Paid/authorized provider configured in `MARKET_PROVIDER`.
2. FRED spot fallback.
3. WPSR spot price table fallback for weekly values.

Market provider must not scrape pages in a way that violates terms of service. If a provider requires subscription, implement as disabled until credentials are configured.

### 10.10 PortWatch / Hormuz fetcher

Fetcher: `backend/oilstress/data/fetchers/portwatch.py`

Purpose:

- Fetch IMF PortWatch data for Strait of Hormuz chokepoint traffic if accessible.
- Use ArcGIS Hub discovery where possible.
- Store daily transit calls and estimated trade volume.
- Add AIS limitations warning.

Preferred discovery URL:

```text
https://portwatch-imf-dataviz.hub.arcgis.com/search?collection=dataset
```

Implementation requirements:

- Discover datasets matching:
  - `Daily Chokepoint Transit Calls`
  - `Trade Volume Estimates`
  - `chokepoint`
  - `Strait of Hormuz`
- Prefer ArcGIS REST query endpoints returned by discovery.
- Filter to `chokepoint6` / Strait of Hormuz.
- Store raw discovery response and raw dataset response.
- If discovery fails, do not break app; set Hormuz panel stale/unavailable.
- If data is available only via CSV download, fetch CSV and parse.

Normalized metrics:

- `hormuz_transit_calls_daily`
- `hormuz_trade_volume_tons_daily`
- `hormuz_transit_calls_7d_avg`
- `hormuz_trade_volume_7d_avg`
- `hormuz_transit_calls_vs_baseline_pct`
- `hormuz_trade_volume_vs_baseline_pct`

Baseline:

- Configurable default baseline period.
- If no baseline configured, use trailing pre-event 90-day average or user-configured pre-crisis period.

AIS warning must be displayed whenever these metrics are shown.

### 10.11 IEA Hormuz fetcher

Fetcher: `backend/oilstress/data/fetchers/iea_monitor.py`

Purpose:

- Fetch IEA Strait of Hormuz context page and Middle East Maritime Chokepoints Shipping Monitor metadata.
- Store IEA-provided baseline facts and update date.
- Do not rely on IEA page as the primary machine-readable data source unless a stable data endpoint exists.

Normalize to contextual metadata:

- `iea_hormuz_baseline_oil_flow_mbd`
- `iea_hormuz_share_world_seaborne_oil_pct`
- `iea_hormuz_bypass_capacity_min_mbd`
- `iea_hormuz_bypass_capacity_max_mbd`
- `iea_hormuz_lng_trade_share_pct`
- `iea_monitor_last_updated`

These values are assumptions/context for scenario defaults, not live inventory metrics.

### 10.12 Baker Hughes rig-count fetcher

Optional but included for 1.0.

Purpose:

- Fetch weekly rig count as a slow supply-response signal.
- Display in a secondary panel or alert context.

If reliable machine-readable access is not immediately available, implement manual CSV ingestion and placeholder provider interface.

---

## 11. Data normalization rules

### 11.1 Unit conversions

Implement in `backend/oilstress/utils/units.py` or equivalent.

Rules:

```text
Mbbl -> MMbbl: value / 1000
kb/d -> mb/d: value / 1000
MMbbl -> Mbbl: value * 1000
mb/d -> MMbbl/week: value * 7
kb/d -> MMbbl/week: value * 7 / 1000
percent -> percent: unchanged
USD/bbl -> USD/bbl: unchanged
USD/gal -> USD/gal: unchanged
```

### 11.2 Date conventions

- EIA weekly petroleum series use `period_end` as week-ending Friday.
- Release date may be Wednesday, Thursday, or other date if holiday-adjusted.
- Market data uses daily observation date.
- Scenario generated paths use synthetic dates based on latest official report week ending date unless user selects another base date.
- Store all timestamps in UTC; display in America/New_York by default.

### 11.3 Deduplication

Primary deduplication key:

```text
(metric_id, period_end, source_id, source_key)
```

For WPSR rows:

```text
(metric_id, report_week_end, source_id, wpsr_table_id, row_path)
```

If a value for the same key changes on later fetch, store revision metadata and set `is_latest_for_period` on the newest record.

### 11.4 Quality flags

Available quality flags:

```text
fresh
stale
missing_value
source_unavailable
parser_warning
parser_failed
unit_inferred
date_inferred
manual_entry
preview_superseded
revision_detected
outlier_possible
holiday_release
low_confidence_scrape
scenario_assumption
```

---

## 12. Derived metrics

### 12.1 Week-over-week change

For inventory metric `x`:

```text
wow_change = x_t - x_{t-1}
wow_pct_change = 100 * wow_change / x_{t-1}
```

Display convention:

- Negative inventory change = drawdown.
- Positive inventory change = build.
- Use red/down semantics only in UI if SCREENS.md later chooses colors; do not encode color assumptions in this spec.

### 12.2 Rolling average change

For inventory metric:

```text
change_t = x_t - x_{t-1}
rolling_change_N = average(change_t, change_{t-1}, ..., change_{t-N+1})
```

For draw rate display:

```text
draw_rate_N = -rolling_change_N
```

If `rolling_change_N` is positive, draw rate is negative and weeks-to-floor should be “not drawing” or infinity.

### 12.3 Draw/build streak

```text
if latest change < 0:
  draw_streak = consecutive weeks of change < 0 ending at latest
  build_streak = 0
elif latest change > 0:
  build_streak = consecutive weeks of change > 0 ending at latest
  draw_streak = 0
else:
  both = 0
```

### 12.4 Historical percentile

All-time percentile:

```text
percentile = percent_rank(value_t, all comparable historical values)
```

Seasonal percentile:

```text
seasonal_percentile_Ny = percent_rank(value_t, values from same EIA week-of-year over prior N complete years)
```

For commercial crude excluding SPR, default comparable historical values should start after the relevant definition-change date configured in `series_registry.yaml`, unless the user toggles “all history.”

### 12.5 Seasonal bands

Generate seasonal bands by week of year:

- 5-year band.
- 10-year band.
- All-time comparable band.

For each week number compute:

- min.
- 5th percentile.
- 25th percentile.
- mean.
- median.
- 75th percentile.
- 95th percentile.
- max.

Week-of-year handling:

- Use ISO week where practical.
- For EIA week-ending dates, also store `eia_week_index` as 1-53 by ordering Fridays in year.
- Week 53 values should compare to week 52 or 53 according to config. Default: merge week 53 into week 52 band for smoother display.

### 12.6 Weeks to floor

For an inventory metric:

```text
selected_draw_rate = positive MMbbl/week number
buffer = current_inventory - selected_floor
weeks_to_floor = buffer / selected_draw_rate
```

Rules:

- If `buffer <= 0`, weeks_to_floor = 0 and severity is at/under floor.
- If selected draw rate <= 0, weeks_to_floor = null/infinity and UI shows “Not drawing at selected rate.”
- Never show negative weeks.
- Include floor method and draw method in tooltip/API response.

### 12.7 Stress score

Compute a 0-100 score for each core metric and a combined dashboard score.

Recommended metric-level components:

```text
inventory_percentile_component = 100 - seasonal_percentile_5y
weeks_to_floor_component = clamp(100 * (1 - weeks_to_floor / 12), 0, 100)
draw_intensity_component = clamp(abs(latest_draw_zscore) / 3 * 100, 0, 100)
streak_component = clamp(draw_streak_weeks / 8 * 100, 0, 100)
```

Default weighted score:

```text
metric_stress_score =
  0.35 * inventory_percentile_component +
  0.35 * weeks_to_floor_component +
  0.20 * draw_intensity_component +
  0.10 * streak_component
```

Combined dashboard score:

```text
combined_score = weighted average of:
  commercial_crude_ex_spr: 0.20
  spr_crude_stocks: 0.15
  total_crude_incl_spr: 0.15
  cushing_crude_stocks: 0.20
  gasoline_total_stocks: 0.15
  distillate_stocks: 0.15
```

Make weights configurable.

### 12.8 Balance waterfall

The weekly balance waterfall must be computed at two levels:

#### 12.8.1 Reported inventory-change waterfall

This is straightforward and must always be available:

```text
previous_inventory
+ reported_change
= current_inventory
```

Break reported changes into:

- Commercial crude change.
- SPR change.
- Gasoline change.
- Distillate change.
- Jet fuel change.
- Other oils/product changes.
- Total crude/products change.

#### 12.8.2 Implied crude-balance waterfall

This is a derived approximation and must be labeled as such.

For commercial crude:

```text
implied_weekly_change_mmbbl =
  + crude_production_mbd * 7
  + crude_imports_ex_spr_mbd * 7
  - crude_exports_mbd * 7
  - refinery_crude_inputs_mbd * 7
  + adjustment_mmbbl
```

Solve residual:

```text
adjustment_mmbbl = reported_commercial_crude_change - (
  production*7 + imports*7 - exports*7 - refinery_inputs*7
)
```

Display residual as:

```text
EIA adjustment / unaccounted / timing / rounding
```

Do not imply this residual is manipulation. It is a balancing item caused by timing, measurement, survey, transit, and definitional issues.

For total crude including SPR:

```text
reported_total_crude_change = reported_commercial_crude_change + reported_spr_change
```

Add SPR as a separate waterfall bar.

### 12.9 Product stress calculations

For gasoline and distillates:

- Calculate inventory level, wow change, rolling changes, seasonal percentile, weeks-to-floor.
- Calculate days of supply where product supplied data exists:

```text
days_of_supply = product_stocks_mmbbl / product_supplied_mbd
```

Prefer 4-week average product supplied when available.

### 12.10 Market confirmation

Derived market metrics:

```text
brent_wti_spread = brent_spot - wti_spot
wti_daily_change = wti_t - wti_t-1
brent_daily_change = brent_t - brent_t-1
```

If futures data exists:

```text
wti_front_second_spread = CL_front_settle - CL_second_settle
rbob_crack_proxy = rbob_front_usd_per_gal * 42 - wti_front_usd_per_bbl
ulsd_crack_proxy = ulsd_front_usd_per_gal * 42 - wti_front_usd_per_bbl
```

If futures data does not exist, do not fake futures spreads. Use available spot data and show provider limitations.

---

## 13. Stress floors

### 13.1 `config/floors.yaml`

```yaml
floor_methods:
  default: "seasonal_5y_low"
  available:
    - historical_low
    - historical_5th_percentile
    - seasonal_5y_low
    - seasonal_5y_p05
    - seasonal_10y_low
    - seasonal_10y_p05
    - custom
    - config_operational_floor
    - config_emergency_floor

metric_floors:
  spr_crude_stocks:
    config_operational_floor_mmbbl: null
    config_emergency_floor_mmbbl: null
    user_default_floor_mmbbl: null
    note: "No universal official tank-bottom proxy. Use historical/statistical/custom floors unless a sourced operational floor is configured."

  commercial_crude_ex_spr:
    config_operational_floor_mmbbl: null
    config_emergency_floor_mmbbl: null
    historical_comparable_start: "2016-10-07"

  cushing_crude_stocks:
    config_operational_floor_mmbbl: null
    config_emergency_floor_mmbbl: null
    historical_comparable_start: "2004-04-09"

  gasoline_total_stocks:
    config_operational_floor_mmbbl: null
    config_emergency_floor_mmbbl: null

  distillate_stocks:
    config_operational_floor_mmbbl: null
    config_emergency_floor_mmbbl: null
```

### 13.2 User custom floors

Frontend must allow user custom floors. Store saved custom floors in:

```text
/var/lib/oil-stress/manual/floors/user_floors.json
```

Schema:

```json
{
  "updated_at_utc": "2026-05-28T16:15:00Z",
  "floors": {
    "commercial_crude_ex_spr": {
      "value": 390.0,
      "unit": "MMbbl",
      "label": "My commercial crude stress floor"
    }
  }
}
```

If the app is single-user/local, no auth is required by default. If public deployment is enabled, protect write endpoints.

---

## 14. Scenario engine

### 14.1 Goals

The scenario engine must help users understand how U.S. petroleum buffers may evolve under supply/distribution shocks, not make deterministic forecasts.

It must produce:

- Inventory paths.
- Weeks-to-floor paths.
- SPR barrels required.
- Product stress estimates.
- Warnings and assumptions.
- Sensitivity outputs.

### 14.2 Base data inputs

Use latest official EIA weekly data by default:

- Current inventory levels.
- Baseline inventory changes.
- Current imports.
- Current exports.
- Current refinery inputs.
- Current crude production.
- Current product supplied.
- Current product stocks.
- Current SPR stocks.

If latest official EIA data is stale, scenario API must include a warning.

### 14.3 Baseline draw methods

Available baseline methods:

```text
latest_week
4w_avg
8w_avg
13w_avg
seasonal_avg_same_week
zero_change
custom
```

Default: `4w_avg`.

### 14.4 Hormuz inputs

Scenario model input parameters:

```text
hormuz_disruption_pct: 0-100
hormuz_baseline_flow_mbd: default from IEA context, configurable, default 20.0
bypass_capacity_mbd: default midpoint from IEA context, configurable, default 4.5
bypass_utilization_pct: 0-100, default 80
us_direct_import_loss_mbd: user-configured or estimated from EIA Table 8 country imports
shock_duration_weeks: 1-52
```

Global lost flow:

```text
raw_disrupted_flow = hormuz_baseline_flow_mbd * hormuz_disruption_pct / 100
usable_bypass = bypass_capacity_mbd * bypass_utilization_pct / 100
global_lost_flow_mbd = max(0, raw_disrupted_flow - usable_bypass)
```

U.S. direct import loss:

```text
us_direct_import_loss_mbd = user input if provided
else estimate from WPSR Table 8 country imports from Hormuz-dependent origins
```

Hormuz-dependent origins for estimates:

- Iraq.
- Kuwait.
- Qatar if crude imports exist.
- Saudi Arabia, unless cargoes are clearly Red Sea/Fujairah routed; do not overfit without cargo data.
- United Arab Emirates.
- Iran if applicable.
- Bahrain if applicable.

This estimate must be labeled as approximate because EIA weekly country origin does not necessarily identify chokepoint route.

### 14.5 U.S. balance overlay model

Apply scenario deltas to baseline weekly inventory change.

For commercial crude:

```text
baseline_change_mmbbl_per_week = selected baseline change
import_loss_effect = -1 * us_direct_import_loss_mbd * 7
export_reduction_effect = current_crude_exports_mbd * export_reduction_pct/100 * 7
refinery_run_cut_effect = current_refinery_crude_inputs_mbd * refinery_run_cut_pct/100 * 7
domestic_prod_effect = domestic_production_delta_mbd * 7
spr_release_effect = delivered_spr_release_mbd * 7

scenario_commercial_change =
  baseline_change_mmbbl_per_week
  + import_loss_effect
  + export_reduction_effect
  + refinery_run_cut_effect
  + domestic_prod_effect
  + spr_release_effect
```

Interpretation:

- Import loss makes commercial crude inventory lower, so it is negative.
- Export reduction keeps barrels home, so it is positive.
- Refinery run cut reduces crude consumption, so commercial crude inventory change is positive, but product stress worsens.
- Domestic production increase is positive.
- SPR release delivered into the commercial system is positive for commercial crude but negative for SPR.

For SPR:

```text
scenario_spr_change = baseline_spr_change - spr_release_mbd * 7 + spr_refill_mbd * 7
```

Include delivery lag:

- SPR inventory declines starting week 0 or week 1 depending on release assumption.
- Commercial crude benefit starts after `spr_delivery_lag_days`.
- For a 13-day lag, week 1 may receive partial benefit and week 2 full benefit.

### 14.6 Product stock model

A refinery run cut reduces product output. This may protect crude inventory while increasing gasoline/distillate/jet stress.

Default approximate model:

```text
lost_refinery_input_mbd = current_refinery_crude_inputs_mbd * refinery_run_cut_pct/100
```

Determine product yields from WPSR Table 3 / recent product net production if available:

```text
gasoline_yield = recent_gasoline_net_production_mbd / recent_refinery_gross_inputs_mbd
distillate_yield = recent_distillate_net_production_mbd / recent_refinery_gross_inputs_mbd
jet_yield = recent_jet_net_production_mbd / recent_refinery_gross_inputs_mbd
```

If yields unavailable, use conservative configurable defaults and show warning:

```yaml
product_yield_defaults:
  gasoline_pct: 45
  distillate_pct: 30
  jet_pct: 8
  other_pct: 17
```

Product stock scenario changes:

```text
gasoline_scenario_change = baseline_gasoline_change
  - lost_refinery_input_mbd * gasoline_yield_pct/100 * 7
  + gasoline_import_delta_mbd * 7
  - gasoline_demand_delta_mbd * 7

distillate_scenario_change = baseline_distillate_change
  - lost_refinery_input_mbd * distillate_yield_pct/100 * 7
  + distillate_import_delta_mbd * 7
  - distillate_demand_delta_mbd * 7
```

Demand response:

```text
product_demand_delta_mbd = -current_product_supplied_mbd * demand_response_pct/100
```

A positive `demand_response_pct` means lower demand, which supports product stocks.

### 14.7 Scenario sensitivity

The scenario API must optionally generate sensitivity tables:

- Weeks-to-floor vs SPR release rate.
- Weeks-to-floor vs export reduction percentage.
- Weeks-to-floor vs refinery run cut.
- Weeks-to-floor vs import loss.
- Product weeks-to-floor vs refinery run cut.

Sensitivity endpoint:

```http
POST /api/scenario/sensitivity
```

### 14.8 Scenario presets

Store scenario presets in:

```text
/var/lib/oil-stress/manual/scenario_presets/presets.json
```

Default presets:

1. `baseline_current_draw`
2. `mild_hormuz_disruption_25pct_4w`
3. `moderate_hormuz_disruption_50pct_8w`
4. `severe_hormuz_disruption_75pct_12w`
5. `full_hormuz_closure_100pct_4w`
6. `spr_max_release_no_export_restraint`
7. `export_restraint_refinery_cut`
8. `product_squeeze_refinery_cut`

Each preset must include a human-readable assumptions summary.

---

## 15. Alert engine

### 15.1 Alert configuration

`config/alerts.yaml`:

```yaml
alerts:
  enabled: true
  severity_thresholds:
    info: 0
    warning: 50
    critical: 80

  rules:
    low_seasonal_percentile:
      enabled: true
      metrics:
        - commercial_crude_ex_spr
        - spr_crude_stocks
        - total_crude_incl_spr
        - cushing_crude_stocks
        - gasoline_total_stocks
        - distillate_stocks
      warning_below_pct: 20
      critical_below_pct: 10

    weeks_to_floor:
      enabled: true
      warning_below_weeks: 8
      critical_below_weeks: 4

    abnormal_draw:
      enabled: true
      zscore_warning: 2.0
      zscore_critical: 3.0
      seasonal_window_years: 10

    draw_streak:
      enabled: true
      warning_weeks: 4
      critical_weeks: 8

    spr_large_weekly_draw:
      enabled: true
      warning_mmbbl: 3.0
      critical_mmbbl: 7.0

    cushing_low_absolute:
      enabled: true
      warning_mmbbl: null
      critical_mmbbl: null
      note: "Set configured absolute thresholds only if you have a defensible operational basis."

    api_eia_divergence:
      enabled: true
      warning_mmbbl: 2.0
      critical_mmbbl: 5.0

    hormuz_transit_drop:
      enabled: true
      warning_pct_drop_vs_baseline: 25
      critical_pct_drop_vs_baseline: 50

    data_staleness:
      enabled: true
      eia_weekly_max_age_days: 10
      price_daily_max_age_days: 5
      portwatch_max_age_days: 7
```

### 15.2 Alert output

Alerts must be generated after every derive run and stored in:

```text
derived/latest/alerts.json
derived/history/yyyy-mm-dd/alerts.json
```

### 15.3 Alert messages

Alert messages must contain:

- Metric.
- Current value.
- Threshold/floor/percentile.
- Time period.
- Source freshness.
- Why it matters.
- Whether it is official, preview, market, shipping, or scenario.

Example:

```text
Cushing crude stocks are at 23.0 MMbbl, below the 10th percentile for this week of year. At the current 4-week draw rate, the selected floor would be reached in 3.8 weeks. Source: EIA weekly data, report week ending 2026-05-22.
```

Do not use manipulative or conspiratorial wording.

---

## 16. Internal API layer

### 16.1 General API requirements

- Use FastAPI.
- Serve JSON only by default.
- Bind to `127.0.0.1` unless explicitly configured otherwise.
- Nginx reverse proxies `/api/*`.
- Use Pydantic models for every request/response.
- Include `generated_at_utc` and `data_freshness` in all substantial responses.
- Include `source_status` where relevant.
- Return 503 if no initial data has ever been built.
- Return warnings rather than failing when optional sources are unavailable.

### 16.2 Endpoints

#### `GET /api/health`

Returns lightweight health:

```json
{
  "ok": true,
  "service": "oilstress-api",
  "version": "1.0.0",
  "time_utc": "2026-05-28T16:20:00Z"
}
```

#### `GET /api/status`

Returns source status, data freshness, job status:

```json
{
  "ok": true,
  "latest_eia_report_week_end": "2026-05-22",
  "latest_eia_release_date": "2026-05-28",
  "sources": [
    {
      "source_id": "eia_wpsr",
      "status": "fresh",
      "last_success_utc": "2026-05-28T16:05:00Z",
      "latest_period": "2026-05-22"
    }
  ],
  "jobs": [
    {
      "job_id": "fetch_eia_wpsr",
      "last_status": "success",
      "last_run_utc": "2026-05-28T16:05:00Z"
    }
  ],
  "warnings": []
}
```

#### `GET /api/metrics`

Returns registry of available metrics.

Query params:

- `category`
- `include_hidden`

#### `GET /api/kpis`

Query params:

- `as_of=latest|YYYY-MM-DD`
- `group=core|inventory|flows|market|all`
- `floor_method=...`
- `draw_method=...`

Returns KPI summary.

#### `GET /api/timeseries`

Query params:

- `metrics=commercial_crude_ex_spr,spr_crude_stocks`
- `start=YYYY-MM-DD`
- `end=YYYY-MM-DD`
- `frequency=weekly|daily|monthly`
- `include_derived=true|false`
- `unit=display|source`

Returns points:

```json
{
  "generated_at_utc": "...",
  "series": [
    {
      "metric_id": "commercial_crude_ex_spr",
      "label": "Commercial Crude Stocks Excluding SPR",
      "unit": "MMbbl",
      "source_confidence": "OFFICIAL",
      "points": [
        {"date": "2026-05-22", "value": 441.7, "flags": []}
      ]
    }
  ]
}
```

#### `GET /api/seasonal`

Query params:

- `metric`
- `window_years=5|10|all`
- `basis=week_of_year`

Returns seasonal bands.

#### `GET /api/stress-chart`

Query params:

- `metrics`
- `floor_method`
- `draw_method`
- `horizon_weeks`
- `include_seasonal=true`
- `include_projection=true`

Returns all chart-ready data for the main stress chart.

#### `GET /api/waterfall`

Query params:

- `as_of=latest|YYYY-MM-DD`
- `type=reported|implied_crude_balance|product_changes`

Returns waterfall-ready data.

#### `POST /api/scenario`

Accepts scenario request and returns scenario response.

#### `POST /api/scenario/sensitivity`

Accepts scenario request plus sensitivity ranges.

#### `GET /api/comparison/api-eia`

Returns API preview vs EIA official comparison.

#### `GET /api/market-strip`

Returns latest market data.

#### `GET /api/hormuz`

Returns chokepoint data and IEA context.

#### `GET /api/alerts`

Query params:

- `severity=info|warning|critical|all`
- `include_dismissed=false`

Returns current alerts.

#### `GET /api/sources`

Returns source metadata and freshness.

#### `GET /api/export.csv`

Query params:

- `metrics`
- `start`
- `end`
- `include_derived`

Returns CSV.

#### `GET /api/export/state.json`

Returns current dashboard state for sharing/debugging.

### 16.3 API cache

The API may cache responses in memory for 60 seconds by default.

Additionally, the derive process must write chart-ready JSON files to `derived/latest/`. API endpoints should read those files when possible rather than recomputing heavy derivations on every request.

Scenario computations can run on demand because they depend on user sliders.

---

## 17. Frontend functional requirements

The detailed visual design will be specified later in `SCREENS.md`, but the functional requirements are below.

### 17.1 Frontend stack

Use Vite + React + TypeScript. The frontend must be a single-page application.

### 17.2 State management

Use URL query params plus a lightweight store.

State that must be shareable in URL:

- Selected metric group.
- Selected metrics.
- Selected floor method.
- Selected draw method.
- Selected projection horizon.
- Scenario preset/input state, optionally compressed/encoded.
- Selected date range.
- Toggle states for seasonal bands, projections, API preview, market confirmation.

### 17.3 Mandatory UI modules

1. **Data freshness banner**
   - Shows latest EIA report week ending.
   - Shows latest EIA release date/time.
   - Shows countdown/expected next release.
   - Shows stale warnings.

2. **Top KPI card grid**
   - Cards described in Section 1.1.
   - Each card must show current value, wow change, 4-week average change, percentile, weeks to floor, confidence badge, and source freshness.

3. **Main stress chart**
   - Multi-series line chart.
   - Seasonal bands.
   - Stress floor line.
   - Projection lines.
   - Toggle metrics.
   - Hover tooltip with exact value, date, source, freshness.

4. **Metric controls**
   - Inventory vs flows vs market toggles.
   - Unit toggle where appropriate.
   - Floor method selector.
   - Draw method selector.
   - Date range selector.

5. **Scenario panel**
   - Sliders/inputs described in Section 14.
   - Preset selector.
   - Outputs cards.
   - Scenario chart overlay.
   - Warnings/assumptions.

6. **Balance waterfall**
   - Reported inventory changes.
   - Implied crude balance.
   - Product changes.
   - Toggle for commercial crude vs total crude vs total petroleum.

7. **EIA/API comparison panel**
   - Preview and official comparison.
   - Difference values.
   - Badge for superseded preview.

8. **Imports/exports/refining panel**
   - Current weekly values.
   - 4-week averages.
   - Net imports.
   - PADD/country origin from WPSR Table 8 where available.

9. **SPR composition panel**
   - Total SPR from EIA.
   - Site-level sweet/sour from DOE when available.
   - Authorized capacity context.
   - Maximum nominal drawdown context.
   - Freshness warning if DOE site-level data is older than EIA total.

10. **Hormuz panel**
    - Transit calls and trade volume.
    - Baseline comparison.
    - AIS caveat.
    - IEA context facts.

11. **Market confirmation strip**
    - Prices and spreads.
    - Daily/weekly changes.
    - Provider badges.

12. **Alert tray**
    - List active alerts.
    - Filter by severity.
    - Show source/trigger.

13. **Export/share controls**
    - CSV export.
    - Dashboard state JSON.
    - Copy share link.
    - Chart snapshot if implemented.

### 17.4 Frontend data loading

On page load:

1. Fetch `/api/status`.
2. Fetch `/api/metrics`.
3. Fetch `/api/kpis`.
4. Fetch `/api/stress-chart`.
5. Fetch `/api/alerts`.
6. Fetch optional panels lazily:
   - `/api/market-strip`
   - `/api/hormuz`
   - `/api/comparison/api-eia`
   - `/api/waterfall`

The UI must remain usable if optional panels fail. Show panel-level error states.

### 17.5 Frontend formatting rules

Default formatting:

- Inventory values: one decimal place MMbbl.
- Inventory changes: one decimal place MMbbl with sign.
- Flow values: two decimal places mb/d.
- Percent values: one decimal place.
- Prices: two decimal places.
- Weeks to floor:
  - `<1 week` if 0 < value < 1.
  - `N.N weeks` if finite.
  - `Not drawing` if draw rate <= 0.
  - `At/under floor` if buffer <= 0.

### 17.6 Accessibility

- All charts must have text summaries.
- KPI cards must be readable by screen readers.
- Do not rely only on color to indicate draw/build or alert severity.
- Keyboard navigation for controls.
- Tooltips should have accessible equivalents.

---

## 18. Scheduling

### 18.1 Daily schedule

Use systemd timers by default. Cron is acceptable for development but systemd is preferred for production.

Recommended schedule, in America/New_York terms:

```text
Daily 05:00 ET:
  fetch PortWatch/IEA/DOE context
  fetch FRED/market data if available
  run derive

Daily 09:00 ET:
  fetch EIA series for catch-up/revisions
  fetch market data
  run derive

Tuesday 16:25-18:00 ET:
  API WSB watcher if enabled
  poll every 5 minutes or ingest manual files
  run comparison derivations

Wednesday 10:20-13:45 ET:
  EIA WPSR release watcher
  poll every 2 minutes until new release found
  fetch WPSR tables/PDFs
  fetch EIA series
  normalize
  derive
  generate alerts

Thursday 10:20-13:45 ET:
  Same as Wednesday, to catch holiday-delayed releases

Every 6 hours:
  lightweight status refresh and stale-source check
```

### 18.2 Systemd services

Example `oilstress-api.service`:

```ini
[Unit]
Description=Oil Stress Monitor FastAPI service
After=network.target

[Service]
User=oilstress
Group=oilstress
WorkingDirectory=/opt/oil-stress-monitor/backend
EnvironmentFile=/etc/oil-stress/oilstress.env
ExecStart=/opt/oil-stress-monitor/backend/.venv/bin/gunicorn oilstress.api.app:app -k uvicorn.workers.UvicornWorker --bind 127.0.0.1:8710 --workers 2
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Example `oilstress-fetch.service`:

```ini
[Unit]
Description=Oil Stress Monitor scheduled fetch
After=network.target

[Service]
Type=oneshot
User=oilstress
Group=oilstress
WorkingDirectory=/opt/oil-stress-monitor/backend
EnvironmentFile=/etc/oil-stress/oilstress.env
ExecStart=/opt/oil-stress-monitor/backend/.venv/bin/python -m oilstress.cli scheduled-refresh
```

Example timer:

```ini
[Unit]
Description=Run Oil Stress scheduled refresh

[Timer]
OnCalendar=*-*-* 05,09,15,21:00:00
Persistent=true

[Install]
WantedBy=timers.target
```

For release windows, implement a specific watcher service/timer that runs for the window and polls internally.

---

## 19. Nginx

### 19.1 Nginx behavior

Nginx must:

- Serve frontend static assets from `/var/www/oil-stress`.
- Reverse proxy `/api/` to `http://127.0.0.1:8710/`.
- Support SPA fallback to `index.html`.
- Enable gzip.
- Optionally enable TLS.

Example config:

```nginx
server {
    listen 80;
    server_name _;

    root /var/www/oil-stress;
    index index.html;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss image/svg+xml;

    location /api/ {
        proxy_pass http://127.0.0.1:8710/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 30s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 20. Data quality and validation

### 20.1 Required validation checks

After normalization, validate:

- No duplicate latest values for same `(metric_id, period_end, source_id)`.
- Required core metrics exist for latest EIA week:
  - `spr_crude_stocks`
  - `commercial_crude_ex_spr`
  - `total_crude_incl_spr`
  - `gasoline_total_stocks`
  - `distillate_stocks`
  - `total_petroleum_incl_spr`
  - `total_petroleum_ex_spr`
- Values are nonnegative for inventories.
- Percent values are within plausible bounds, generally 0-110 for refinery utilization.
- Flow values are plausible and nonnegative unless metric semantics allow negative.
- EIA current release week is not older than configured freshness threshold.
- `total_crude_incl_spr` approximately equals `commercial_crude_ex_spr + spr_crude_stocks`, allowing rounding tolerance.
- `total_petroleum_incl_spr - total_petroleum_ex_spr` approximately equals `spr_crude_stocks`, allowing rounding tolerance.

### 20.2 Rounding tolerance

Use default tolerance:

```text
inventory_tolerance_mmbbl = 0.2
flow_tolerance_mbd = 0.02
percent_tolerance = 0.1
```

### 20.3 Outlier detection

Flag but do not reject values where:

- Inventory weekly change absolute z-score > 5 vs historical same-week changes.
- Inventory weekly change > 10% for major national series.
- Cushing change > 25% week over week.
- Price change > 20% day over day.

Outlier flag must show in source status and tooltips.

### 20.4 Parser failures

If a parser fails:

- Store raw file.
- Mark parser status failed.
- Keep prior normalized data.
- Generate data-source alert.
- Do not crash API.

---

## 21. CLI commands

Implement CLI module `oilstress.cli` with these commands:

```bash
python -m oilstress.cli fetch --source eia_wpsr
python -m oilstress.cli fetch --source eia_series
python -m oilstress.cli fetch --source all
python -m oilstress.cli normalize --source eia_wpsr
python -m oilstress.cli normalize --all
python -m oilstress.cli derive --all
python -m oilstress.cli alerts --all
python -m oilstress.cli rebuild --all
python -m oilstress.cli status
python -m oilstress.cli validate
python -m oilstress.cli scenario --preset moderate_hormuz_disruption_50pct_8w
python -m oilstress.cli export --metrics commercial_crude_ex_spr,spr_crude_stocks --start 2020-01-01 --end latest --format csv
python -m oilstress.cli scheduled-refresh
python -m oilstress.cli eia-release-watch
```

CLI output should be human-readable and log JSON job manifests.

---

## 22. Logging and observability

### 22.1 Logs

Use structured logs where practical.

Log files:

```text
/var/lib/oil-stress/logs/oilstress-api.log
/var/lib/oil-stress/logs/oilstress-fetch.log
/var/lib/oil-stress/logs/oilstress-derive.log
```

Every job run must log:

- job id.
- start time.
- end time.
- duration.
- source IDs.
- raw files written.
- normalized records written.
- derived files written.
- errors.
- warnings.

### 22.2 Job run manifests

Store job manifests in:

```text
/var/lib/oil-stress/manifests/job_runs/YYYY-MM-DD/{job_id}_{timestamp}.json
```

Schema:

```json
{
  "job_id": "fetch_eia_wpsr",
  "run_id": "uuid",
  "started_at_utc": "...",
  "ended_at_utc": "...",
  "status": "success|partial|failed",
  "duration_seconds": 12.34,
  "inputs": {},
  "outputs": {},
  "errors": [],
  "warnings": []
}
```

### 22.3 Status file

Maintain:

```text
derived/latest/source_status.json
```

API `/api/status` reads this file.

---

## 23. Security

### 23.1 Default deployment

Default deployment is local or private. Internal API binds to `127.0.0.1`.

### 23.2 Public deployment

If public deployment is enabled:

- Use TLS.
- Add basic auth or app-level auth for write endpoints.
- Disable manual floor/scenario save endpoints unless authenticated.
- Rate limit scenario POST endpoint.
- Do not expose raw files directly via Nginx.
- Do not expose `.env`, configs with secrets, logs, or manifests publicly.

### 23.3 Secrets

- Store secrets in `/etc/oil-stress/oilstress.env` with permissions `600`.
- Do not commit secrets.
- Never return API keys in `/api/status`.

---

## 24. Testing requirements

### 24.1 Unit tests

Required unit tests:

- EIA series parser.
- EIA dnav XLS parser.
- WPSR landing-page link discovery.
- WPSR Table 1 parser.
- WPSR Table 7 parser.
- WPSR Table 8 parser.
- Unit conversions.
- Week-over-week change.
- Rolling draw rates.
- Historical percentile.
- Seasonal bands.
- Weeks-to-floor.
- Waterfall residual calculation.
- Scenario model.
- Alert rules.
- API response schemas.

### 24.2 Integration tests

Use fixture raw files in `backend/oilstress/tests/fixtures/`.

Required integration tests:

- Full pipeline from raw EIA fixture to normalized Parquet to derived KPI JSON.
- Full API `GET /api/kpis` from fixture data.
- Scenario POST from fixture data.
- Stale source status when source date is old.
- Manual API WSB CSV ingestion and API/EIA comparison.

### 24.3 Frontend tests

At minimum:

- TypeScript compile must pass.
- API client response parsing must validate with zod or TypeScript types.
- Critical components render with mock data.

### 24.4 Acceptance test script

Create:

```bash
scripts/run_acceptance.sh
```

It must:

1. Create temp data root.
2. Load fixture raw data.
3. Run normalize.
4. Run derive.
5. Start FastAPI test server or use TestClient.
6. Confirm `/api/health`, `/api/status`, `/api/kpis`, `/api/stress-chart`, `/api/scenario` work.
7. Build frontend.

---

## 25. Backup and restore

### 25.1 Backup

Create `scripts/backup_data.sh`:

- Tar/gzip data root excluding `tmp/` and `locks/`.
- Include config files but not secrets unless explicitly requested.
- Write to configurable backup directory.

Command:

```bash
scripts/backup_data.sh /var/lib/oil-stress /backup/oil-stress
```

### 25.2 Restore

Create `scripts/restore_data.sh`:

- Stop services.
- Restore data root.
- Run validate.
- Restart services.

---

## 26. Deployment flow

### 26.1 Local development

```bash
git clone <repo>
cd oil-stress-monitor
cp .env.example .env
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -e .[dev]
python -m oilstress.cli fetch --source eia_series
python -m oilstress.cli derive --all
uvicorn oilstress.api.app:app --reload --host 127.0.0.1 --port 8710

cd ../frontend
npm install
npm run dev
```

### 26.2 Production deployment

```bash
sudo useradd --system --home /opt/oil-stress-monitor --shell /usr/sbin/nologin oilstress
sudo mkdir -p /opt/oil-stress-monitor /var/lib/oil-stress /etc/oil-stress /var/www/oil-stress
sudo chown -R oilstress:oilstress /var/lib/oil-stress

# Copy repo to /opt/oil-stress-monitor
# Create backend venv and install
# Build frontend into /var/www/oil-stress
# Install systemd units
# Install nginx config
# Start timers and API
```

Required services:

```bash
sudo systemctl enable --now oilstress-api.service
sudo systemctl enable --now oilstress-fetch.timer
sudo systemctl enable --now oilstress-derive.timer
sudo systemctl enable --now oilstress-eia-release-watch.timer
sudo systemctl reload nginx
```

---

## 27. User-facing copy and caveats

The app must include short caveats in tooltips or info drawers:

### 27.1 EIA caveat

```text
EIA weekly data are official U.S. government estimates. They are released weekly and may be revised or benchmarked. Inventory data are not daily.
```

### 27.2 API WSB caveat

```text
API WSB data are preliminary/preview estimates released before EIA. The app treats EIA as the source of record once official data are released.
```

### 27.3 Tank-bottom caveat

```text
Stress floors are analytical proxies, not official physical tank bottoms. Historical and percentile floors indicate unusual tightness but do not prove physical unavailability.
```

### 27.4 Hormuz/AIS caveat

```text
Chokepoint shipping metrics are AIS-based estimates and can be affected by GPS jamming, AIS spoofing, and vessels going dark.
```

### 27.5 Scenario caveat

```text
Scenario outputs are model calculations based on selected assumptions. They are not forecasts and should be interpreted as sensitivity analysis.
```

### 27.6 Balance residual caveat

```text
The implied crude-balance residual reflects timing, survey, rounding, and unaccounted-for barrels. It should not be interpreted as evidence of manipulation.
```

---

## 28. Performance requirements

### 28.1 Backend

- `/api/health`: <50 ms typical.
- `/api/kpis`: <250 ms typical from cache.
- `/api/stress-chart`: <500 ms typical from cache.
- `/api/scenario`: <1 second for default horizon and sensitivities disabled.
- `/api/scenario/sensitivity`: <5 seconds for reasonable grids.

### 28.2 Frontend

- Initial load under 3 seconds on a normal broadband connection after assets cached.
- Main chart interactions under 100 ms for typical date ranges.
- Chart should handle at least 10 metrics and 2,000 points per metric.

### 28.3 Data pipeline

- EIA series fetch and normalize should complete in under 5 minutes under normal conditions.
- EIA WPSR release fetch should complete in under 2 minutes after release is available.
- Derive all should complete in under 2 minutes.

---

## 29. Failure modes

### 29.1 EIA down or delayed

- Keep prior official data.
- Show stale/release delayed banner.
- Do not mark preview data as official.
- Continue updating market/shipping data.

### 29.2 Optional market provider unavailable

- Fall back to FRED spot data if available.
- If no market data available, hide/disable market strip and show source warning.

### 29.3 PortWatch unavailable

- Hide/disable Hormuz live panel or show stale state.
- Keep IEA contextual facts if available.
- Scenario engine still works with user-defined assumptions.

### 29.4 API WSB unavailable

- Omit preview panel or show “preview source not configured.”
- EIA official functionality unaffected.

### 29.5 Parser broken after source change

- Store raw file.
- Mark parser failed.
- Keep prior data.
- Generate data-source alert.
- Job status partial/failed.

---

## 30. Implementation order for Codex

Although this is a 1.0 spec, implement in this order to reduce risk:

1. Repository scaffold and config loading.
2. Filesystem paths, atomic writes, manifests.
3. EIA series fetcher with dnav XLS fallback.
4. Normalized Parquet store.
5. Derived metrics: wow, rolling, percentiles, seasonal bands, weeks-to-floor.
6. FastAPI health/status/metrics/kpis/timeseries endpoints.
7. Basic React dashboard shell and KPI cards.
8. Stress chart.
9. Scenario engine and scenario API.
10. Scenario frontend panel.
11. WPSR fetcher and table parsers.
12. Waterfall calculations and frontend panel.
13. FRED market fetcher and market strip.
14. DOE SPR contextual fetcher and SPR composition panel.
15. API WSB manual ingestion and comparison panel.
16. PortWatch/IEA fetchers and Hormuz panel.
17. Alert engine and alert tray.
18. Export/share functionality.
19. Systemd/Nginx deployment scripts.
20. Full test suite and acceptance script.

Do not ship a frontend that calls raw files directly. Do not ship without source/freshness badges.

---

## 31. Acceptance criteria

The project is complete when all criteria below are satisfied.

### 31.1 Data layer acceptance

- Can fetch and store EIA official series for all core metrics.
- Can fetch and archive WPSR current release assets.
- Can parse at least WPSR Tables 1, 7, 8, and 9.
- Can ingest manual API WSB preview CSV.
- Can fetch FRED WTI and Brent spot series.
- Can fetch/store DOE SPR contextual pages.
- Can attempt PortWatch discovery and gracefully handle unavailable data.
- Writes raw files, normalized Parquet, derived JSON, and job manifests.
- Can rebuild derived outputs from stored data.

### 31.2 Derived metrics acceptance

- KPI JSON includes current value, wow change, rolling change, draw streak, historical percentile, seasonal percentile, selected floor, and weeks-to-floor for core inventory metrics.
- Stress chart JSON includes current series, seasonal bands, floor lines, and projection lines.
- Waterfall JSON includes reported inventory change and implied crude-balance residual.
- Alerts JSON triggers for at least low percentile, weeks-to-floor, abnormal draw, stale data, and SPR large draw.

### 31.3 API acceptance

- `/api/health` works.
- `/api/status` works.
- `/api/metrics` works.
- `/api/kpis` works.
- `/api/timeseries` works.
- `/api/stress-chart` works.
- `/api/waterfall` works.
- `/api/scenario` works.
- `/api/alerts` works.
- `/api/sources` works.
- `/api/export.csv` works.

### 31.4 Frontend acceptance

- Vite build succeeds.
- Dashboard loads from API.
- KPI cards display all core metrics.
- Main stress chart supports metric toggles, floor method, draw method, and projection horizon.
- Scenario panel updates outputs after slider changes.
- Waterfall panel displays latest weekly balance.
- EIA/API comparison panel works when preview data exists and gracefully hides when not configured.
- Market strip shows FRED spot prices or provider fallback warning.
- Hormuz panel shows data or stale/unavailable state with AIS caveat.
- Alerts show severity and source.
- CSV export works.
- Shareable URL state works.

### 31.5 Operational acceptance

- Systemd service and timers install cleanly.
- Nginx serves frontend and proxies API.
- Logs are written.
- Data root survives service restarts.
- No secrets are exposed to frontend.
- App continues to function with optional source outages.

---

## 32. Key source URLs to embed in config/docs

### EIA

```text
https://www.eia.gov/petroleum/supply/weekly/
https://www.eia.gov/petroleum/supply/weekly/schedule.php
https://www.eia.gov/petroleum/data.php
https://www.eia.gov/opendata/
https://www.eia.gov/opendata/documentation.php
https://ir.eia.gov/wpsr/table1.csv
https://ir.eia.gov/wpsr/psw01.xls
https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WCSSTUS1
https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WCESTUS1
https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=WCRSTUS1
https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?f=W&n=PET&s=W_EPC0_SAX_YCUOK_MBBL
```

### DOE SPR

```text
https://www.energy.gov/hgeo/opr/spr-quick-facts
https://www.energy.gov/ceser/spr-inventory
https://www.energy.gov/hgeo/opr/spr-storage-sites
```

### API WSB

```text
https://www.api.org/energy-insights/statistics/wsb
```

### FRED / market

```text
https://fred.stlouisfed.org/series/DCOILWTICO
https://fred.stlouisfed.org/series/DCOILBRENTEU
https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.settlements.html
https://dataservices.cmegroup.com/pages/CME-Data-Via-API
```

### Hormuz / chokepoints

```text
https://portwatch.imf.org/
https://portwatch.imf.org/pages/chokepoint6
https://portwatch.imf.org/pages/data-and-methodology
https://portwatch-imf-dataviz.hub.arcgis.com/search?collection=dataset
https://www.iea.org/about/oil-security-and-emergency-response/strait-of-hormuz
https://www.iea.org/data-and-statistics/data-tools/middle-east-maritime-chokepoints-shipping-monitor
```

---

## 33. Notes for future SCREENS.md

This spec intentionally avoids final visual layout decisions. `SCREENS.md` should later define:

- Exact page layout.
- Visual hierarchy.
- Card sizes.
- Colors.
- Chart styles.
- Mobile layout.
- Interaction details.
- Copy placement.
- Modal/drawer design.

Functional behavior in this file is binding. Visual design in `SCREENS.md` should not remove required functionality unless SPECS.md is updated.

---

## 34. Final implementation reminders

- Build the data model around sources, metrics, and confidence levels.
- Keep raw files forever by default.
- Make all derived values reproducible.
- Treat EIA as official.
- Treat API as preview.
- Treat shipping/AIS as estimate.
- Treat scenario outputs as assumptions, not forecasts.
- Never label a user-defined floor as an official tank bottom.
- Always show freshness.
- Always show source.
- Fail gracefully when optional sources are unavailable.
- Keep the UI one-page, but do not make the backend simplistic.
