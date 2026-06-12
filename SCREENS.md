# SCREENS.md — U.S. Oil Buffer Stress Monitor / Tank Bottom Monitor

**Version:** 1.0  
**Companion document:** `SPECS.md`  
**Target frontend:** Vite + React + TypeScript SPA, served by Nginx, backed by an internal FastAPI service  
**Primary UI model:** One-page analyst dashboard with deep-linked sections, drawers, modals, and optional internal utility routes  
**Design intent:** A production-grade oil inventory stress console that combines official EIA/DOE data, preview/API estimates, market confirmation, Hormuz/chokepoint context, and scenario modeling in one place.

---

## 0. Relationship to `SPECS.md`

`SPECS.md` is the binding functional and data architecture document. This file specifies the user interface, screen structure, visual hierarchy, interactions, states, and component behavior required to implement the frontend.

Where this file and `SPECS.md` overlap:

- `SPECS.md` controls data definitions, source hierarchy, schemas, API endpoints, validation, storage, and calculations.
- `SCREENS.md` controls layout, navigation, user interactions, chart behavior, visible copy, screen states, responsive behavior, and component-level acceptance criteria.

The frontend must not remove, hide, or weaken any functional requirement from `SPECS.md`. If a screen design seems to conflict with `SPECS.md`, Codex must preserve the `SPECS.md` functionality and adjust the screen accordingly.

---

## 1. Product UI summary

The app should feel like a focused energy-market command center, not a generic dashboard. A user should be able to open the page and answer these questions within seconds:

1. Is the U.S. oil buffer tightening or loosening?
2. Which inventory pool is closest to a stress floor?
3. Was the latest draw caused by imports, exports, refining, SPR movements, product demand, or an adjustment item?
4. Are market prices and spreads confirming the physical stress?
5. How does a Hormuz disruption scenario change weeks-to-floor?
6. Which data is official, preview, market-derived, shipping-estimated, or scenario/model-generated?
7. Is any source stale, delayed, unavailable, superseded, or confidence-limited?

The core experience is a **single-page dashboard** with sticky navigation and scrollable sections. Some complex interactions open drawers or modals. A few utility screens may have their own SPA routes for usability, but they are still part of the same Vite React app.

---

## 2. Information architecture

### 2.1 Primary app routes and sections

The app must implement the following SPA routes and/or hash-linked sections. The root page is the main product. Utility pages may be rendered as separate routes for clarity.

| Route / anchor | Screen name | Type | Purpose |
|---|---|---:|---|
| `/` | Main Dashboard | Primary page | Full one-page overview with KPIs, stress chart, scenario summary, balance panel, market strip, Hormuz panel, alerts. |
| `/#stress` | Race to Tank Bottom | Dashboard section | Main interactive inventory stress chart and floor/projection controls. |
| `/#scenario` | Scenario Lab | Dashboard section | Hormuz/import/refining/SPR scenario sliders and outputs. |
| `/#balance` | Weekly Balance Waterfall | Dashboard section | Explain latest inventory change and implied crude balance. |
| `/#flows` | Imports, Exports & Refining | Dashboard section | Track crude imports, exports, refinery inputs, utilization, product supplied, and net imports. |
| `/#spr` | SPR Composition & Drawdown | Dashboard section | SPR inventory, capacity, sweet/sour/site context, drawdown/refill streaks. |
| `/#api-eia` | API vs EIA Comparison | Dashboard section | Compare preview data to official EIA data and show accuracy history. |
| `/#hormuz` | Hormuz & Chokepoint Monitor | Dashboard section | Chokepoint traffic, trade-volume context, baseline deviation, AIS caveats. |
| `/#market` | Market Confirmation | Dashboard section | Prices, spreads, crack proxies, and physical/market confirmation signals. |
| `/#alerts` | Alert Center | Dashboard section and drawer | Active alerts, severity filters, trigger details, and alert history. |
| `/data` | Data Explorer | Utility route | Browse metric time series, source metadata, raw/normalized/derived values, and export CSV/JSON. |
| `/sources` | Source & Job Status | Utility route | Operational source freshness, fetcher jobs, failures, manifests, and data refresh history. |
| `/assumptions` | Assumptions & Floors | Utility route | View and customize stress floors, scenario defaults, alert thresholds, units, and display preferences. |
| `/methodology` | Methodology & Caveats | Utility route | Explain source confidence badges, stress floor logic, formulas, caveats, and glossary. |
| `/fullscreen/stress` | Fullscreen Stress Chart | Optional route | Presentation-friendly version of the main stress chart. |
| `/fullscreen/scenario` | Fullscreen Scenario View | Optional route | Presentation-friendly scenario outputs and stress projection chart. |

### 2.2 Navigation model

The root dashboard uses a sticky top header plus a secondary section nav.

Desktop navigation:

- Top header is always visible.
- Section nav appears below the data freshness banner or as a left compact rail on wide screens.
- Clicking a nav item scrolls to the section and updates the URL hash.
- The active section is highlighted based on scroll position.
- Utility routes are accessible from the top-right `More` menu or a compact settings icon group.

Tablet navigation:

- Top header remains sticky.
- Section nav becomes a horizontally scrollable chip row.
- Large panels stack into two-column or one-column layouts depending on width.

Mobile navigation:

- Header compresses into product title, source status pill, alert icon, and menu button.
- Section nav becomes a drawer menu.
- KPI cards become horizontally swipeable groups or stacked cards.
- The main chart supports touch pan/zoom and a bottom sheet for controls.

---

## 3. Global layout and design system

### 3.1 Visual personality

The app should look like a modern market-analytics workstation:

- Dense but not cluttered.
- Dark default theme with high contrast.
- Professional, serious, and data-first.
- Clear distinction between official data, preview data, market data, shipping estimates, scenario outputs, assumptions, and derived calculations.
- No decorative imagery unless it clarifies a system state or source caveat.

The app must not look like a consumer marketing page. It should look like something an oil analyst, trader, policymaker, or macro researcher would use.

### 3.2 Theme tokens

Implement design tokens as CSS variables. Use semantic names so colors can be adjusted later without rewriting components.

Default dark theme:

```css
:root {
  --bg-canvas: #070b10;
  --bg-elevated: #0d131b;
  --bg-panel: #111925;
  --bg-panel-soft: #172130;
  --bg-hover: #1d2a3d;
  --border-subtle: #263244;
  --border-strong: #3a4a60;

  --text-primary: #f5f7fb;
  --text-secondary: #aeb8c7;
  --text-muted: #778397;
  --text-inverse: #071018;

  --accent-primary: #58a6ff;
  --accent-secondary: #8bcbff;
  --accent-focus: #b6ddff;

  --status-official: #3ddc97;
  --status-preview: #ffcc66;
  --status-market: #66d9ef;
  --status-shipping: #c792ea;
  --status-scenario: #ff9f7a;
  --status-derived: #9aa7b7;
  --status-config: #d7ba7d;

  --severity-info: #66d9ef;
  --severity-watch: #ffcc66;
  --severity-warning: #ff9f43;
  --severity-critical: #ff5c5c;

  --draw-negative: #ff6b6b;
  --build-positive: #4dd27a;
  --neutral: #9aa7b7;

  --shadow-panel: 0 8px 28px rgba(0,0,0,0.35);
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-xl: 22px;
}
```

Light theme may be implemented, but dark theme is required. If light theme is implemented, it must preserve all semantic color distinctions and accessibility contrast.

### 3.3 Typography

Use a clean sans-serif UI font. Recommended stack:

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

Use a tabular-number font feature for numeric values:

```css
font-variant-numeric: tabular-nums lining-nums;
```

Text scale:

| Token | Size | Use |
|---|---:|---|
| `text-xs` | 11px | badges, captions, freshness labels |
| `text-sm` | 12–13px | secondary labels, table text |
| `text-base` | 14px | body text, control labels |
| `text-md` | 16px | section descriptions, card subtitles |
| `text-lg` | 18px | panel titles |
| `text-xl` | 22px | section titles |
| `text-2xl` | 28px | primary KPI values |
| `text-3xl` | 36px | hero stress number, fullscreen mode |

### 3.4 Grid and spacing

Desktop:

- Canvas max width: `1760px`.
- Page horizontal padding: `24px`.
- Grid: 12 columns, `16px` gutters.
- Section vertical gap: `28px`.
- Panel padding: `16px` to `20px`.
- Card radius: `12px`.
- Header height: `64px`.
- Freshness banner height: `40px` minimum, expands if warnings wrap.

Wide desktop, `>=1440px`:

- Use a 12-column grid.
- Main stress chart spans 8 columns.
- Scenario or alert summary spans 4 columns.
- Secondary panels use 6+6 or 4+4+4 columns.

Standard desktop, `1200px–1439px`:

- Use 12 columns.
- Main stress chart spans 12 columns.
- Scenario and supporting panels use 6+6.

Tablet, `768px–1199px`:

- Use 8-column grid.
- KPI cards use 2 columns per row.
- Large charts span all 8 columns.

Mobile, `<768px`:

- One-column layout.
- KPI groups are collapsible.
- Charts have simplified legends and bottom-sheet controls.
- Tables convert to card rows.

### 3.5 Badges

Every metric value must display at least one confidence/source badge. Badges must be compact but readable.

Required badges:

| Badge text | Meaning | Color token |
|---|---|---|
| `OFFICIAL` | EIA/DOE source-of-record value | `--status-official` |
| `PREVIEW` | API WSB or pre-official estimate | `--status-preview` |
| `MARKET` | CME/ICE/FRED/provider market data | `--status-market` |
| `SHIPPING` | PortWatch/AIS/chokepoint estimate | `--status-shipping` |
| `SCENARIO` | User/model-generated value | `--status-scenario` |
| `DERIVED` | Calculated from one or more inputs | `--status-derived` |
| `CONFIG` | Assumption from local configuration | `--status-config` |

Badge rules:

- Badges must include visible text, not only color.
- Hovering or focusing a badge opens a tooltip explaining the source confidence category.
- A value that is both official and derived should show two badges, for example `DERIVED` + `OFFICIAL INPUTS`.
- Stale data gets an additional `STALE` badge.
- Superseded preview data gets `SUPERSEDED`.

### 3.6 Numbers and units

All values must include units in the UI or immediately adjacent label.

Default formatting:

- Inventory values: `MMbbl`, one decimal place.
- Inventory changes: signed `+/- MMbbl`, one decimal place.
- Flow values: `mb/d`, two decimal places.
- Percentages: one decimal place.
- Prices: dollars with two decimals.
- Weeks-to-floor: `N.N weeks`, `<1 week`, `Not drawing`, or `At/under floor`.
- Dates: display as `MMM D, YYYY` in user-facing labels; full timestamp in tooltips.
- Week ending dates: always label as `Week ending MMM D, YYYY`.

### 3.7 Chart style rules

Charts must be dense, interactive, and readable.

General chart requirements:

- Use crosshair tooltips.
- Use tabular numeric labels.
- Use a legend with clickable series toggles.
- Include accessible text summary below or next to every chart.
- Do not rely only on color; use line style, marker shape, labels, or pattern differences.
- Show source badges in tooltip rows.
- Show data freshness in tooltip footer.
- Allow keyboard access to major chart actions through adjacent controls.

Recommended chart library:

- Apache ECharts is preferred for time-series, waterfalls, heatmaps, and exportable snapshots.
- Plotly is acceptable if it better supports screenshot/export behavior.
- Recharts may be used only if it can satisfy performance and interaction requirements.

### 3.8 Loading, stale, and error states

All panels must support:

- Loading skeleton.
- Empty state.
- Stale data state.
- Partial data state.
- Optional-source unavailable state.
- Fatal panel error state.

The app must remain usable if optional sources fail. For example, if market data fails, official EIA inventory panels must still render.

Default stale copy:

> Data may be stale. Latest available source timestamp is older than the configured freshness threshold.

Default optional-source unavailable copy:

> This optional source is not configured or did not return usable data. Core EIA-based inventory views are still available.

Default panel error copy:

> This panel could not be rendered from the available data. Open Source Status for details.

---

## 4. App shell

### 4.1 Purpose

The app shell provides persistent context, navigation, freshness awareness, alert access, and share/export controls.

### 4.2 Header layout

Desktop header, left to right:

1. Product mark and title:
   - `U.S. Oil Buffer Stress Monitor`
   - Optional subtitle: `Tank Bottom Monitor`
2. Current dashboard status pill:
   - `Official week: May 22, 2026` style label.
   - If EIA is delayed/stale, label changes to `EIA delayed` or `EIA stale`.
3. Compact source status pills:
   - `EIA OK`
   - `API preview pending/available/superseded`
   - `Market OK/stale`
   - `Hormuz estimate OK/stale`
4. Section nav chips:
   - `Overview`
   - `Stress`
   - `Scenario`
   - `Balance`
   - `Flows`
   - `SPR`
   - `Hormuz`
   - `Market`
   - `Alerts`
5. Right utility actions:
   - Search/command palette button.
   - Alert bell with active critical/warning count.
   - Share button.
   - Export button.
   - More/settings menu.

Mobile header:

1. Short product title: `Oil Stress`
2. Main status pill: `EIA OK` / `STALE`
3. Alert icon.
4. Menu button.

### 4.3 Data freshness banner

Immediately below the header, render a freshness banner.

Normal state:

```text
Official EIA week ending: May 22, 2026 · Released: May 28, 2026 10:30 ET · Next expected release: Jun 3, 2026 10:30 ET · Daily refresh: today 06:05 ET
```

Warning state examples:

```text
EIA official data is 8 days old. Holiday release schedule or source delay may apply.
```

```text
Market provider is stale. Inventory views are official, but market confirmation may be outdated.
```

Banner requirements:

- Green/neutral background when all core sources are current.
- Warning styling when any source crosses freshness threshold.
- Critical styling if EIA data cannot be loaded at all.
- Include a `Details` link to `/sources`.
- Include the latest official week ending date even when other sources are fresher.
- Include a clear distinction between daily app refresh and weekly official inventory update.

### 4.4 Command palette

Keyboard shortcut: `Cmd+K` on macOS, `Ctrl+K` elsewhere.

Command palette actions:

- Jump to section.
- Search metric by name, alias, or source key.
- Open Data Explorer for selected metric.
- Apply scenario preset.
- Copy current share link.
- Export CSV for selected metrics.
- Open Source Status.
- Toggle dark/light theme if implemented.

The command palette must not be required for core workflows; it is an accelerator.

---

## 5. Main Dashboard screen

### 5.1 Route

`/`

### 5.2 Purpose

The main dashboard is the default experience. It gives an at-a-glance view of oil buffer stress and places all major modules on one page.

### 5.3 Data dependencies

On initial load, fetch in this order:

1. `GET /api/status`
2. `GET /api/metrics`
3. `GET /api/kpis`
4. `GET /api/stress-chart`
5. `GET /api/alerts`

Lazy-load after first paint:

1. `GET /api/market-strip`
2. `GET /api/hormuz`
3. `GET /api/comparison/api-eia`
4. `GET /api/waterfall`

### 5.4 Desktop layout

Top-to-bottom order:

1. App shell header.
2. Data freshness banner.
3. Executive status row.
4. Critical KPI grid.
5. Main stress chart + scenario quick panel.
6. Active alerts strip.
7. Balance waterfall + flows/refining panel.
8. SPR composition + API/EIA comparison.
9. Hormuz/chokepoint + market confirmation.
10. Methodology/caveat footer.

Desktop grid layout:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Header                                                                       │
├──────────────────────────────────────────────────────────────────────────────┤
│ Freshness banner                                                             │
├──────────────────────────────────────────────────────────────────────────────┤
│ Executive status cards: National cushion | Closest floor | Latest draw | etc │
├──────────────────────────────────────────────────────────────────────────────┤
│ Critical KPI grid                                                            │
├──────────────────────────────────────────────┬───────────────────────────────┤
│ Race to Tank Bottom chart                     │ Scenario quick panel          │
├──────────────────────────────────────────────┴───────────────────────────────┤
│ Active alerts strip                                                           │
├──────────────────────────────┬───────────────────────────────────────────────┤
│ Balance waterfall            │ Imports / exports / refining                  │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ SPR composition              │ API vs EIA comparison                         │
├──────────────────────────────┼───────────────────────────────────────────────┤
│ Hormuz monitor               │ Market confirmation                           │
└──────────────────────────────┴───────────────────────────────────────────────┘
```

### 5.5 Executive status row

The executive row contains 4–6 compact summary cards.

Required cards:

1. **National crude cushion**
   - Value: total crude including SPR.
   - Subvalue: week-over-week change.
   - Badge: `OFFICIAL` plus `DERIVED` if calculated from official inputs.
2. **Closest stress floor**
   - Metric currently closest to selected floor.
   - Value: weeks-to-floor.
   - Subvalue: selected draw method.
3. **Latest largest draw**
   - Metric with the largest latest week-over-week draw among tracked inventories.
   - Subvalue: draw in MMbbl and percentile.
4. **Cushing stress**
   - Current Cushing inventory and percentile.
   - Subvalue: weeks-to-floor.
5. **Market confirmation**
   - Summary score such as `Confirming`, `Mixed`, `Not confirming`, or `Unavailable`.
   - Subvalue: top spread or price signal.
6. **Hormuz signal**
   - Current transit/baseline status if data exists.
   - Subvalue: `Shipping estimate` caveat.

Interactions:

- Clicking a summary card scrolls to the relevant section.
- Hovering a value opens a tooltip with source, freshness, formula, and latest date.
- Cards with active warnings show a warning icon and severity label.

### 5.6 Dashboard behavior

Default selected state:

- Selected metric group: `Core Inventories`.
- Selected primary metric: `Commercial crude excluding SPR`.
- Selected companion metrics: `SPR`, `Total crude including SPR`, `Cushing`.
- Floor method: `Historical 5th percentile`.
- Draw method: `4-week average draw`.
- Date range: `10 years`.
- Projection horizon: `26 weeks`.
- Scenario overlay: off unless a scenario is active.

URL state must reflect these defaults and any user changes. Refreshing the page must preserve the dashboard state via query params.

### 5.7 Main Dashboard acceptance criteria

- A user can identify the latest official EIA week ending date without scrolling.
- A user can see at least six core inventory KPI cards without scrolling on desktop.
- A user can determine which metric is closest to its floor without opening any modal.
- A user can click any KPI and have the main chart update to that metric.
- Optional panel failures do not break the core dashboard.
- All values have units, date context, and confidence/source badges.

---

## 6. KPI Card Grid

### 6.1 Purpose

KPI cards provide the fastest read on current inventory levels, changes, stress floors, and flow conditions.

### 6.2 Required KPI cards

Render these cards in this order unless the user customizes layout:

Critical inventory cards:

1. Strategic Petroleum Reserve crude stocks.
2. Commercial crude stocks excluding SPR.
3. Total crude stocks including SPR.
4. Cushing, Oklahoma crude stocks.
5. Total motor gasoline stocks.
6. Distillate fuel oil stocks.

Expanded inventory cards:

7. Total crude and petroleum product stocks including SPR.
8. Total crude and petroleum product stocks excluding SPR.
9. Jet fuel stocks.

Flow cards:

10. U.S. crude imports.
11. U.S. crude exports.
12. Net crude imports.
13. U.S. crude production.
14. Refinery crude inputs.
15. Refinery utilization.
16. Total product supplied.

Market card:

17. Brent/WTI spread or WTI/Brent spot pair.

### 6.3 Card anatomy

Each card must contain:

1. Title.
2. Metric short code if useful.
3. Confidence/source badge.
4. Current value and unit.
5. Week-over-week change.
6. Four-week average change.
7. Historical percentile.
8. Weeks-to-floor, if applicable.
9. Mini sparkline.
10. Freshness label.
11. Severity/status icon if alert-triggered.

Card layout:

```text
┌──────────────────────────────────────┐
│ Commercial crude ex-SPR      OFFICIAL│
│ 441.7 MMbbl                         │
│ WoW -3.3 · 4w avg -1.1 MMbbl        │
│ 18th pct · Floor in 12.4 wks        │
│ [sparkline]                         │
│ Week ending May 22, 2026            │
└──────────────────────────────────────┘
```

### 6.4 Card severity logic

Cards should visually reflect severity but never only through color.

- `Neutral`: no alert, normal percentile.
- `Watch`: below 25th percentile or abnormal draw but not severe.
- `Warning`: below 10th percentile, draw > configured threshold, or weeks-to-floor below warning threshold.
- `Critical`: below configured critical floor, below 5th percentile with active draw, or at/under floor.

Severity must show:

- Text label.
- Icon.
- Border or background variation.
- Tooltip explaining trigger.

### 6.5 Card interactions

Clicking a card:

- Selects the metric in global state.
- Scrolls to or focuses the main stress chart if not already visible.
- Opens the metric detail drawer only if user uses `Details` button or double-clicks.

Hovering/focusing:

- Shows tooltip with last five weekly values and source details.

Card action menu:

- `View detail`
- `Open in Data Explorer`
- `Export metric CSV`
- `Set custom floor`
- `Pin to top`
- `Hide card` if customization is implemented.

### 6.6 KPI grid responsive behavior

Desktop:

- Critical inventory cards display as 6 cards across on wide screens or 3+3 on standard desktop.
- Flow cards display as smaller cards below.

Tablet:

- 2 cards per row.
- Critical cards first; flow cards collapsed behind `Show flow metrics` toggle if space is constrained.

Mobile:

- Use grouped accordions:
  - `Critical inventories`
  - `Products`
  - `Flows/refining`
  - `Market`
- Each group can be expanded/collapsed.
- Cards are full width.

---

## 7. Race to Tank Bottom screen / section

### 7.1 Route / anchor

`/#stress`

Optional fullscreen route: `/fullscreen/stress`

### 7.2 Purpose

This is the central analytical screen. It visualizes the approach to selected stress floors across inventory pools and projection methods.

### 7.3 Data dependencies

- `GET /api/stress-chart`
- `GET /api/seasonal`
- `GET /api/kpis`
- `GET /api/metrics`
- `POST /api/scenario` when scenario overlay is active

### 7.4 Desktop layout

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Section header: Race to Tank Bottom                                 │
│ Description + current selected floor/draw method summary             │
├─────────────────────────────────────────────────────────────────────┤
│ Controls row: metric group | metrics | floor | draw method | range   │
├──────────────────────────────────────────────────────────┬──────────┤
│ Main stress chart                                         │ Side rail │
│                                                          │ - Floor   │
│                                                          │ - Weeks   │
│                                                          │ - Alerts  │
├──────────────────────────────────────────────────────────┴──────────┤
│ Projection table / latest values / chart text summary                │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.5 Section header

Title:

`Race to Tank Bottom`

Subtitle:

`Compare official inventory levels against historical, seasonal, configured, or custom stress floors. Projection lines are calculated from selected draw rates and are not forecasts.`

Header summary pills:

- Selected floor: `Historical 5th percentile`.
- Selected draw method: `4-week avg draw`.
- Projection horizon: `26 weeks`.
- Active scenario: `None` or scenario name.

### 7.6 Control row

Controls must be visible above the chart on desktop and tablet. On mobile, controls move into a bottom sheet.

Required controls:

1. Metric group selector:
   - `Core inventories`
   - `Products`
   - `Total petroleum`
   - `SPR`
   - `Cushing`
   - `Custom`
2. Metric multi-select:
   - SPR crude.
   - Commercial crude ex-SPR.
   - Total crude incl. SPR.
   - Cushing crude.
   - Gasoline.
   - Distillate.
   - Jet fuel.
   - Total crude and petroleum products incl. SPR.
   - Total crude and petroleum products ex-SPR.
3. Floor method selector:
   - Historical low.
   - Historical 5th percentile.
   - Seasonal 5-year low.
   - Seasonal 5-year average.
   - Seasonal 10-year low.
   - User-defined floor.
   - Config-defined operational floor.
   - Config-defined emergency floor.
4. Draw method selector:
   - Latest one-week draw/build.
   - 4-week average draw/build.
   - 8-week average draw/build.
   - 13-week average draw/build.
   - User-defined custom draw rate.
   - Scenario-adjusted draw rate.
5. Date range selector:
   - 1 year.
   - 3 years.
   - 5 years.
   - 10 years.
   - All available.
   - Custom date range.
6. Projection horizon selector:
   - 4 weeks.
   - 8 weeks.
   - 13 weeks.
   - 26 weeks.
   - 52 weeks.
7. Toggles:
   - Seasonal band on/off.
   - Floor line on/off.
   - Projection lines on/off.
   - Scenario overlay on/off.
   - API preview markers on/off.
   - Market event markers on/off.

### 7.7 Main stress chart visual behavior

Chart must include:

- Historical inventory lines.
- Selected seasonal band.
- Current value marker.
- Selected stress floor line.
- Projection lines extending forward.
- Scenario-adjusted projection line when active.
- Optional API preview marker before official EIA release.
- Optional event markers, for example EIA release, major SPR policy events, or configured annotations.

XAxis:

- Date axis.
- Historical values through latest official date.
- Projection horizon extends beyond latest official date.
- Projection region must be visually separated from historical region.

YAxis:

- Default unit: `MMbbl` for inventory metrics.
- Multiple metrics may share axis only when comparable.
- If user selects metrics with very different scales, offer:
  - `Same axis`
  - `Normalized percentile`
  - `Small multiples`
- Default for mixed-scale metrics should be `Normalized percentile` or small multiples, not misleading shared-scale charting.

Tooltip content:

```text
Date: Week ending May 22, 2026
Commercial crude ex-SPR: 441.7 MMbbl · OFFICIAL · EIA · fresh
WoW: -3.3 MMbbl
4w avg: -1.1 MMbbl/week
Floor: 410.2 MMbbl · Historical 5th percentile · DERIVED
Weeks to floor: 29.4 using 4w avg draw
Source: EIA WPSR / Open Data
```

Projection tooltip must explicitly say:

`Projection based on selected draw method. Not a forecast.`

### 7.8 Side rail

The chart side rail contains contextual outputs for selected metrics.

Required side rail blocks:

1. **Closest to floor**
   - Metric name.
   - Current buffer above floor.
   - Weeks-to-floor.
   - Draw method.
2. **Selected metric details**
   - Current value.
   - Current floor.
   - Percentile.
   - Draw/build streak.
3. **Projection summary**
   - Date at floor under selected method.
   - Date at floor under 1-week, 4-week, 8-week, 13-week methods.
4. **Assumption badges**
   - Floor source.
   - Draw method.
   - Scenario status.
5. **Active alerts**
   - Relevant alerts for selected metrics.

### 7.9 Projection table

Below the chart, render a table:

| Metric | Current | Floor | Buffer | 1w draw | 4w draw | 8w draw | 13w draw | Weeks to floor | Date at floor |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|

Rules:

- If draw rate is zero or positive build, show `Not drawing`.
- If current value is at or below floor, show `At/under floor`.
- If floor date is outside projection horizon, show `> horizon`.
- Include confidence badges or source footnotes in table rows.

### 7.10 Floor editor interaction

When user selects `User-defined floor`, open an inline editor or drawer.

Fields:

- Metric.
- Floor value.
- Unit.
- Label.
- Description / rationale.
- Scope: current browser session, saved local preset, or config file if admin write is supported.
- Reset to default.

Validation:

- Floor must be numeric and non-negative.
- Floor should not exceed current capacity if capacity data is known, unless user confirms.
- Floor above current inventory is allowed but must show `At/under floor`.

### 7.11 Acceptance criteria

- User can compare at least four inventory pools at once.
- User can switch floor method without reloading page.
- User can see the exact calculation basis for weeks-to-floor.
- User can add scenario overlay and remove it.
- User can export current chart state.
- The chart clearly distinguishes historical data from projections.

---

## 8. Scenario Lab screen / section

### 8.1 Route / anchor

`/#scenario`

Optional fullscreen route: `/fullscreen/scenario`

### 8.2 Purpose

The Scenario Lab lets users model how import disruptions, SPR releases, refinery run cuts, export restraint, domestic production response, demand changes, and product imports affect inventory stress and weeks-to-floor.

### 8.3 Data dependencies

- `POST /api/scenario`
- `POST /api/scenario/sensitivity`
- `GET /api/kpis`
- `GET /api/hormuz`
- `GET /api/stress-chart`

### 8.4 Layout

Desktop layout:

```text
┌────────────────────────────────────────────────────────────────────┐
│ Scenario Lab header + preset selector                              │
├──────────────────────────────┬─────────────────────────────────────┤
│ Input controls                │ Scenario outputs                    │
│ - Hormuz disruption           │ - Weeks-to-floor cards              │
│ - Duration                    │ - Required SPR barrels              │
│ - Import loss                 │ - Product risk                      │
│ - SPR release                 │ - Confidence/assumption summary     │
│ - Refinery cut                │                                     │
│ - Exports/demand              │                                     │
├──────────────────────────────┴─────────────────────────────────────┤
│ Scenario projection chart                                           │
├──────────────────────────────┬─────────────────────────────────────┤
│ Sensitivity matrix            │ Scenario comparison / saved presets │
└──────────────────────────────┴─────────────────────────────────────┘
```

### 8.5 Header

Title:

`Scenario Lab`

Subtitle:

`Estimate how import disruptions, SPR releases, refinery runs, exports, and demand changes alter the path to selected stress floors. Scenario outputs are assumptions, not forecasts.`

Header controls:

- Preset selector.
- `Run scenario` button if calculations are not fully live.
- `Reset` button.
- `Save preset` button.
- `Apply to main chart` toggle.
- `Copy scenario link` button.

### 8.6 Scenario presets

Required presets:

1. `Current baseline`
   - Uses current selected draw method and no extra shock.
2. `Moderate Hormuz disruption`
   - Partial disruption, limited U.S. import impact, mild refinery adjustment.
3. `Severe Hormuz disruption`
   - Larger import loss, higher SPR release, possible refinery run cuts.
4. `Full closure stress test`
   - Maximum disruption assumption for stress testing.
5. `SPR offset`
   - Tests how SPR release offsets import loss.
6. `Export restraint`
   - Tests reduction in U.S. crude exports.
7. `Product squeeze`
   - Tests refinery run cuts and product inventory draw.
8. `Custom`
   - User-defined settings.

Preset values must be defined in config and visible to the user in an assumptions summary.

### 8.7 Input controls

Controls must include both slider and numeric input where practical.

Required controls:

1. **Hormuz disruption percentage**
   - Range: `0%–100%`.
   - Step: `5%`.
   - Label: `Share of modeled chokepoint flow disrupted`.
2. **Duration**
   - Range: `1–52 weeks`.
   - Default: `8 weeks`.
3. **Bypass capacity**
   - Unit: `mb/d`.
   - Default from config.
4. **U.S. direct crude import loss**
   - Unit: `mb/d`.
   - Can be auto-derived from Hormuz slider or manually overridden.
5. **Product import loss/response**
   - Unit: `mb/d`.
   - Separate inputs for gasoline, distillate, jet if supported.
6. **SPR release rate**
   - Unit: `mb/d`.
   - Must not silently exceed configured nominal/assumed max.
7. **SPR delivery lag**
   - Unit: days or weeks.
8. **U.S. crude export reduction**
   - Range: `0%–100%` or `mb/d`.
   - Toggle between percent and absolute value.
9. **Refinery run cut**
   - Range: `0%–25%` by default.
   - Unit: percentage of refinery crude inputs.
10. **Domestic production response**
    - Options: `Flat`, `Up`, `Down`, `Custom mb/d`.
11. **Demand response**
    - Options: `Flat`, `Price-rationed`, `Recessionary`, `Custom`.
12. **Draw baseline method**
    - Latest one-week.
    - 4-week average.
    - 8-week average.
    - 13-week average.
13. **Floor method**
    - Same options as stress chart.

### 8.8 Input grouping

Group inputs into four accordion sections:

1. `Chokepoint shock`
2. `U.S. crude balance response`
3. `Refining and product response`
4. `Assumptions and floors`

Accordions should default open on desktop and collapsed on mobile except the first group.

### 8.9 Scenario outputs

Output cards must include:

1. **Commercial crude weeks-to-floor**
2. **SPR weeks-to-floor**
3. **Cushing weeks-to-floor**
4. **Gasoline weeks-to-floor**
5. **Distillate weeks-to-floor**
6. **Total crude cushion weeks-to-floor**
7. **SPR barrels used**
8. **Uncovered import loss**
9. **Refinery throughput reduction**
10. **Product stock risk**
11. **Most constrained inventory pool**
12. **Stress score**

Each output card must show:

- Baseline value.
- Scenario value.
- Difference.
- Confidence badge `SCENARIO`.
- Source/assumption summary.

Example output card:

```text
Commercial crude ex-SPR
Baseline: 12.4 weeks to floor
Scenario: 6.8 weeks to floor
Δ -5.6 weeks
SCENARIO · 4w avg draw + 0.85 mb/d import shock
```

### 8.10 Scenario projection chart

Chart must show:

- Baseline projection.
- Scenario projection.
- Stress floor line.
- Optional SPR release lag region.
- Optional disruption duration region.
- Current inventory marker.

Tooltip must show:

- Date.
- Baseline projected level.
- Scenario projected level.
- Scenario assumptions active at that date.
- Floor and buffer.

### 8.11 Sensitivity matrix

Render a heatmap matrix with configurable axes.

Default axes:

- X-axis: Hormuz disruption percentage.
- Y-axis: SPR release rate.
- Cell value: weeks-to-floor for selected metric.

Other supported axis choices:

- U.S. import loss.
- Duration.
- Refinery run cut.
- Export reduction.
- Demand response.

Interactions:

- Clicking a heatmap cell applies that scenario to controls.
- Hovering shows all outputs for that cell.
- User can switch selected metric for heatmap cell values.

### 8.12 Scenario comparison

Allow up to three scenarios to be compared side-by-side:

- Baseline.
- Scenario A.
- Scenario B.
- Scenario C.

Comparison table columns:

- Inputs summary.
- Weeks-to-floor by metric.
- Stress score.
- SPR barrels used.
- Product risk.
- Notes.

### 8.13 Warnings and constraints

The Scenario Lab must display warnings when:

- SPR release rate exceeds configured assumptions.
- SPR inventory would go negative.
- Draw rate changes sign from draw to build.
- Refinery cut reduces crude draw but increases product stress.
- Scenario relies on stale official inventory data.
- User overrides auto-derived import loss.

Warning copy should be specific, for example:

> Refinery run cuts may reduce crude inventory draws while increasing gasoline/distillate stress. Review product outputs before interpreting crude-only results.

### 8.14 Acceptance criteria

- User can select a preset and immediately see output changes.
- User can manually edit any scenario input.
- User can overlay scenario on the stress chart.
- User can save/copy a scenario state in the URL.
- User can identify which inventory pool becomes most constrained.
- Scenario outputs are always labeled `SCENARIO` and include caveats.

---

## 9. Weekly Balance Waterfall screen / section

### 9.1 Route / anchor

`/#balance`

### 9.2 Purpose

Explain what caused the latest inventory change and separate official reported changes from implied balance calculations.

### 9.3 Data dependencies

- `GET /api/waterfall`
- `GET /api/kpis`
- `GET /api/metrics`

### 9.4 Layout

```text
┌──────────────────────────────────────────────────────────────────┐
│ Weekly Balance Waterfall header                                  │
├──────────────────────────────────────────────────────────────────┤
│ Controls: week | balance type | inventory pool | units           │
├──────────────────────────────────────────┬───────────────────────┤
│ Waterfall chart                           │ Balance summary cards │
├──────────────────────────────────────────┴───────────────────────┤
│ Contribution table + residual explanation                         │
└──────────────────────────────────────────────────────────────────┘
```

### 9.5 Controls

Required controls:

- Week selector.
- Balance type selector:
  - `Reported inventory-change waterfall`.
  - `Implied crude-balance waterfall`.
  - `Product stock-change waterfall`.
- Inventory pool selector:
  - Commercial crude ex-SPR.
  - Total crude including SPR.
  - Total petroleum ex-SPR.
  - Total petroleum including SPR.
  - Gasoline.
  - Distillate.
  - Jet fuel.
- Unit toggle:
  - `MMbbl/week`.
  - `mb/d equivalent`.
- Show/hide residual.
- Show/hide SPR movement.
- Show/hide product stock changes.

### 9.6 Waterfall chart behavior

The chart must show positive and negative contributors leading to the selected inventory change.

For crude balance, contributors should include where available:

- Domestic crude production.
- Crude imports.
- Crude exports.
- Refinery crude inputs.
- SPR draw/refill.
- Stock change.
- Adjustment/residual.

For product balance, contributors should include where available:

- Production/refinery output proxy.
- Imports.
- Exports.
- Product supplied.
- Stock change.
- Adjustment/residual if modeled.

Chart rules:

- The final bar must equal the reported inventory change where using reported-change mode.
- The residual must be shown if the implied balance does not exactly reconcile.
- The chart must label the residual as a balancing item, not an error.
- Tooltip must show formula context.

### 9.7 Balance summary cards

Cards:

1. **Reported stock change**
2. **Implied balance change**
3. **Residual / adjustment**
4. **Largest contributor**
5. **Refinery input change**
6. **Net import change**
7. **SPR movement**

### 9.8 Contribution table

Table columns:

- Contributor.
- Latest value.
- Prior week value.
- Week-over-week change.
- Contribution to selected balance.
- Confidence badge.
- Source.

Rows should be sortable by contribution size.

### 9.9 Acceptance criteria

- User can see whether the latest crude draw was mostly imports, exports, refinery inputs, SPR, or adjustment.
- Residual is never hidden by default if material.
- User can switch between reported and implied views.
- Waterfall chart and table reconcile within tolerance specified in `SPECS.md`.

---

## 10. Imports, Exports & Refining screen / section

### 10.1 Route / anchor

`/#flows`

### 10.2 Purpose

Show the flow side of the oil balance: imports, exports, production, refinery inputs, refinery utilization, product supplied, and net import pressure.

### 10.3 Data dependencies

- `GET /api/kpis`
- `GET /api/timeseries`
- `GET /api/waterfall`
- Optional WPSR table-level data for PADD/country origin if available.

### 10.4 Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Imports, Exports & Refining header                                   │
├──────────────────────────────────────────────────────────────────────┤
│ Flow KPI strip                                                        │
├─────────────────────────────────────┬────────────────────────────────┤
│ Net imports / exports chart          │ Refinery inputs/utilization    │
├─────────────────────────────────────┴────────────────────────────────┤
│ Imports by source / PADD / country table                              │
├──────────────────────────────────────────────────────────────────────┤
│ Product supplied and product inventory relationship                    │
└──────────────────────────────────────────────────────────────────────┘
```

### 10.5 Flow KPI strip

Required cards:

- Crude imports.
- Crude exports.
- Net crude imports.
- Crude production.
- Refinery crude inputs.
- Refinery utilization.
- Total product supplied.
- Gasoline product supplied if available.
- Distillate product supplied if available.

Each card shows:

- Latest weekly value.
- Four-week average.
- Week-over-week change.
- Percentile or seasonal comparison where useful.
- Source badge and freshness.

### 10.6 Net imports / exports chart

Chart options:

- Lines for imports, exports, and net imports.
- Stacked weekly area for imports minus exports if useful.
- Highlight latest week.
- Optional overlay for major scenario import-loss assumption.

Controls:

- Date range.
- Four-week average toggle.
- Show gross vs net toggle.
- Show scenario import loss overlay.

### 10.7 Refinery chart

Chart options:

- Refinery crude inputs line.
- Refinery utilization line on secondary axis.
- Product stocks or product supplied overlay.

Controls:

- Product overlay selector: gasoline, distillate, jet, none.
- Run-cut scenario overlay toggle.

Interpretive callout:

> Refinery cuts can reduce crude inventory draw while increasing product inventory stress.

### 10.8 Import source table

If WPSR table-level data supports it, show import source/PADD details.

Columns:

- Origin country or region.
- PADD destination if available.
- Latest weekly volume.
- Four-week average.
- Week-over-week change.
- Share of total imports.
- Hormuz exposure tag if configured.
- Source badge.

If not available, show a clear fallback:

> Detailed import-origin data is not available from configured sources. Core imports, exports, and net imports are still shown from EIA weekly data.

### 10.9 Acceptance criteria

- User can determine whether inventory draw pressure is coming from imports, exports, refining, or production.
- User can view gross and net import trends.
- User can see refinery utilization and product supplied in the same analytical context.
- PADD/country data fails gracefully when unavailable.

---

## 11. SPR Composition & Drawdown screen / section

### 11.1 Route / anchor

`/#spr`

### 11.2 Purpose

Provide detailed context for SPR stocks, drawdowns/refills, site composition, capacity, sweet/sour quality, and data freshness differences between EIA total and DOE site-level information.

### 11.3 Data dependencies

- EIA SPR total series via `GET /api/timeseries` or `GET /api/kpis`.
- DOE SPR site/quality/capacity data, when configured.
- `GET /api/stress-chart` for projections.

### 11.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ SPR Composition & Drawdown header                                  │
├────────────────────────────────────────────────────────────────────┤
│ SPR headline cards                                                  │
├──────────────────────────────────────┬─────────────────────────────┤
│ SPR historical/stress chart           │ Site capacity/composition   │
├──────────────────────────────────────┴─────────────────────────────┤
│ Sweet/sour composition + site table                                 │
├────────────────────────────────────────────────────────────────────┤
│ Drawdown/refill history and policy/event annotations                │
└────────────────────────────────────────────────────────────────────┘
```

### 11.5 SPR headline cards

Required cards:

1. **Total SPR stocks**
   - Current MMbbl.
   - Week-over-week change.
   - Draw/refill streak.
2. **Percent of authorized/configured capacity**
   - Uses DOE/config capacity data.
   - Badge `CONFIG` or `OFFICIAL` depending on source.
3. **Weeks to selected SPR floor**
   - Uses selected floor/draw method.
4. **Site-level data freshness**
   - Shows if site/quality data is older than EIA total.
5. **Nominal drawdown context**
   - If configured, show max nominal drawdown capacity or caveat.

### 11.6 Site capacity/composition panel

Render a panel with horizontal bars for each SPR site if available.

For each site:

- Site name.
- Current or latest available volume.
- Capacity.
- Percent full.
- Sweet/sour composition if available.
- Freshness date.

If site-level volume is not available or stale:

- Keep total SPR from EIA visible.
- Show site-level panel as stale/estimated.
- Do not infer site-level composition from total unless explicitly configured.

### 11.7 Sweet/sour quality panel

Show quality split if DOE/source data supports it:

- Sweet crude volume.
- Sour crude volume.
- Unknown/unclassified volume if necessary.
- Percent share.
- Caveat that barrels are not fully interchangeable.

Add interpretive copy:

> SPR barrels may differ by crude quality and site logistics. Total barrels alone do not fully describe deliverability or refinery fit.

### 11.8 Drawdown/refill chart

Chart must show:

- SPR total inventory history.
- Weekly draw/refill bars.
- Stress floor lines.
- Capacity reference line.
- Optional policy/event annotations if configured.

### 11.9 Acceptance criteria

- User can distinguish EIA total SPR data from DOE site/composition data.
- Site-level panel visibly indicates freshness.
- User can see draw/refill streak and weeks-to-floor.
- The screen never implies all SPR barrels are equal in quality or deliverability.

---

## 12. API vs EIA Comparison screen / section

### 12.1 Route / anchor

`/#api-eia`

### 12.2 Purpose

Show how preview inventory estimates compare to official EIA data. This panel exists to preserve timeliness while preventing preview data from being mistaken for official data.

### 12.3 Data dependencies

- `GET /api/comparison/api-eia`
- `GET /api/kpis`

### 12.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ API vs EIA header + preview/official status                         │
├──────────────────────────────────────┬─────────────────────────────┤
│ Latest comparison cards               │ Accuracy history chart       │
├──────────────────────────────────────┴─────────────────────────────┤
│ Metric comparison table                                             │
└────────────────────────────────────────────────────────────────────┘
```

### 12.5 Header states

Before EIA release, after API preview exists:

```text
API preview available. Awaiting official EIA release.
```

After EIA release:

```text
API preview superseded by official EIA data.
```

If API unavailable:

```text
API preview source not configured or unavailable. Official EIA views are unaffected.
```

### 12.6 Latest comparison cards

For each available preview metric:

- API preview draw/build.
- EIA official draw/build.
- Difference.
- Percent difference.
- Direction match/mismatch.
- `PREVIEW` and `OFFICIAL` badges.

Metrics:

- Commercial crude.
- Gasoline.
- Distillate.
- Cushing if available.

### 12.7 Accuracy history chart

Show:

- Difference between API preview and EIA official over time.
- Mean absolute error.
- Directional accuracy.
- Separate series per metric.

Controls:

- Metric selector.
- Time range.
- Include/exclude weeks with missing preview.

### 12.8 Comparison table

Columns:

- Week ending.
- Metric.
- API preview.
- EIA official.
- Difference.
- Direction match.
- Preview release timestamp.
- Official release timestamp.

### 12.9 Acceptance criteria

- Preview values are never rendered without `PREVIEW` badge.
- Superseded preview data is clearly marked.
- User can compare API vs EIA for latest week and historical accuracy.
- Missing API data does not impair official dashboard.

---

## 13. Hormuz & Chokepoint Monitor screen / section

### 13.1 Route / anchor

`/#hormuz`

### 13.2 Purpose

Show chokepoint traffic and context relevant to disruption scenarios, while clearly labeling shipping data as estimates and warning about AIS limitations.

### 13.3 Data dependencies

- `GET /api/hormuz`
- Optional IEA/PortWatch configured data.
- Scenario engine for `Apply to Scenario` actions.

### 13.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ Hormuz & Chokepoint Monitor header                                 │
├──────────────────────────────────────┬─────────────────────────────┤
│ Chokepoint status cards               │ Mini map / route schematic  │
├──────────────────────────────────────┴─────────────────────────────┤
│ Transit/baseline time-series chart                                  │
├──────────────────────────────────────┬─────────────────────────────┤
│ Trade volume context                  │ AIS reliability/caveat box   │
└──────────────────────────────────────┴─────────────────────────────┘
```

### 13.5 Chokepoint status cards

Required cards:

1. **Current transit signal**
   - Latest transit count or volume estimate.
   - 7-day average.
   - Baseline deviation.
2. **Estimated trade volume exposure**
   - Configured/latest estimate.
   - Source badge `SHIPPING` or `CONFIG`.
3. **Disruption index**
   - Derived from baseline deviation and configured methodology.
4. **AIS confidence**
   - Normal, degraded, or unavailable.
5. **Apply to scenario**
   - Button/card that sets Scenario Lab Hormuz slider based on current signal.

### 13.6 Mini map / route schematic

Implement as a simple schematic, not a detailed geospatial product unless data supports it.

Required visual elements:

- Gulf / Strait / outbound route schematic.
- Label: `Strait of Hormuz`.
- Badge: `Illustrative route schematic`.
- No implication of exact live vessel positions unless actual vessel data is integrated.

### 13.7 Transit/baseline chart

Chart shows:

- Latest daily or regular transit/volume measure.
- 7-day moving average.
- Baseline line.
- Baseline range if available.
- Disruption threshold markers.

Tooltip includes:

- Date.
- Value.
- 7-day average.
- Baseline.
- Deviation.
- Source and caveat.

### 13.8 AIS reliability box

Always include a caveat box:

```text
Shipping and AIS-derived metrics are estimates. GPS jamming, AIS spoofing, reporting gaps, and vessels going dark can reduce reliability. Treat this panel as context, not official U.S. inventory data.
```

### 13.9 Apply to Scenario interaction

Clicking `Apply to Scenario`:

1. Scrolls to Scenario Lab.
2. Sets Hormuz disruption percentage based on current disruption index.
3. Marks the scenario as `Derived from current chokepoint signal`.
4. Shows a warning that the value is an estimate.

### 13.10 Acceptance criteria

- Shipping data is always labeled `SHIPPING` or `SHIPPING_ESTIMATE`.
- User can see latest chokepoint signal and baseline deviation.
- User can apply current signal to scenario inputs.
- AIS caveat is visible without opening a modal.

---

## 14. Market Confirmation screen / section

### 14.1 Route / anchor

`/#market`

### 14.2 Purpose

Show whether market prices and spreads are confirming or contradicting physical inventory stress.

### 14.3 Data dependencies

- `GET /api/market-strip`
- Optional market provider data.
- `GET /api/kpis`

### 14.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ Market Confirmation header                                          │
├────────────────────────────────────────────────────────────────────┤
│ Market strip cards                                                  │
├──────────────────────────────────────┬─────────────────────────────┤
│ Price/spread chart                    │ Physical-vs-market matrix   │
├──────────────────────────────────────┴─────────────────────────────┤
│ Market signal table                                                 │
└────────────────────────────────────────────────────────────────────┘
```

### 14.5 Market strip cards

Required cards when data is available:

- WTI.
- Brent.
- Brent-WTI spread.
- RBOB gasoline.
- ULSD/heating oil.
- Gasoline crack proxy.
- Diesel crack proxy.
- WTI calendar spread.

Each card shows:

- Latest price/spread.
- Daily change.
- Weekly change.
- Date/time.
- Provider badge `MARKET`.
- Stale warning if needed.

### 14.6 Confirmation status

The panel must compute or display a physical-vs-market confirmation state:

- `Confirming physical stress`
- `Mixed confirmation`
- `Not confirming`
- `Unavailable`

Example logic, defined in backend/config:

- Physical stress high + backwardation/spread tightening = confirming.
- Physical stress high + flat/weak spreads = mixed or not confirming.
- Market data unavailable = unavailable.

The UI must expose the reason:

```text
Cushing below 10th percentile and WTI calendar spread strengthened week-over-week.
```

### 14.7 Price/spread chart

Controls:

- Select instruments/spreads.
- Date range.
- Overlay inventory percentile.
- Show EIA release markers.

Tooltip:

- Price/spread.
- Change.
- Source/provider.
- Inventory context if overlay enabled.

### 14.8 Physical-vs-market matrix

Matrix rows:

- Physical inventory stress.
- Flow stress.
- Product stress.
- Market price stress.
- Spread/backwardation stress.
- Chokepoint stress.

Columns:

- Signal level.
- Direction.
- Evidence.
- Confidence.

### 14.9 Acceptance criteria

- Market data is visually separated from official inventory data.
- If market provider is unavailable, panel degrades gracefully.
- User can see why the app says market is confirming/mixed/not confirming.
- User can overlay inventory context on market charts.

---

## 15. Active Alerts tray and Alert Center

### 15.1 Route / anchor

`/#alerts`

Drawer: opened from header alert bell or alert strip.

### 15.2 Purpose

Surface abnormal or important conditions across inventories, sources, market confirmation, and scenario outputs.

### 15.3 Alert tray layout

Right-side drawer on desktop:

```text
┌───────────────────────────────┐
│ Alerts                  Close │
│ Critical 2 · Warning 5        │
├───────────────────────────────┤
│ Filters                       │
├───────────────────────────────┤
│ Alert card                    │
│ Alert card                    │
│ Alert card                    │
├───────────────────────────────┤
│ View full alert center        │
└───────────────────────────────┘
```

Mobile:

- Full-height bottom sheet.

### 15.4 Alert filters

Required filters:

- Severity: info, watch, warning, critical.
- Category:
  - Inventory.
  - SPR.
  - Cushing.
  - Product.
  - Flow/refining.
  - Market.
  - Hormuz.
  - Data freshness.
  - Scenario.
- Source confidence.
- Active vs historical.
- Metric.

### 15.5 Alert card anatomy

Each alert card includes:

- Severity label and icon.
- Title.
- Metric/category.
- Trigger summary.
- Time generated.
- Source confidence badge.
- `View detail` action.
- `Open related section` action.

Example:

```text
WARNING · Cushing stress
Cushing below 10th percentile for week of year
Current: 28.2 MMbbl · Floor buffer: 3.1 MMbbl
OFFICIAL · DERIVED · Week ending May 22, 2026
```

### 15.6 Alert detail view

Open in drawer detail state or modal.

Fields:

- Full title.
- Severity.
- Metric.
- Trigger rule.
- Threshold.
- Current value.
- Comparison value.
- Source inputs.
- Formula.
- First triggered date.
- Last updated date.
- Related chart preview.
- Links/actions:
  - View metric.
  - Open Data Explorer.
  - Export alert JSON.

### 15.7 Acknowledge / dismiss behavior

Because this may be a public or unauthenticated local app, alert acknowledgement must be local-state only unless an authenticated admin layer is added.

Rules:

- `Dismiss for session` hides from current browser session.
- `Mute rule locally` can be stored in local storage.
- Do not delete alert history from filesystem through public UI.
- If admin write is implemented, protect it or restrict to local deployment.

### 15.8 Acceptance criteria

- User can see active alerts from any page.
- Alert details reveal exact trigger logic.
- Alerts can be filtered by severity and category.
- Source/freshness alerts are included alongside market/inventory alerts.

---

## 16. Data Explorer screen

### 16.1 Route

`/data`

### 16.2 Purpose

Allow users to inspect raw, normalized, and derived data for any metric and export reproducible datasets.

### 16.3 Data dependencies

- `GET /api/metrics`
- `GET /api/timeseries`
- `GET /api/sources`
- `GET /api/export.csv`
- `GET /api/export/state.json`

### 16.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ Data Explorer header                                                │
├────────────────────────────────────────────────────────────────────┤
│ Query controls: metric | date range | source | data type | export   │
├──────────────────────────────────────┬─────────────────────────────┤
│ Time-series chart                     │ Metric metadata panel       │
├──────────────────────────────────────┴─────────────────────────────┤
│ Data table                                                           │
├────────────────────────────────────────────────────────────────────┤
│ Raw/normalized/derived provenance panel                              │
└────────────────────────────────────────────────────────────────────┘
```

### 16.5 Query controls

Required controls:

- Metric selector with search.
- Date range picker.
- Data type selector:
  - Raw source reference.
  - Normalized canonical series.
  - Derived metric.
- Source selector.
- Unit display/toggle if applicable.
- Include quality flags toggle.
- Include source metadata toggle.
- Export CSV button.
- Copy API query/debug URL.

### 16.6 Metric metadata panel

Show:

- Metric name.
- Metric ID.
- Source series IDs.
- Unit.
- Cadence.
- Confidence category.
- First available date.
- Latest available date.
- Last refresh.
- Calculation formula if derived.
- Known caveats.
- Related metrics.

### 16.7 Data table

Columns:

- Date.
- Value.
- Unit.
- Source.
- Confidence.
- Quality flags.
- Raw file reference.
- Normalized file reference.
- Derived snapshot reference.
- Ingested timestamp.

Table features:

- Sort.
- Filter.
- Search.
- Pagination or virtual scrolling.
- Copy row JSON.
- Export visible rows.

### 16.8 Provenance panel

For selected row:

- Raw source file path.
- Raw manifest ID.
- Normalization job ID.
- Derived calculation job ID.
- Input dependencies.
- Checksums if available.

The UI should not expose unsafe filesystem operations. It may display relative paths and IDs.

### 16.9 Acceptance criteria

- User can inspect any metric used on dashboard.
- User can export CSV for selected metric/date range.
- User can see source lineage for a displayed value.
- Derived values clearly list input dependencies.

---

## 17. Source & Job Status screen

### 17.1 Route

`/sources`

### 17.2 Purpose

Provide operational transparency: source freshness, fetcher health, parser failures, job manifests, and rebuild status.

### 17.3 Data dependencies

- `GET /api/status`
- `GET /api/sources`
- Optional local status files read by backend.

### 17.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ Source & Job Status header                                          │
├────────────────────────────────────────────────────────────────────┤
│ Overall system health cards                                         │
├────────────────────────────────────────────────────────────────────┤
│ Source freshness table                                              │
├────────────────────────────────────────────────────────────────────┤
│ Job run history                                                     │
├────────────────────────────────────────────────────────────────────┤
│ Validation failures / parser warnings                               │
└────────────────────────────────────────────────────────────────────┘
```

### 17.5 Overall health cards

Cards:

- Latest successful daily refresh.
- Latest official EIA week ending.
- Latest API preview date.
- Latest market date.
- Latest Hormuz/chokepoint date.
- Active job failures.
- Data lake size / raw files retained, if available.

### 17.6 Source freshness table

Columns:

- Source name.
- Source type.
- Confidence category.
- Latest source date.
- Last fetch attempt.
- Last successful fetch.
- Freshness status.
- Parser status.
- Last error.
- Actions.

Actions:

- View details.
- Open source docs/config reference.
- Open related metrics.
- Copy debug info.

Do not include public manual fetch buttons unless safely implemented. If manual fetch is implemented, it must be clearly marked as local/admin behavior.

### 17.7 Job run history

Columns:

- Job ID.
- Job type.
- Start time.
- End time.
- Duration.
- Status.
- Source.
- Files written.
- Validation result.
- Error summary.

Clicking a job row opens detail drawer:

- Full manifest.
- Inputs.
- Outputs.
- Errors.
- Warnings.
- Checksums.

### 17.8 Validation failures panel

Show current and recent validation failures:

- Missing required metric.
- Unit mismatch.
- Unexpected cadence.
- Outlier detection.
- Parser failure after source change.
- Source stale.
- API/EIA divergence.

### 17.9 Acceptance criteria

- User can determine whether data is current.
- User can see exactly which optional sources are failing.
- Parser and validation failures are visible and actionable.
- Source status does not require shell access for basic diagnosis.

---

## 18. Assumptions & Floors screen

### 18.1 Route

`/assumptions`

### 18.2 Purpose

Let users inspect and optionally customize stress floors, scenario defaults, alert thresholds, baseline periods, and display preferences.

### 18.3 Data dependencies

- `GET /api/metrics`
- `GET /api/sources`
- Config-derived floor and alert settings.
- Local storage for browser-level customizations.

### 18.4 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ Assumptions & Floors header                                         │
├────────────────────────────────────────────────────────────────────┤
│ Tabs: Floors | Scenarios | Alerts | Units | Display | Advanced      │
├────────────────────────────────────────────────────────────────────┤
│ Selected tab content                                                │
└────────────────────────────────────────────────────────────────────┘
```

### 18.5 Floors tab

Table columns:

- Metric.
- Historical low.
- Historical 5th percentile.
- Seasonal 5-year low.
- Seasonal 5-year average.
- Seasonal 10-year low.
- Config operational floor.
- Config emergency floor.
- User custom floor.
- Active/default floor method.

Actions:

- Edit custom floor.
- Reset custom floor.
- View floor calculation.
- Open metric in stress chart.

### 18.6 Scenarios tab

Show scenario preset definitions.

Columns/fields:

- Preset name.
- Hormuz disruption.
- Duration.
- Import loss.
- SPR release rate.
- SPR lag.
- Export reduction.
- Refinery run cut.
- Demand response.
- Product import response.
- Notes.

Actions:

- Duplicate as custom preset.
- Apply preset.
- Export preset JSON.
- Reset presets.

### 18.7 Alerts tab

Show alert thresholds and enabled state.

Columns:

- Alert rule.
- Category.
- Severity.
- Threshold.
- Enabled.
- Source/confidence basis.
- Last triggered.

Actions:

- Locally mute/unmute.
- View trigger formula.
- Export alert configuration.

### 18.8 Units tab

Settings:

- Inventory unit display: `MMbbl` default.
- Flow unit display: `mb/d` default.
- Date timezone: display source timezone and local timezone.
- Percentile baseline period.
- Price currency.

### 18.9 Display tab

Settings:

- Theme: dark default, light optional.
- Compact mode.
- Show/hide optional panels.
- Default dashboard metric group.
- Default floor method.
- Default draw method.
- Default date range.
- Chart density.

### 18.10 Advanced tab

Read-only unless admin write mode is explicitly enabled.

Show:

- Config file paths.
- Registry versions.
- Current frontend build version.
- Backend API version.
- Data lake root.
- Cache status.

### 18.11 Persistence rules

Default UI customizations:

- Stored in URL state for shareable choices.
- Stored in local storage for user preferences.
- Must not modify server config unless admin functionality is deliberately implemented.

Admin edits:

- If implemented, require explicit local/admin mode.
- Must write through backend safely.
- Must validate values before writing.
- Must create backup of previous config.

### 18.12 Acceptance criteria

- User can view all floor assumptions.
- User can set a custom floor without editing files.
- Scenario preset values are visible and auditable.
- User preferences persist across reloads.
- Public UI cannot accidentally mutate server config.

---

## 19. Methodology & Caveats screen

### 19.1 Route

`/methodology`

### 19.2 Purpose

Explain how the app should be interpreted. This page reduces misuse by documenting data sources, confidence badges, formulas, caveats, and limitations.

### 19.3 Layout

```text
┌────────────────────────────────────────────────────────────────────┐
│ Methodology & Caveats header                                        │
├────────────────────────────────────────────────────────────────────┤
│ Quick caveats                                                       │
├────────────────────────────────────────────────────────────────────┤
│ Source confidence badges                                            │
├────────────────────────────────────────────────────────────────────┤
│ Stress floor methodology                                            │
├────────────────────────────────────────────────────────────────────┤
│ Weeks-to-floor formulas                                             │
├────────────────────────────────────────────────────────────────────┤
│ Scenario methodology                                                │
├────────────────────────────────────────────────────────────────────┤
│ Balance waterfall methodology                                       │
├────────────────────────────────────────────────────────────────────┤
│ Glossary                                                            │
└────────────────────────────────────────────────────────────────────┘
```

### 19.4 Required caveat blocks

Include these blocks using the user-facing caveat copy from `SPECS.md`:

1. EIA official data caveat.
2. API preview caveat.
3. Tank-bottom/stress-floor caveat.
4. Hormuz/AIS caveat.
5. Scenario caveat.
6. Balance residual caveat.

### 19.5 Source confidence badge explanations

For each badge:

- Badge name.
- Definition.
- Example values.
- What the user should and should not infer.

### 19.6 Formula blocks

Include formula cards for:

- Week-over-week change.
- Rolling average change.
- Draw/build streak.
- Historical percentile.
- Seasonal band.
- Weeks-to-floor.
- Stress score.
- Balance waterfall.
- Market confirmation.

Each formula card should show:

- Human-readable formula.
- Inputs.
- Output unit.
- Caveat.

### 19.7 Glossary

Required terms:

- SPR.
- Commercial crude ex-SPR.
- Total crude including SPR.
- Cushing.
- Product supplied.
- Refinery utilization.
- Net imports.
- Draw/build.
- Stress floor.
- Historical percentile.
- Seasonal band.
- Backwardation.
- Crack spread.
- API preview.
- AIS.
- Chokepoint.

### 19.8 Acceptance criteria

- User can understand what `tank bottom proxy` means.
- User can see why scenario output is not a forecast.
- User can see why shipping data is lower-confidence than official EIA data.
- User can find formulas without reading code.

---

## 20. Metric Detail Drawer

### 20.1 Purpose

Provide detailed context for any metric selected from KPI cards, charts, tables, alerts, or command palette.

### 20.2 Trigger

Open when user:

- Clicks `View detail` on a KPI card.
- Clicks a chart series label.
- Clicks a table row detail action.
- Clicks an alert related metric.
- Selects metric from command palette.

### 20.3 Layout

Desktop: right drawer, width `420px–560px`.  
Mobile: full-screen drawer.

```text
┌────────────────────────────────────┐
│ Metric name                   Close│
│ OFFICIAL · DERIVED                 │
├────────────────────────────────────┤
│ Current value                      │
│ WoW / 4w / percentile / floor       │
├────────────────────────────────────┤
│ Mini chart                         │
├────────────────────────────────────┤
│ Source and freshness               │
├────────────────────────────────────┤
│ Formulas and derived inputs         │
├────────────────────────────────────┤
│ Recent values table                 │
├────────────────────────────────────┤
│ Actions                             │
└────────────────────────────────────┘
```

### 20.4 Required fields

- Metric display name.
- Metric ID.
- Description.
- Current value.
- Unit.
- Latest date.
- Week-over-week change.
- Four-week average.
- Eight-week average.
- Thirteen-week average.
- Historical percentile.
- Selected floor and floor method.
- Weeks-to-floor.
- Draw/build streak.
- Source confidence badge.
- Source name.
- Source freshness.
- Formula if derived.
- Related alerts.

### 20.5 Actions

- Open in stress chart.
- Open in Data Explorer.
- Export CSV.
- Set custom floor.
- Copy metric link.
- Add/remove from pinned metrics.

### 20.6 Acceptance criteria

- Drawer provides all context needed to understand a KPI card value.
- Drawer is usable by keyboard.
- Drawer state is shareable if opened by URL parameter, if practical.

---

## 21. Export & Share Modal

### 21.1 Trigger

Open from header `Share` or `Export`, chart toolbar, Data Explorer, or Scenario Lab.

### 21.2 Purpose

Let users capture the current dashboard state, export data, or create a reproducible share link.

### 21.3 Layout

```text
┌────────────────────────────────────┐
│ Share / Export                Close│
├────────────────────────────────────┤
│ Tabs: Share link | CSV | JSON | Image│
├────────────────────────────────────┤
│ Tab content                         │
└────────────────────────────────────┘
```

### 21.4 Share link tab

Fields/actions:

- Current URL with encoded state.
- Copy link button.
- Include scenario state toggle.
- Include custom floors toggle.
- Include visible panels toggle.
- Note: link may not reproduce data if source data updates unless state JSON is exported.

### 21.5 CSV tab

Fields/actions:

- Metric multi-select.
- Date range.
- Include derived metrics.
- Include source metadata.
- Include quality flags.
- Download CSV.

### 21.6 JSON tab

Fields/actions:

- Export current dashboard state.
- Export scenario request.
- Export scenario response.
- Export active alerts.
- Export source status.

### 21.7 Image tab

If chart snapshot is implemented:

- Select chart/panel.
- Include assumptions footer toggle.
- Include timestamp/source footer toggle.
- Download PNG/SVG.

If not implemented:

> Chart snapshot export is not available in this build. CSV and JSON exports are available.

### 21.8 Acceptance criteria

- User can copy a URL that preserves selected metrics, floor, draw method, range, toggles, and scenario state.
- User can export CSV for visible metrics.
- User can export JSON state for reproducibility.
- Image export failure does not block data export.

---

## 22. Fullscreen views

### 22.1 Purpose

Fullscreen views make charts presentation-friendly for briefings, screenshots, or wall displays.

### 22.2 `/fullscreen/stress`

Shows:

- Large stress chart.
- Compact header with title, latest EIA week, floor method, draw method.
- Legend.
- Side panel with weeks-to-floor table.
- Source/caveat footer.

Hidden:

- Full app nav.
- Non-essential panels.

Keyboard shortcuts:

- `Esc`: return to dashboard.
- `F`: toggle fullscreen browser mode if supported.
- Arrow keys: move tooltip/selected date if chart library supports it.

### 22.3 `/fullscreen/scenario`

Shows:

- Scenario name/preset.
- Scenario input summary.
- Scenario projection chart.
- Output cards.
- Caveat footer.

### 22.4 Acceptance criteria

- Fullscreen routes can be loaded directly from a share link.
- Fullscreen charts retain source badges and caveats.
- Fullscreen mode does not hide scenario assumptions.

---

## 23. URL state and deep linking

### 23.1 Required URL state

The app must preserve these values in URL query params where possible:

- Selected section/hash.
- Selected metric group.
- Selected metrics.
- Selected primary metric.
- Selected floor method.
- Custom floor values, if user chooses to include them.
- Selected draw method.
- Date range.
- Projection horizon.
- Seasonal band toggle.
- Projection toggle.
- API preview toggle.
- Market overlay toggle.
- Scenario preset.
- Scenario input state.
- Scenario overlay toggle.
- Alert filters.

### 23.2 Query param naming

Use compact but readable names:

```text
?metrics=commercial_crude_ex_spr,spr,cushing
&floor=historical_5th_percentile
&draw=avg_4w
&range=10y
&horizon=26w
&seasonal=1
&scenario=severe_hormuz
&scenarioOverlay=1
```

For complex scenario state, use compressed/encoded state:

```text
?scenarioState=<url-safe-encoded-json>
```

### 23.3 URL state rules

- Invalid query params must not crash the app.
- Unknown metrics must be ignored with a warning toast.
- If an encoded scenario state is invalid, reset to default and show a recoverable warning.
- URL state updates should be debounced to avoid excessive history entries.
- Use `replaceState` for slider movement, `pushState` for explicit navigation changes.

---

## 24. Responsive behavior

### 24.1 Desktop wide, `>=1440px`

- Use full 12-column layout.
- Keep scenario quick panel beside main stress chart.
- KPI critical cards can render as six across.
- Side rails are visible.
- Tables use full columns.

### 24.2 Desktop standard, `1200px–1439px`

- Main stress chart spans full width.
- Scenario quick panel moves below or to right depending on available width.
- KPI cards render 3 or 4 per row.

### 24.3 Tablet, `768px–1199px`

- Charts span full width.
- Supporting panels render 2-column when possible.
- Section nav is horizontal scroll.
- Metric controls wrap into two rows.
- Side rails move below charts.

### 24.4 Mobile, `<768px`

- One-column layout.
- Sticky header is compact.
- Section nav is drawer.
- KPI groups are accordions.
- Chart controls are bottom sheets.
- Tooltips become tap-to-pin info cards.
- Tables become stacked card lists.
- Scenario sliders are grouped in accordions.
- Long caveats are collapsible but first-line warning remains visible.

### 24.5 Mobile chart controls

Mobile chart control bottom sheet includes:

- Metric selector.
- Floor selector.
- Draw method selector.
- Date range.
- Toggles.
- Apply/close button.

Sheet must not obscure chart permanently; user can collapse it.

---

## 25. Accessibility requirements

### 25.1 Keyboard

Required keyboard support:

- Tab order follows visual order.
- All buttons, chips, toggles, sliders, menus, and drawers are keyboard accessible.
- `Esc` closes modals/drawers.
- `Enter`/`Space` activates controls.
- Command palette opens with `Cmd/Ctrl+K`.
- Focus returns to triggering element after closing modal/drawer.

### 25.2 Screen readers

- All KPI cards need accessible labels summarizing value and state.
- Charts require text summaries.
- Badge meanings should be available via `aria-label`.
- Alert severity and source confidence must be announced as text.
- Loading/error states must be announced in a non-disruptive way.

Example KPI accessible label:

```text
Commercial crude excluding SPR, official EIA data, 441.7 million barrels, down 3.3 million barrels week over week, eighteenth percentile, 12.4 weeks to selected stress floor.
```

### 25.3 Color and contrast

- Do not rely only on color to communicate draw/build or severity.
- Use icons, labels, and border styles.
- Maintain WCAG AA contrast for text.
- Critical alerts must include text `CRITICAL`.

### 25.4 Motion

- Respect `prefers-reduced-motion`.
- Disable animated chart transitions or reduce duration when preference is set.
- Do not flash critical states.

---

## 26. Component inventory

Codex should implement reusable components rather than hard-coding screens.

### 26.1 Layout components

- `AppShell`
- `Header`
- `FreshnessBanner`
- `SectionNav`
- `PageSection`
- `Panel`
- `Drawer`
- `Modal`
- `BottomSheet`
- `Toolbar`
- `ResponsiveGrid`

### 26.2 Data display components

- `KpiCard`
- `ExecutiveStatusCard`
- `ConfidenceBadge`
- `FreshnessLabel`
- `SeverityBadge`
- `MetricSparkline`
- `MetricValue`
- `SourceTooltip`
- `AssumptionChip`

### 26.3 Chart components

- `StressChart`
- `SeasonalBandOverlay`
- `ProjectionOverlay`
- `WaterfallChart`
- `FlowChart`
- `MarketChart`
- `HormuzTransitChart`
- `SensitivityHeatmap`
- `MiniSparkline`

### 26.4 Controls

- `MetricSelector`
- `MetricMultiSelect`
- `FloorMethodSelect`
- `DrawMethodSelect`
- `DateRangePicker`
- `ProjectionHorizonSelect`
- `ScenarioSlider`
- `ScenarioPresetSelect`
- `UnitToggle`
- `ChartToggleGroup`
- `ExportButton`
- `ShareButton`

### 26.5 Utility components

- `AlertTray`
- `AlertCard`
- `MetricDetailDrawer`
- `ExportShareModal`
- `CommandPalette`
- `DataTable`
- `ProvenancePanel`
- `ErrorBoundary`
- `PanelErrorState`
- `SkeletonPanel`

---

## 27. Panel-level data states

Every panel must explicitly handle the following states.

### 27.1 Loading

Use skeleton shapes matching expected layout.

- KPI cards show value skeletons.
- Charts show chart-area skeletons.
- Tables show row skeletons.

### 27.2 Empty

Show when endpoint returns no data but no error.

Example:

> No values are available for this metric and date range.

### 27.3 Optional source unavailable

Example:

> Market provider is not configured. Inventory and scenario calculations are still available.

### 27.4 Stale

Example:

> Latest market value is older than the configured freshness threshold.

### 27.5 Partial

Example:

> Some metrics are unavailable for the selected period. Available metrics are shown.

### 27.6 Error

Example:

> This panel failed to load. Check Source & Job Status for details.

Error panel actions:

- Retry.
- Open Source Status.
- Copy debug info.

---

## 28. User-facing copy library

### 28.1 Stress floor copy

Use this text near floor controls:

> Stress floors are estimated tank-bottom proxies. They may be historical, statistical, configured, or user-defined. They are not universal physical zero levels.

### 28.2 Scenario copy

Use this text in Scenario Lab:

> Scenario outputs are assumption-driven calculations, not forecasts. Change the inputs to test sensitivity.

### 28.3 API preview copy

Use this text in API/EIA panel:

> API values are preview estimates and are superseded by official EIA data once available.

### 28.4 Shipping copy

Use this text in Hormuz panel:

> Shipping and AIS-derived metrics are estimates and may be affected by spoofing, jamming, reporting gaps, or vessels going dark.

### 28.5 Balance residual copy

Use this text in balance waterfall:

> The residual/balancing item reflects differences between reported components and the stock change. It is part of the balance context, not automatically a data error.

### 28.6 Market confirmation copy

Use this text in market panel:

> Market confirmation compares physical stress signals with price and spread behavior. It is a signal summary, not a trading recommendation.

---

## 29. Acceptance checklist for frontend 1.0

### 29.1 Global

- [ ] Header, freshness banner, and alert access are visible on all primary screens.
- [ ] All metric values display units, date context, and confidence badges.
- [ ] URL state preserves selected metrics, floor, draw method, date range, toggles, and scenario state.
- [ ] Optional source failure does not break core EIA dashboard.
- [ ] Loading, stale, partial, empty, and error states are implemented for every panel.
- [ ] Accessibility requirements are met for keyboard and screen-reader use.

### 29.2 Dashboard

- [ ] User can identify latest official EIA week ending without scrolling.
- [ ] Critical KPI grid includes SPR, commercial crude, total crude, Cushing, gasoline, and distillate.
- [ ] User can click a KPI to update the stress chart.
- [ ] Executive row identifies closest floor and largest draw.

### 29.3 Stress chart

- [ ] User can select multiple metrics.
- [ ] User can switch floor and draw methods.
- [ ] Seasonal bands, floor lines, and projection lines can be toggled.
- [ ] Historical and projection regions are visually distinct.
- [ ] Tooltip includes value, date, source, freshness, and calculation basis.

### 29.4 Scenario Lab

- [ ] All required scenario inputs exist.
- [ ] Presets can be applied and reset.
- [ ] Scenario output cards show baseline, scenario, and difference.
- [ ] Sensitivity matrix is implemented.
- [ ] Scenario outputs are labeled `SCENARIO` and caveated.

### 29.5 Balance and flows

- [ ] Waterfall explains reported and implied balance modes.
- [ ] Residual is visible when material.
- [ ] Imports, exports, net imports, refinery inputs, utilization, and product supplied are visible.
- [ ] Product stress caveat is visible when refinery cuts are discussed.

### 29.6 SPR

- [ ] SPR total and week-over-week change are visible.
- [ ] Site/quality data is separated from EIA total and freshness-labeled.
- [ ] Sweet/sour caveat is visible if composition is shown.

### 29.7 API/EIA

- [ ] Preview values are labeled `PREVIEW`.
- [ ] Official values are labeled `OFFICIAL`.
- [ ] Superseded previews are marked after EIA release.
- [ ] Accuracy history is visible when historical comparisons exist.

### 29.8 Hormuz and market

- [ ] Chokepoint panel shows baseline deviation and AIS caveat.
- [ ] User can apply Hormuz signal to scenario.
- [ ] Market panel displays prices/spreads and confirmation state.
- [ ] Market source failure degrades gracefully.

### 29.9 Utilities

- [ ] Data Explorer can export CSV and show provenance.
- [ ] Source Status shows source freshness and job history.
- [ ] Assumptions page shows floors, scenarios, alerts, units, and display settings.
- [ ] Methodology page explains caveats, formulas, and glossary terms.
- [ ] Export/share modal supports share link, CSV, JSON, and image export where implemented.

---

## 30. Final implementation guidance for Codex

1. Build the UI as a component system first, then assemble screens.
2. Treat the root dashboard as a scrollable one-page command center.
3. Keep the main stress chart and Scenario Lab as the highest-priority interactions.
4. Never show a metric without source confidence and freshness context.
5. Never treat scenario outputs as official data.
6. Never hide the stress-floor caveat entirely; it must be accessible near floor controls.
7. Make optional sources visibly optional and failure-tolerant.
8. Make every important chart exportable or at least reproducible through CSV/JSON state.
9. Prioritize clarity over decorative design.
10. Use responsive layouts so the dashboard remains useful on laptop, tablet, and mobile.
