# Change Log

## 0.3

Release 0.3 adds capacity-adjusted reserve context.

### New

- Added EIA Working and Net Available Shell Storage Capacity ingestion for the latest available crude oil storage capacity workbook.
- Added normalized storage capacity baseline records for:
  - United States
  - PADD 1 East Coast
  - PADD 2 Midwest
  - PADD 3 Gulf Coast
  - PADD 4 Rocky Mountain
  - PADD 5 West Coast
  - Cushing, OK
- Added derived crude working capacity utilization artifact.
- Added capacity-adjusted Simple mode context.
- Added Advanced storage capacity utilization panel.
- Added `/api/capacity-utilization`.
- Updated About/Sources copy to include the storage capacity baseline.

### Operational Notes

- No new API key is required.
- The storage capacity baseline is fetched from EIA as an XLSX workbook, not from the EIA Open Data API.
- EIA discontinued the storage capacity report after the March 2024 release. v0.3 treats it as a static baseline, not a live weekly source.
- Scheduled refresh adds one EIA workbook request per run in addition to the existing EIA/FRED series requests.

## 0.2

Release 0.2 expands the reserve-stress model beyond national totals.

### New

- Added EIA Open Data weekly commercial crude stocks excluding SPR by PADD:
  - PADD 1 East Coast
  - PADD 2 Midwest
  - PADD 3 Gulf Coast
  - PADD 4 Rocky Mountain
  - PADD 5 West Coast
- Added regional crude context to Simple mode.
- Added a Regional Inventories panel to Advanced mode.
- Updated About/Sources copy to reflect regional EIA stock series.
- Kept the implementation on the existing `EIA_API_KEY`; no new API key is required.

### Operational Notes

- EIA scheduled refresh now fetches 20 EIA series per run instead of 15.
- At the default 4 scheduled runs per day, that is roughly 80 EIA series requests per day plus optional FRED requests.
- Storage capacity/utilization data is not included in 0.2 because EIA discontinued the latest working storage capacity reports as live weekly tables. It remains a candidate for a later static/baseline ingestion path.

## 0.1

Initial production release.

### Included

- EIA Open Data ingestion for national weekly petroleum inventory, flow, refinery, and SPR series.
- Optional FRED ingestion for WTI and Brent spot price series.
- Raw response archive, raw manifest, normalized JSON store, and derived dashboard artifacts.
- FastAPI local-file API.
- Vite/React dashboard with Simple and Advanced views.
- Scenario Lab, stress chart, KPI cards, market strip, alert center, data status, methodology drawer, and About page.
- Systemd-compatible API service and scheduled refresh workflow.
