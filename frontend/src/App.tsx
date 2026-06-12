import {
  Activity,
  AlertTriangle,
  Bell,
  Database,
  Download,
  Gauge,
  Menu,
  Plane,
  RotateCcw,
  Share2,
  ShieldAlert,
  TrendingDown,
  Waves
} from "lucide-react";
import ReactECharts from "echarts-for-react";
import { useEffect, useMemo, useState } from "react";
import { fetchDashboardData } from "./api/dashboard";
import type { AlertSummary, DashboardData, KpiSummary, StressChartSeries } from "./api/types";
import { ConfidenceBadge } from "./components/ConfidenceBadge";
import { DataFreshnessBanner } from "./components/DataFreshnessBanner";
import { KpiCard } from "./components/KpiCard";
import { StressChart } from "./components/StressChart";
import { InfoButton } from "./components/ui/InfoButton";
import { buildInsights } from "./lib/insights";
import { baseScenario, runScenario, type ScenarioInput } from "./lib/scenario";
import {
  drawRate,
  formatWeeks,
  selectedFloor,
  severityForKpi,
  severityForScore,
  stressScore,
  weeksToFloor,
  type DrawMethod,
  type FloorMode,
  type Severity
} from "./lib/stress";
import { formatSignedValue, formatValue } from "./utils/formatting";

const coreMetricIds = [
  "spr_crude_stocks",
  "commercial_crude_ex_spr",
  "total_crude_including_spr",
  "cushing_crude_stocks",
  "gasoline_stocks",
  "distillate_stocks"
];

const regionalCrudeMetricIds = [
  "commercial_crude_ex_spr_padd1",
  "commercial_crude_ex_spr_padd2",
  "commercial_crude_ex_spr_padd3",
  "commercial_crude_ex_spr_padd4",
  "commercial_crude_ex_spr_padd5"
];

const navItems = [
  ["overview", "Overview"],
  ["stress", "Tank Bottom"],
  ["scenario", "Scenario Lab"],
  ["balance", "Balance"],
  ["capacity", "Capacity"],
  ["regional", "Regions"],
  ["flows", "Flows"],
  ["spr", "SPR"],
  ["hormuz", "Hormuz"],
  ["market", "Market"],
  ["alerts", "Alerts"],
  ["data", "Data"]
];

const sourceRows = [
  {
    publisher: "U.S. Energy Information Administration",
    source: "EIA Open Data API",
    data: "Weekly U.S. petroleum inventory, PADD-level commercial crude stocks, flow, refinery, and SPR series.",
    cadence: "Published weekly for the petroleum series used here; checked by this tool four times daily."
  },
  {
    publisher: "U.S. Energy Information Administration",
    source: "EIA Weekly Petroleum Status Report / PADD stock series",
    data: "Regional commercial crude inventories for PADD 1 East Coast, PADD 2 Midwest, PADD 3 Gulf Coast, PADD 4 Rocky Mountain, and PADD 5 West Coast.",
    cadence: "Published weekly; checked by this tool four times daily through EIA Open Data series."
  },
  {
    publisher: "U.S. Energy Information Administration",
    source: "Working and Net Available Shell Storage Capacity",
    data: "Static March 2024 crude oil working capacity baseline for the United States, PADD regions, and Cushing, used for capacity-adjusted utilization context.",
    cadence: "Latest available release is March 2024; EIA discontinued the report after that release."
  },
  {
    publisher: "Federal Reserve Bank of St. Louis",
    source: "FRED API",
    data: "WTI and Brent spot crude price series used as market confirmation context.",
    cadence: "Published as daily market series; checked by this tool four times daily when a FRED key is configured."
  }
];

function currentPage(): "dashboard" | "about" {
  return window.location.pathname.endsWith("/about") ? "about" : "dashboard";
}

function runwaySeverity(days: number | null, percentile: number | undefined): Severity {
  if (days !== null && days <= 30) return "CRITICAL";
  if ((days !== null && days <= 90) || (percentile !== undefined && percentile <= 10)) return "WARNING";
  if ((days !== null && days <= 180) || (percentile !== undefined && percentile <= 25)) return "WATCH";
  return "NORMAL";
}

function formatDays(days: number | null): string {
  if (days === null) return "No breach projected";
  if (days <= 0) return "At low-water mark";
  if (days < 1) return "<1 day";
  return `${Math.round(days)} days`;
}

function formatPercent(value: number | null | undefined): string {
  return value === null || value === undefined ? "Unavailable" : `${value.toFixed(1)}%`;
}

function formatMmbbl(value: number | null | undefined): string {
  return value === null || value === undefined ? "Unavailable" : `${value.toFixed(1)} MMbbl`;
}

function modernLowWaterMark(series: StressChartSeries | undefined): number | null {
  if (!series || series.points.length === 0) return null;
  const modernWindow = series.points.slice(-520);
  const values = modernWindow.map((point) => point.value).filter(Number.isFinite);
  if (values.length === 0) return null;
  return Math.min(...values);
}

function apiErrorMessage(message: string): string {
  if (message.includes("500") || message.includes("Failed to fetch") || message.includes("API request failed")) {
    return "FastAPI is not reachable. Start it with scripts/run_api.sh, or run scripts/run_dev.sh from the repository root.";
  }
  return message;
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function floorLabel(kpi: KpiSummary): string {
  if (kpi.unit !== "MMbbl") return "Operational metric";
  if (kpi.weeks_to_floor === null) return "No breach projected";
  if (kpi.weeks_to_floor === 0) return "At or below selected floor";
  return `${kpi.weeks_to_floor.toFixed(1)} weeks to floor`;
}

function severityClass(severity: Severity | string) {
  return severity.toLowerCase();
}

function topWeeklyMove(kpis: KpiSummary[]) {
  return [...kpis].sort((a, b) => Math.abs(b.wow_change) - Math.abs(a.wow_change))[0];
}

function missingCopy(title: string, detail: string) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <p>{detail}</p>
    </div>
  );
}

function marketStatusLabel(status: string): string {
  if (status === "disabled_or_missing") {
    return "Market feed not configured";
  }
  if (status === "fresh") {
    return "Fresh";
  }
  if (status === "stale") {
    return "Stale";
  }
  return "Unavailable";
}

export function App() {
  const [page, setPage] = useState<"dashboard" | "about">(currentPage);
  const [dashboardMode, setDashboardMode] = useState<"simple" | "advanced">("simple");
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMetricId, setSelectedMetricId] = useState("commercial_crude_ex_spr");
  const [timeRange, setTimeRange] = useState("10Y");
  const [floorMode, setFloorMode] = useState<FloorMode>("p05");
  const [customFloor, setCustomFloor] = useState<number | null>(null);
  const [drawMethod, setDrawMethod] = useState<DrawMethod>("four_week");
  const [showFloor, setShowFloor] = useState(true);
  const [showProjection, setShowProjection] = useState(true);
  const [scenarioInput, setScenarioInput] = useState<ScenarioInput>(baseScenario);
  const [activeDrawer, setActiveDrawer] = useState<"data" | "methodology" | "metric" | null>(null);
  const [infoTopic, setInfoTopic] = useState<string | null>(null);
  const [showAllAlerts, setShowAllAlerts] = useState(false);

  useEffect(() => {
    const onPopState = () => setPage(currentPage());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((data) => {
        if (!active) return;
        setDashboardData(data);
        setSelectedMetricId(data.stressChart.default_metric_id || data.kpis.kpis[0]?.metric_id || "commercial_crude_ex_spr");
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : "Dashboard data could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const kpis = dashboardData?.kpis.kpis ?? [];
  const stressSeries = dashboardData?.stressChart.series ?? [];
  const stressMetricIds = useMemo(() => new Set(stressSeries.map((series) => series.metric_id)), [stressSeries]);
  const selectedKpi = kpis.find((kpi) => kpi.metric_id === selectedMetricId);
  const selectedSeries = stressSeries.find((series) => series.metric_id === selectedMetricId);
  const coreKpis = coreMetricIds.map((id) => kpis.find((kpi) => kpi.metric_id === id)).filter((kpi): kpi is KpiSummary => Boolean(kpi));
  const regionalCrudeKpis = regionalCrudeMetricIds.map((id) => kpis.find((kpi) => kpi.metric_id === id)).filter((kpi): kpi is KpiSummary => Boolean(kpi));
  const flowKpis = kpis.filter((kpi) => kpi.group !== "inventory" && !coreMetricIds.includes(kpi.metric_id) && !regionalCrudeMetricIds.includes(kpi.metric_id));
  const totalCrude = kpis.find((kpi) => kpi.metric_id === "total_crude_including_spr");
  const totalPetroleum = kpis.find((kpi) => kpi.metric_id === "total_petroleum_including_spr");
  const cushion = totalCrude ?? totalPetroleum;
  const closestFloor = [...coreKpis]
    .filter((kpi) => kpi.weeks_to_floor !== null)
    .sort((a, b) => (a.weeks_to_floor ?? Number.POSITIVE_INFINITY) - (b.weeks_to_floor ?? Number.POSITIVE_INFINITY))[0];
  const weeklyMove = topWeeklyMove(coreKpis);
  const score = stressScore(coreKpis);
  const regime = severityForScore(score);
  const insights = buildInsights(kpis);
  const scenario = runScenario(kpis, scenarioInput);
  const activeAlerts = dashboardData?.alerts.alerts ?? [];
  const groupedAlerts = {
    critical: activeAlerts.filter((alert) => alert.severity === "critical"),
    warning: activeAlerts.filter((alert) => alert.severity === "warning"),
    watch: activeAlerts.filter((alert) => alert.severity === "watch"),
    info: activeAlerts.filter((alert) => alert.severity === "info")
  };
  const selectedFloorValue = selectedFloor(selectedSeries, floorMode, customFloor);
  const selectedDrawRate = drawRate(selectedKpi, drawMethod);
  const selectedWeeks = weeksToFloor(selectedKpi?.value ?? null, selectedFloorValue, selectedDrawRate);

  function viewInChart(metricId: string) {
    if (!stressMetricIds.has(metricId)) return;
    setSelectedMetricId(metricId);
    scrollToSection("stress");
  }

  function updateScenario<K extends keyof ScenarioInput>(key: K, value: ScenarioInput[K]) {
    setScenarioInput((current) => ({ ...current, [key]: value }));
  }

  function setPreset(preset: "base" | "mild" | "severe" | "closure") {
    const presets: Record<typeof preset, ScenarioInput> = {
      base: baseScenario,
      mild: { ...baseScenario, hormuzDisruptionPct: 20, durationWeeks: 6, importLossMbd: 0.5, sprReleaseMbd: 0.3 },
      severe: { ...baseScenario, hormuzDisruptionPct: 55, durationWeeks: 10, importLossMbd: 1.5, sprReleaseMbd: 1.0, exportReductionPct: 15 },
      closure: { ...baseScenario, hormuzDisruptionPct: 100, durationWeeks: 12, importLossMbd: 3.0, sprReleaseMbd: 2.0, exportReductionPct: 25, refineryRunCutPct: 8 }
    };
    setScenarioInput(presets[preset]);
  }

  function navigate(nextPage: "dashboard" | "about") {
    const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
    const nextPath = nextPage === "about" ? `${base}about` : base;
    window.history.pushState(null, "", nextPath);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <p className="eyebrow">Tank Bottom Monitor</p>
          <h1>U.S. Oil Buffer Stress Monitor</h1>
        </div>
        <nav className="section-nav" aria-label="Page sections">
          {page === "dashboard" ? (
            <>
              <button className={dashboardMode === "simple" ? "active" : ""} type="button" onClick={() => setDashboardMode("simple")}>
                Simple
              </button>
              <button className={dashboardMode === "advanced" ? "active" : ""} type="button" onClick={() => setDashboardMode("advanced")}>
                Advanced
              </button>
            </>
          ) : null}
          {page === "dashboard" && dashboardMode === "advanced"
            ? navItems.map(([id, label]) => (
                <button key={id} type="button" onClick={() => scrollToSection(id)}>
                  {label}
                </button>
              ))
            : null}
          <button type="button" onClick={() => navigate(page === "about" ? "dashboard" : "about")}>
            {page === "about" ? "Dashboard" : "About Us"}
          </button>
        </nav>
        {page === "dashboard" ? (
          <div className="topbar-actions" aria-label="Dashboard actions">
            <button className="status-pill button-pill" type="button" onClick={() => setActiveDrawer("data")}>
              EIA {dashboardData?.status.latest_eia_report_week_end ?? "loading"}
            </button>
            <button aria-label="Open alerts" onClick={() => scrollToSection("alerts")}>
              <Bell size={18} />
            </button>
            <button aria-label="Open methodology" onClick={() => setActiveDrawer("methodology")}>
              <Database size={18} />
            </button>
            <button aria-label="Share dashboard">
              <Share2 size={18} />
            </button>
            <button aria-label="Export dashboard">
              <Download size={18} />
            </button>
          </div>
        ) : (
          <div />
        )}
      </header>

      {page === "dashboard" ? <DataFreshnessBanner status={dashboardData?.status ?? null} onDetails={() => setActiveDrawer("data")} /> : null}

      <main>
        {page === "about" ? <AboutPage onBack={() => navigate("dashboard")} /> : null}

        {page === "dashboard" && isLoading ? <div className="panel state-panel">Loading local dashboard files from FastAPI...</div> : null}
        {page === "dashboard" && error ? (
            <div className="panel state-panel error-state">
              <strong>Dashboard data unavailable</strong>
              <p>{apiErrorMessage(error)}</p>
            </div>
          ) : null}

        {page === "dashboard" && !error && dashboardData ? (
          <>
            {dashboardMode === "simple" ? (
              <SimpleDashboard data={dashboardData} onAdvanced={() => setDashboardMode("advanced")} />
            ) : (
              <>
                <section className="cockpit" id="overview">
              <article className={`hero-card severity-${severityClass(regime)}`}>
                <p className="eyebrow">Oil Buffer Stress</p>
                <div className="hero-regime">
                  <strong>{regime}</strong>
                  <span>{score}/100</span>
                </div>
                <div className="severity-meter">
                  <span style={{ width: `${score}%` }} />
                </div>
                <p>
                  Strongest driver:{" "}
                  {closestFloor ? `${closestFloor.label} at ${formatWeeks(closestFloor.weeks_to_floor)}` : "No floor pressure detected"}
                </p>
              </article>

              <article className="cockpit-card">
                <p className="eyebrow">National Crude Cushion</p>
                <strong>{cushion ? formatValue(cushion.value, cushion.unit) : "Unavailable"}</strong>
                <span>{cushion ? `${formatSignedValue(cushion.wow_change, cushion.wow_change_unit)} WoW` : "Awaiting data"}</span>
                <small>{cushion ? `${cushion.historical_percentile.toFixed(1)}th historical percentile` : "No source"}</small>
              </article>

              <article className="cockpit-card warning-card">
                <p className="eyebrow">Closest Stress Floor</p>
                <strong>{closestFloor?.label ?? "Unavailable"}</strong>
                <span>{closestFloor ? floorLabel(closestFloor) : "Insufficient data"}</span>
                <small>
                  {closestFloor
                    ? `${formatValue(closestFloor.value, closestFloor.unit)} vs floor ${formatValue(closestFloor.selected_floor_value, closestFloor.unit)}`
                    : "No inventory floor selected"}
                </small>
              </article>

              <article className="cockpit-card">
                <p className="eyebrow">What Changed This Week</p>
                <strong>{weeklyMove?.label ?? "Unavailable"}</strong>
                <span>{weeklyMove ? `${formatSignedValue(weeklyMove.wow_change, weeklyMove.wow_change_unit)} latest move` : "No weekly change"}</span>
                <small>{weeklyMove ? `${weeklyMove.latest_report_week_end} official EIA week` : "Balance explanation unavailable"}</small>
              </article>

              <article className="scenario-shortcut">
                <p className="eyebrow">Quick Scenario</p>
                <label>
                  Hormuz disruption
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={scenarioInput.hormuzDisruptionPct}
                    onChange={(event) => updateScenario("hormuzDisruptionPct", Number(event.target.value))}
                  />
                  <span>{scenarioInput.hormuzDisruptionPct}%</span>
                </label>
                <label>
                  SPR release
                  <input
                    type="range"
                    min="0"
                    max="4.4"
                    step="0.1"
                    value={scenarioInput.sprReleaseMbd}
                    onChange={(event) => updateScenario("sprReleaseMbd", Number(event.target.value))}
                  />
                  <span>{scenarioInput.sprReleaseMbd.toFixed(1)} mb/d</span>
                </label>
                <button type="button" onClick={() => scrollToSection("scenario")}>
                  Open Scenario Lab
                </button>
              </article>

              <div className="insight-strip">
                {insights.map((insight) => (
                  <p key={insight}>{insight}</p>
                ))}
              </div>
            </section>

            <section className="panel" id="kpis">
              <SectionHeading
                eyebrow="Critical inventories"
                title="Core Oil Cushions"
                infoTitle="Core inventory cards"
                infoOpen={infoTopic === "kpis"}
                onInfoOpen={() => setInfoTopic("kpis")}
                onInfoClose={() => setInfoTopic(null)}
              >
                <p>
                  These cards summarize the main official EIA inventory pools. Click an inventory card to focus the tank-bottom chart.
                </p>
                <ul>
                  <li>Sources: EIA Open Data petroleum series.</li>
                  <li>Values are normalized to MMbbl for stocks.</li>
                  <li>Weeks-to-floor uses the current selected floor and draw-rate logic.</li>
                </ul>
              </SectionHeading>
              <div className="kpi-grid compact">
                {coreKpis.map((kpi) => (
                  <KpiCard
                    key={kpi.metric_id}
                    metricId={kpi.metric_id}
                    title={kpi.label}
                    value={kpi.value}
                    unit={kpi.unit}
                    change={kpi.wow_change}
                    changeUnit={kpi.wow_change_unit}
                    fourWeekAverageChange={kpi.four_week_avg_change}
                    percentile={`${kpi.historical_percentile.toFixed(1)}th pct`}
                    floor={floorLabel(kpi)}
                    floorValue={kpi.selected_floor_value}
                    confidence={kpi.source_confidence}
                    freshness={kpi.source_freshness}
                    latestReportWeekEnd={kpi.latest_report_week_end}
                    isSelected={selectedMetricId === kpi.metric_id}
                    canViewInStressChart={stressMetricIds.has(kpi.metric_id)}
                    severity={severityForKpi(kpi)}
                    sparkline={stressSeries.find((series) => series.metric_id === kpi.metric_id)?.points ?? []}
                    onViewInStressChart={viewInChart}
                    onOpenDetail={(metricId) => {
                      setSelectedMetricId(metricId);
                      setActiveDrawer("metric");
                    }}
                  />
                ))}
              </div>
            </section>

            <section className="panel chart-panel" id="stress">
              <SectionHeading
                eyebrow="Race to Tank Bottom"
                title={selectedKpi?.label ?? "Stress Chart"}
                infoTitle="Race to Tank Bottom chart"
                infoOpen={infoTopic === "stress"}
                onInfoOpen={() => setInfoTopic("stress")}
                onInfoClose={() => setInfoTopic(null)}
              >
                <p>
                  This chart compares official inventory levels with a selected stress-floor proxy and a draw-rate projection. Projection lines are not forecasts.
                </p>
                <ul>
                  <li>Sources: EIA Open Data inventory series.</li>
                  <li>Derived values: percentile floors, draw rates, and projected breach timing.</li>
                  <li>Scenario overlay is generated from user assumptions in Scenario Lab.</li>
                </ul>
              </SectionHeading>

              <div className="control-surface">
                <div className="segmented">
                  {stressSeries.map((series) => (
                    <button
                      key={series.metric_id}
                      className={selectedMetricId === series.metric_id ? "active" : ""}
                      type="button"
                      onClick={() => setSelectedMetricId(series.metric_id)}
                    >
                      {shortMetricName(series.label)}
                    </button>
                  ))}
                </div>
                <ControlGroup label="Range">
                  {["6M", "1Y", "3Y", "5Y", "10Y", "Max"].map((range) => (
                    <button className={timeRange === range ? "active" : ""} key={range} type="button" onClick={() => setTimeRange(range)}>
                      {range}
                    </button>
                  ))}
                </ControlGroup>
                <ControlGroup label="Floor">
                  {[
                    ["historical_low", "Low"],
                    ["p05", "5th"],
                    ["p10", "10th"],
                    ["custom", "Custom"]
                  ].map(([mode, label]) => (
                    <button className={floorMode === mode ? "active" : ""} key={mode} type="button" onClick={() => setFloorMode(mode as FloorMode)}>
                      {label}
                    </button>
                  ))}
                  {floorMode === "custom" ? (
                    <input
                      className="compact-input"
                      type="number"
                      value={customFloor ?? ""}
                      placeholder="Floor"
                      onChange={(event) => setCustomFloor(event.target.value ? Number(event.target.value) : null)}
                    />
                  ) : null}
                </ControlGroup>
                <ControlGroup label="Draw rate">
                  {[
                    ["last_week", "1w"],
                    ["four_week", "4w"],
                    ["eight_week", "8w"],
                    ["thirteen_week", "13w"],
                    ["scenario", "Scenario"]
                  ].map(([method, label]) => (
                    <button className={drawMethod === method ? "active" : ""} key={method} type="button" onClick={() => setDrawMethod(method as DrawMethod)}>
                      {label}
                    </button>
                  ))}
                </ControlGroup>
                <label className="toggle-row">
                  <input type="checkbox" checked={showFloor} onChange={(event) => setShowFloor(event.target.checked)} />
                  Floor
                </label>
                <label className="toggle-row">
                  <input type="checkbox" checked={showProjection} onChange={(event) => setShowProjection(event.target.checked)} />
                  Projection
                </label>
              </div>

              <StressChart
                data={dashboardData.stressChart}
                selectedMetricId={selectedMetricId}
                selectedKpi={selectedKpi}
                floorMode={floorMode}
                customFloor={customFloor}
                drawMethod={drawMethod}
                timeRange={timeRange}
                showFloor={showFloor}
                showProjection={showProjection}
              />
              <p className="chart-summary">
                {selectedKpi && selectedFloorValue !== null
                  ? `${selectedKpi.label} is ${formatValue(selectedKpi.value, selectedKpi.unit)}, ${(selectedKpi.value - selectedFloorValue).toFixed(
                      1
                    )} ${selectedKpi.unit} above the selected floor of ${formatValue(selectedFloorValue, selectedKpi.unit)}. ${formatWeeks(selectedWeeks)} under the selected draw-rate window.`
                  : "Select an inventory metric to calculate distance to floor."}
              </p>
            </section>

            <ScenarioLab
              input={scenarioInput}
              result={scenario}
              onChange={updateScenario}
              onPreset={setPreset}
              onApply={() => {
                setDrawMethod("scenario");
                scrollToSection("stress");
              }}
            />

            <BalanceExplainer data={dashboardData} selectedMetricId={selectedMetricId} />
            <CapacityPanel data={dashboardData} />
            <RegionalCrudePanel kpis={regionalCrudeKpis} onViewMetric={viewInChart} />
            <FlowDashboard kpis={flowKpis} />
            <SprPanel kpis={kpis} />
            <HormuzMonitor status={dashboardData.hormuz.status} />
            <MarketConfirmation data={dashboardData} />
            <AlertCenter alerts={activeAlerts} showAll={showAllAlerts} onToggleAll={() => setShowAllAlerts((value) => !value)} onViewMetric={viewInChart} />
            <footer className="methodology-footer" id="data">
              <button type="button" onClick={() => setActiveDrawer("data")}>
                Data status
              </button>
              <button type="button" onClick={() => setActiveDrawer("methodology")}>
                Methodology & caveats
              </button>
            </footer>
              </>
            )}
            <SiteFooter />
          </>
        ) : null}
      </main>

      {activeDrawer ? (
        <Drawer title={drawerTitle(activeDrawer)} onClose={() => setActiveDrawer(null)}>
          {activeDrawer === "data" && dashboardData ? <DataStatusContent data={dashboardData} /> : null}
          {activeDrawer === "methodology" ? <MethodologyContent /> : null}
          {activeDrawer === "metric" && selectedKpi ? <MetricDetailContent kpi={selectedKpi} series={selectedSeries} onUseInChart={() => viewInChart(selectedKpi.metric_id)} /> : null}
        </Drawer>
      ) : null}
    </div>
  );
}

function AboutPage({ onBack }: { onBack: () => void }) {
  return (
    <section className="panel about-page">
      <div className="about-hero">
        <p className="eyebrow">About Us</p>
        <h2>Built To Track U.S. Oil Buffer Stress</h2>
        <p>
          The U.S. Oil Buffer Stress Monitor was developed by Michael Puscar to make it easier to understand how much usable petroleum inventory cushion the United States has, how quickly that cushion is changing, and when key stockpiles begin approaching historically stressed operating levels.
        </p>
        <p>
          The tool combines official weekly petroleum data with market price context, then turns those inputs into a dashboard focused on inventory pressure, draw rates, stress floors, and scenario analysis. It is meant to clarify the data, not to predict prices or replace source reports.
        </p>
        <button className="primary-action" type="button" onClick={onBack}>
          Back to dashboard
        </button>
      </div>

      <div className="sources-section">
        <p className="eyebrow">Sources</p>
        <h3>Who, What, When</h3>
        <div className="source-table" role="table" aria-label="Data sources">
          <div className="source-row source-header" role="row">
            <span role="columnheader">Who</span>
            <span role="columnheader">What</span>
            <span role="columnheader">When</span>
          </div>
          {sourceRows.map((row) => (
            <div className="source-row" role="row" key={row.source}>
              <span role="cell">
                <strong>{row.publisher}</strong>
                <small>{row.source}</small>
              </span>
              <span role="cell">{row.data}</span>
              <span role="cell">{row.cadence}</span>
            </div>
          ))}
        </div>
      </div>
      <SiteFooter />
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>This product uses official EIA petroleum data plus FRED market price data, refreshed by our tool four times daily.</p>
      <p>
        (c) Puscar Buritica Family Office LLC 2026. All Rights Reserved.{" "}
        <a href="https://twitter.com/michaelapuscar" target="_blank" rel="noreferrer">
          @michaelapuscar
        </a>
      </p>
    </footer>
  );
}

function SimpleDashboard({ data, onAdvanced }: { data: DashboardData; onAdvanced: () => void }) {
  const [timeRange, setTimeRange] = useState("5Y");
  const kpis = data.kpis.kpis;
  const seriesById = new Map(data.stressChart.series.map((series) => [series.metric_id, series]));
  const primary = kpis.find((kpi) => kpi.metric_id === "commercial_crude_ex_spr");
  const primarySeries = seriesById.get("commercial_crude_ex_spr");
  const floor = modernLowWaterMark(primarySeries);
  const draw = drawRate(primary, "four_week");
  const weeks = weeksToFloor(primary?.value ?? null, floor, draw);
  const days = weeks === null ? null : weeks * 7;
  const severity = runwaySeverity(days, primary?.historical_percentile);
  const buffer = primary && floor !== null ? primary.value - floor : null;
  const contextIds = ["commercial_crude_ex_spr", "cushing_crude_stocks", "total_crude_including_spr", "spr_crude_stocks"];
  const regionalKpis = regionalCrudeMetricIds.map((id) => kpis.find((kpi) => kpi.metric_id === id)).filter((kpi): kpi is KpiSummary => Boolean(kpi));
  const nationalCapacity = data.capacityUtilization.items.find((item) => item.region_id === "us");

  return (
    <section className="simple-dashboard" id="overview">
      <div className={`simple-hero severity-${severityClass(severity)}`}>
        <div className="simple-hero-copy">
          <p className="eyebrow">Simple Mode</p>
          <h2>U.S. Oil Buffer Status: {severity}</h2>
          <p>
            This view focuses on market-facing commercial crude inventories, recent draw rates, and distance to the modern low-water mark.
          </p>
        </div>
        <div className="runway-gauge">
          <Plane size={32} />
          <span>Days to modern low-water mark</span>
          <strong>{formatDays(days)}</strong>
          <small>{primary ? `${primary.label}, 4-week draw rate` : "Commercial crude data unavailable"}</small>
        </div>
        <div className="pressure-window">
          <span>Working capacity utilization</span>
          <strong>{formatPercent(nationalCapacity?.utilization_pct)}</strong>
          <small>
            {nationalCapacity
              ? `${formatMmbbl(nationalCapacity.spare_working_capacity_mmbbl)} spare working capacity, baseline ${nationalCapacity.capacity_as_of_date}`
              : "Capacity baseline pending"}
          </small>
        </div>
      </div>

      <div className="simple-chart-panel panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Main Signal</p>
            <h2>Commercial Crude Excluding SPR vs Modern Low-Water Mark</h2>
          </div>
          <div className="segmented">
            {["6M", "1Y", "3Y", "5Y", "10Y"].map((range) => (
              <button className={timeRange === range ? "active" : ""} key={range} type="button" onClick={() => setTimeRange(range)}>
                {range}
              </button>
            ))}
          </div>
        </div>
        {primary && primarySeries ? (
          <>
            <SimpleRunwayChart kpi={primary} series={primarySeries} timeRange={timeRange} floor={floor} draw={draw} />
            <p className="simple-explainer">
              {buffer !== null
                ? `${primary.label} is ${formatValue(primary.value, primary.unit)}, ${buffer.toFixed(1)} ${primary.unit} above the modern low-water mark. At the recent 4-week draw rate, that implies ${formatDays(days).toLowerCase()} to that level. This is not physical tank bottom.`
                : "Commercial crude data is unavailable in the current local dataset."}
            </p>
            <p className="simple-caveat">
              Modern low-water mark means the lowest commercial crude ex-SPR observation in the available modern chart history. It does not represent physical tank bottoms, regional minimum operating inventories, crude-quality constraints, or refinery logistics limits.
            </p>
          </>
        ) : (
          missingCopy("Commercial crude data unavailable", "The simple dashboard needs the commercial crude ex-SPR series.")
        )}
      </div>

      <div className="simple-context-grid">
        {contextIds.map((metricId) => (
          <SimpleContextCard key={metricId} kpi={kpis.find((kpi) => kpi.metric_id === metricId)} series={seriesById.get(metricId)} />
        ))}
      </div>

      <SimpleCapacityPanel data={data} />

      <div className="panel simple-regional-panel">
        <div>
          <p className="eyebrow">Regional Crude Cushion</p>
          <h2>PADD Commercial Crude Stocks</h2>
        </div>
        <div className="simple-region-grid">
          {regionalKpis.length === 0
            ? missingCopy("Regional EIA data pending", "Run the data pipeline after deploying release 0.2 to populate PADD-level crude stock series.")
            : regionalKpis.map((kpi) => <RegionalStockCard key={kpi.metric_id} kpi={kpi} onViewMetric={undefined} />)}
        </div>
      </div>

      <div className="panel simple-note">
        <div>
          <p className="eyebrow">How To Read This</p>
          <h2>Runway, Not Certainty</h2>
        </div>
        <p>
          The simple estimate extends the latest 4-week commercial crude draw rate toward the modern low-water mark. It is not a physical tank-bottom estimate. If inventories build instead of draw, no low-water retest is projected. Oil prices can react before or after physical stress appears, so the pressure window is a risk signal rather than a prediction.
        </p>
        <button className="secondary-action" type="button" onClick={onAdvanced}>
          Open Advanced Dashboard
        </button>
      </div>
    </section>
  );
}

function SimpleRunwayChart({
  kpi,
  series,
  timeRange,
  floor,
  draw
}: {
  kpi: KpiSummary;
  series: StressChartSeries;
  timeRange: string;
  floor: number | null;
  draw: number | null;
}) {
  const rangeCount =
    timeRange === "6M" ? 26 : timeRange === "1Y" ? 52 : timeRange === "3Y" ? 156 : timeRange === "5Y" ? 260 : 520;
  const historicalPoints = series.points.slice(-rangeCount);
  const projectionPoints =
    draw !== null
      ? Array.from({ length: 26 }, (_, index) => ({
          period_end: `+${index + 1}w`,
          value: Math.max(0, kpi.value - draw * (index + 1))
        }))
      : [];
  const xLabels = [...historicalPoints.map((point) => point.period_end), ...projectionPoints.map((point) => point.period_end)];
  const visibleValues = [
    ...historicalPoints.map((point) => point.value),
    ...projectionPoints.map((point) => point.value),
    ...(floor !== null ? [floor] : [])
  ].filter(Number.isFinite);
  const minValue = visibleValues.length ? Math.min(...visibleValues) : 0;
  const maxValue = visibleValues.length ? Math.max(...visibleValues) : 1;
  const yPadding = Math.max(10, (maxValue - minValue) * 0.15);
  const yMin = Math.max(0, Math.floor((minValue - yPadding) / 10) * 10);
  const yMax = Math.ceil((maxValue + yPadding) / 10) * 10;
  const option = {
    backgroundColor: "transparent",
    color: ["#58a6ff", "#ff9f7a"],
    tooltip: { trigger: "axis", axisPointer: { type: "cross" } },
    grid: { left: 54, right: 92, top: 34, bottom: 42 },
    xAxis: {
      type: "category",
      boundaryGap: false,
      axisLine: { lineStyle: { color: "#3a4a60" } },
      axisLabel: { color: "#aeb8c7" },
      data: xLabels
    },
    yAxis: {
      type: "value",
      name: kpi.unit,
      min: yMin,
      max: yMax,
      scale: true,
      nameTextStyle: { color: "#aeb8c7" },
      axisLabel: { color: "#aeb8c7" },
      splitLine: { lineStyle: { color: "#263244" } }
    },
    series: [
      {
        name: "Commercial crude ex-SPR",
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 4,
        data: [...historicalPoints.map((point) => point.value), ...projectionPoints.map(() => null)],
        markLine:
          floor !== null
            ? {
                symbol: "none",
                lineStyle: { type: "dashed", color: "#ffcc66" },
                label: { color: "#ffcc66", formatter: "Modern low-water mark" },
                data: [{ yAxis: floor }]
              }
            : undefined,
        markPoint: {
          symbol: "path://M2,12 L34,2 L23,17 L28,32 L16,21 L7,26 L12,17 Z",
          symbolSize: 28,
          symbolRotate: 35,
          itemStyle: { color: "#ffcc66", borderColor: "#071018", borderWidth: 1 },
          label: { formatter: "Now", color: "#f5f7fb", position: "top" },
          data: historicalPoints.length > 0 ? [{ coord: [historicalPoints.length - 1, kpi.value] }] : []
        }
      },
      ...(projectionPoints.length > 0
        ? [
            {
              name: "Projected path",
              type: "line",
              smooth: true,
              symbol: "none",
              lineStyle: { type: "dashed", color: "#ff9f7a" },
              data: [...historicalPoints.map(() => null), ...projectionPoints.map((point) => point.value)]
            }
          ]
        : [])
    ]
  };

  return <ReactECharts option={option} notMerge lazyUpdate style={{ height: "390px", width: "100%" }} />;
}

function SimpleContextCard({ kpi, series }: { kpi: KpiSummary | undefined; series: StressChartSeries | undefined }) {
  if (!kpi) {
    return missingCopy("Metric unavailable", "This context metric is missing from the current local dataset.");
  }
  const floor = modernLowWaterMark(series);
  const draw = drawRate(kpi, "four_week");
  const weeks = weeksToFloor(kpi.value, floor, draw);
  const days = weeks === null ? null : weeks * 7;
  const severity = runwaySeverity(days, kpi.historical_percentile);
  return (
    <article className={`simple-context-card severity-${severityClass(severity)}`}>
      <span>{kpi.label}</span>
      <strong>{formatDays(days)}</strong>
      <small>{formatValue(kpi.value, kpi.unit)} · {kpi.historical_percentile.toFixed(1)}th pct</small>
    </article>
  );
}

function SimpleCapacityPanel({ data }: { data: DashboardData }) {
  const items = data.capacityUtilization.items;
  const national = items.find((item) => item.region_id === "us");
  const cushing = items.find((item) => item.region_id === "cushing");
  const tightest = [...items]
    .filter((item) => item.utilization_pct !== null)
    .sort((a, b) => (b.utilization_pct ?? 0) - (a.utilization_pct ?? 0))[0];
  return (
    <div className="panel simple-capacity-panel">
      <div>
        <p className="eyebrow">Capacity-Adjusted View</p>
        <h2>Commercial Crude vs Working Storage Capacity</h2>
      </div>
      <div className="capacity-summary-grid">
        <CapacityStat label="U.S. utilization" value={formatPercent(national?.utilization_pct)} detail={`${formatMmbbl(national?.spare_working_capacity_mmbbl)} spare`} />
        <CapacityStat label="Cushing utilization" value={formatPercent(cushing?.utilization_pct)} detail={`${formatMmbbl(cushing?.spare_working_capacity_mmbbl)} spare`} />
        <CapacityStat label="Tightest region" value={tightest?.label ?? "Unavailable"} detail={tightest ? `${formatPercent(tightest.utilization_pct)} utilized` : "Capacity baseline pending"} />
      </div>
      <p className="simple-caveat">
        Capacity utilization is based on EIA's latest available March 2024 working-capacity baseline. It helps show how full the system is, but it still does not directly measure physical tank bottoms or minimum operating inventory.
      </p>
    </div>
  );
}

function CapacityStat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="capacity-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function shortMetricName(label: string) {
  return shortRegionName(label)
    .replace("Commercial Crude Stocks Excluding SPR", "Commercial ex-SPR")
    .replace("Total Motor Gasoline Stocks", "Gasoline")
    .replace("Distillate Fuel Oil Stocks", "Distillate");
}

function shortRegionName(label: string) {
  return label
    .replace("PADD 1 East Coast Commercial Crude Stocks Excluding SPR", "PADD 1 East Coast")
    .replace("PADD 2 Midwest Commercial Crude Stocks Excluding SPR", "PADD 2 Midwest")
    .replace("PADD 3 Gulf Coast Commercial Crude Stocks Excluding SPR", "PADD 3 Gulf Coast")
    .replace("PADD 4 Rocky Mountain Commercial Crude Stocks Excluding SPR", "PADD 4 Rockies")
    .replace("PADD 5 West Coast Commercial Crude Stocks Excluding SPR", "PADD 5 West Coast");
}

function SectionHeading({
  eyebrow,
  title,
  infoTitle,
  infoOpen,
  onInfoOpen,
  onInfoClose,
  children
}: {
  eyebrow: string;
  title: string;
  infoTitle: string;
  infoOpen: boolean;
  onInfoOpen: () => void;
  onInfoClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      <InfoButton title={infoTitle} isOpen={infoOpen} onOpen={onInfoOpen} onClose={onInfoClose}>
        {children}
      </InfoButton>
    </div>
  );
}

function TutorialHeading({
  eyebrow,
  title,
  infoTitle,
  children
}: {
  eyebrow: string;
  title: string;
  infoTitle: string;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <SectionHeading
      eyebrow={eyebrow}
      title={title}
      infoTitle={infoTitle}
      infoOpen={isOpen}
      onInfoOpen={() => setIsOpen(true)}
      onInfoClose={() => setIsOpen(false)}
    >
      {children}
    </SectionHeading>
  );
}

function ControlGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="control-group">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

function ScenarioLab({
  input,
  result,
  onChange,
  onPreset,
  onApply
}: {
  input: ScenarioInput;
  result: ReturnType<typeof runScenario>;
  onChange: <K extends keyof ScenarioInput>(key: K, value: ScenarioInput[K]) => void;
  onPreset: (preset: "base" | "mild" | "severe" | "closure") => void;
  onApply: () => void;
}) {
  return (
    <section className="panel scenario-panel" id="scenario">
      <TutorialHeading eyebrow="Scenario Lab" title="Hormuz / Import / SPR Stress Test" infoTitle="Scenario Lab">
        <p>
          Scenario Lab is an assumption-driven calculator. It lets you test how import losses, SPR releases, export restraint, and refinery cuts alter the path to stress floors.
        </p>
        <ul>
          <li>Inputs: user scenario assumptions.</li>
          <li>Base data: latest local EIA-derived KPI values.</li>
          <li>Output: scenario/model calculation, not a forecast.</li>
        </ul>
      </TutorialHeading>
      <p className="section-copy">Model how import disruptions, SPR releases, export restraint, and refinery cuts change the path to selected floors.</p>
      <div className="preset-row">
        <button type="button" onClick={() => onPreset("base")}>Base case</button>
        <button type="button" onClick={() => onPreset("mild")}>Mild disruption</button>
        <button type="button" onClick={() => onPreset("severe")}>Severe disruption</button>
        <button type="button" onClick={() => onPreset("closure")}>Full closure stress</button>
        <button type="button" onClick={() => onPreset("base")}><RotateCcw size={14} /> Reset</button>
      </div>
      <div className="scenario-grid">
        <div className="slider-grid">
          <ScenarioSlider label="Hormuz disruption" value={input.hormuzDisruptionPct} min={0} max={100} step={5} unit="%" onChange={(value) => onChange("hormuzDisruptionPct", value)} />
          <ScenarioSlider label="Duration" value={input.durationWeeks} min={1} max={26} step={1} unit="weeks" onChange={(value) => onChange("durationWeeks", value)} />
          <ScenarioSlider label="U.S. crude import loss" value={input.importLossMbd} min={0} max={5} step={0.1} unit="mb/d" onChange={(value) => onChange("importLossMbd", value)} />
          <ScenarioSlider label="SPR release" value={input.sprReleaseMbd} min={0} max={4.4} step={0.1} unit="mb/d" onChange={(value) => onChange("sprReleaseMbd", value)} />
          <ScenarioSlider label="Export reduction" value={input.exportReductionPct} min={0} max={100} step={5} unit="%" onChange={(value) => onChange("exportReductionPct", value)} />
          <ScenarioSlider label="Refinery run cut" value={input.refineryRunCutPct} min={0} max={25} step={1} unit="%" onChange={(value) => onChange("refineryRunCutPct", value)} />
          <ScenarioSlider label="Domestic production response" value={input.productionResponseMbd} min={-1} max={1} step={0.1} unit="mb/d" onChange={(value) => onChange("productionResponseMbd", value)} />
          <ScenarioSlider label="Demand/product supplied response" value={input.demandResponsePct} min={-15} max={5} step={1} unit="%" onChange={(value) => onChange("demandResponsePct", value)} />
        </div>
        <div className="scenario-output">
          <strong>{result.earliest ? result.earliest.label : "No selected breach"}</strong>
          <p>{result.summary}</p>
          <div className="result-grid">
            <Stat label="Earliest floor" value={result.earliest?.scenarioWeeks !== null && result.earliest ? `${result.earliest.scenarioWeeks?.toFixed(1)} wks` : "Unavailable"} />
            <Stat label="SPR barrels used" value={`${result.sprUsedMmbbl.toFixed(1)} MMbbl`} />
            <Stat label="Net import change" value={`${result.netImportChangeMbd.toFixed(2)} mb/d`} />
            <Stat label="Product risk" value={result.productRisk} />
          </div>
          <button className="primary-action" type="button" onClick={onApply}>Apply to main chart</button>
        </div>
      </div>
    </section>
  );
}

function ScenarioSlider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (value: number) => void }) {
  return (
    <label className="scenario-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <output>{value.toFixed(step < 1 ? 1 : 0)} {unit}</output>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-box">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BalanceExplainer({ data, selectedMetricId }: { data: DashboardData; selectedMetricId: string }) {
  const contributions = data.waterfall.contributions ?? [];
  return (
    <section className="panel split-panel" id="balance">
      <div>
        <TutorialHeading eyebrow="Why Did Inventories Change?" title="Weekly Balance Explainer" infoTitle="Weekly Balance Explainer">
          <p>
            This panel explains the latest weekly movement using the EIA series currently available locally. It is approximate until full WPSR table parsing is implemented.
          </p>
          <ul>
            <li>Sources: EIA Open Data weekly petroleum series.</li>
            <li>Derived values: week-over-week changes and partial balance components.</li>
          </ul>
        </TutorialHeading>
        <p className="section-copy">Approximate weekly balance using available EIA series. Components are partial until WPSR table parsing is implemented.</p>
      </div>
      <div className="waterfall-list">
        {contributions.length === 0
          ? missingCopy("Balance explanation unavailable", "The current backend has not derived a complete waterfall for this release.")
          : contributions.map((item) => (
              <div className="waterfall-row" key={item.metric_id}>
                <span>{item.label}</span>
                <strong className={item.change < 0 ? "negative" : "positive"}>{formatSignedValue(item.change, item.unit)}</strong>
              </div>
            ))}
      </div>
    </section>
  );
}

function CapacityPanel({ data }: { data: DashboardData }) {
  const items = data.capacityUtilization.items;
  return (
    <section className="panel" id="capacity">
      <TutorialHeading eyebrow="Storage Capacity" title="Crude Working Capacity Utilization" infoTitle="Crude storage capacity">
        <p>
          This panel compares current EIA crude stock levels with EIA's latest available working storage capacity baseline.
        </p>
        <ul>
          <li>Capacity source: EIA Working and Net Available Shell Storage Capacity, latest March 2024 release.</li>
          <li>Inventory source: EIA Open Data weekly commercial crude stocks.</li>
          <li>Capacity utilization shows how full storage is; it is not a direct tank-bottom measure.</li>
        </ul>
      </TutorialHeading>
      <p className="section-copy">
        Capacity-adjusted context helps separate low inventory from full-storage constraints. EIA discontinued the capacity report after March 2024, so these values are used as a static baseline.
      </p>
      <div className="capacity-grid">
        {items.length === 0
          ? missingCopy("Capacity baseline pending", "Run the data pipeline after deploying v0.3 to fetch the EIA storage capacity workbook.")
          : items.map((item) => (
              <article className="capacity-card" key={item.region_id}>
                <span>{item.label}</span>
                <strong>{formatPercent(item.utilization_pct)}</strong>
                <p>{formatMmbbl(item.inventory_mmbbl)} inventory / {formatMmbbl(item.working_capacity_mmbbl)} working capacity</p>
                <small>{formatMmbbl(item.spare_working_capacity_mmbbl)} spare · baseline {item.capacity_as_of_date ?? "n/a"}</small>
              </article>
            ))}
      </div>
    </section>
  );
}

function RegionalCrudePanel({ kpis, onViewMetric }: { kpis: KpiSummary[]; onViewMetric: (metricId: string) => void }) {
  return (
    <section className="panel" id="regional">
      <TutorialHeading eyebrow="Regional Inventories" title="Commercial Crude by PADD" infoTitle="Regional crude inventories">
        <p>
          Regional PADD stocks show where commercial crude stress is concentrated. National inventory can look adequate while one region is tightening.
        </p>
        <ul>
          <li>Source: EIA Open Data weekly commercial crude stocks excluding SPR by PADD.</li>
          <li>PADD 2 includes Midwest logistics context; Cushing is tracked separately as a market hub.</li>
          <li>PADD 3 Gulf Coast matters heavily for refinery, import, export, and SPR logistics.</li>
        </ul>
      </TutorialHeading>
      <p className="section-copy">Regional stock levels make the reserve picture less national and more operational. Click a region to inspect it in the stress chart.</p>
      <div className="regional-grid">
        {kpis.length === 0
          ? missingCopy("Regional EIA data pending", "Run the data pipeline after deploying release 0.2 to populate PADD-level crude stock series.")
          : kpis.map((kpi) => <RegionalStockCard key={kpi.metric_id} kpi={kpi} onViewMetric={onViewMetric} />)}
      </div>
    </section>
  );
}

function RegionalStockCard({ kpi, onViewMetric }: { kpi: KpiSummary; onViewMetric: ((metricId: string) => void) | undefined }) {
  return (
    <article className="regional-card">
      <span>{shortRegionName(kpi.label)}</span>
      <strong>{formatValue(kpi.value, kpi.unit)}</strong>
      <p>{formatSignedValue(kpi.wow_change, kpi.wow_change_unit)} WoW · {kpi.historical_percentile.toFixed(1)}th pct</p>
      {onViewMetric ? (
        <button type="button" onClick={() => onViewMetric(kpi.metric_id)}>
          View chart
        </button>
      ) : null}
    </article>
  );
}

function FlowDashboard({ kpis }: { kpis: KpiSummary[] }) {
  const imports = kpis.find((kpi) => kpi.metric_id === "crude_imports_total");
  const exports = kpis.find((kpi) => kpi.metric_id === "crude_exports");
  const netImports = imports && exports ? imports.value - exports.value : null;
  return (
    <section className="panel" id="flows">
      <TutorialHeading eyebrow="Flows" title="Imports, Exports, Refining & Demand" infoTitle="Flows dashboard">
        <p>
          These operational metrics help explain whether inventories are moving because of imports, exports, refinery runs, production, or demand proxies.
        </p>
        <ul>
          <li>Sources: EIA Open Data weekly petroleum flow and utilization series.</li>
          <li>Net crude imports are derived as crude imports minus crude exports.</li>
        </ul>
      </TutorialHeading>
      <p className="section-copy">Falling imports plus high exports can accelerate commercial crude draws. High refinery inputs can draw crude while supporting products.</p>
      <div className="flow-grid">
        {imports ? <FlowCard kpi={imports} /> : null}
        {exports ? <FlowCard kpi={exports} /> : null}
        <div className="flow-card">
          <span>Net crude imports</span>
          <strong>{netImports === null ? "Unavailable" : `${netImports.toFixed(2)} mb/d`}</strong>
          <p>Imports minus exports.</p>
        </div>
        {kpis.filter((kpi) => ["refinery_crude_inputs", "refinery_utilization", "total_product_supplied", "crude_production"].includes(kpi.metric_id)).map((kpi) => <FlowCard key={kpi.metric_id} kpi={kpi} />)}
      </div>
    </section>
  );
}

function FlowCard({ kpi }: { kpi: KpiSummary }) {
  return (
    <div className="flow-card">
      <span>{kpi.label}</span>
      <strong>{formatValue(kpi.value, kpi.unit)}</strong>
      <p>{formatSignedValue(kpi.wow_change, kpi.wow_change_unit)} WoW · {kpi.historical_percentile.toFixed(1)}th pct</p>
    </div>
  );
}

function SprPanel({ kpis }: { kpis: KpiSummary[] }) {
  const spr = kpis.find((kpi) => kpi.metric_id === "spr_crude_stocks");
  return (
    <section className="panel split-panel" id="spr">
      <div>
        <TutorialHeading eyebrow="Strategic Petroleum Reserve" title="SPR Context" infoTitle="Strategic Petroleum Reserve">
          <p>
            This panel separates strategic reserve inventory from commercial crude. SPR can offset disruptions, but logistics and crude quality matter.
          </p>
          <ul>
            <li>Current stock source: EIA Open Data weekly SPR series.</li>
            <li>Site and quality detail: unavailable until DOE SPR context ingestion is added.</li>
          </ul>
        </TutorialHeading>
        <p className="section-copy">SPR is strategic reserve inventory, not commercial market-facing crude. Drawdown logistics and crude quality matter.</p>
      </div>
      {spr ? (
        <div className="spr-summary">
          <strong>{formatValue(spr.value, spr.unit)}</strong>
          <span>{formatSignedValue(spr.wow_change, spr.wow_change_unit)} WoW</span>
          <p>Site/quality breakdown unavailable in current local dataset.</p>
        </div>
      ) : missingCopy("SPR unavailable", "No SPR series is available in the local dataset.")}
    </section>
  );
}

function HormuzMonitor({ status }: { status?: string }) {
  return (
    <section className="panel split-panel" id="hormuz">
      <div>
        <TutorialHeading eyebrow="Hormuz & Chokepoint Monitor" title="Shipping Disruption Context" infoTitle="Hormuz monitor">
          <p>
            This section will show chokepoint transit and estimated flow context when a shipping feed is configured. Shipping estimates are caveated because AIS can be incomplete or manipulated.
          </p>
          <ul>
            <li>Planned sources: IMF PortWatch and IEA chokepoint context.</li>
            <li>Current state: unavailable unless those local ingestion modules are configured.</li>
          </ul>
        </TutorialHeading>
        <p className="section-copy">Shipping estimates are not official inventory data and can be affected by AIS spoofing, jamming, or vessels going dark.</p>
      </div>
      {status && status !== "missing"
        ? missingCopy("Hormuz shipping feed not configured yet", "Scenario Lab can still model import-loss assumptions manually.")
        : missingCopy("Hormuz data unavailable", "No local shipping estimate artifact is available.")}
    </section>
  );
}

function MarketConfirmation({ data }: { data: DashboardData }) {
  const cards = data.marketStrip.cards ?? [];
  const available = cards.filter((card) => card.value !== null);
  return (
    <section className="panel" id="market">
      <TutorialHeading eyebrow="Market Confirmation" title={available.length > 0 ? "Mixed" : "Market feed not configured"} infoTitle="Market Confirmation">
        <p>
          Market Confirmation compares physical inventory stress with price and spread signals. If market data is unavailable, inventory panels still use official EIA data.
        </p>
        <ul>
          <li>Planned/current source: FRED WTI and Brent spot series when `FRED_API_KEY` is configured.</li>
          <li>Future sources: CME/ICE or licensed feeds for futures spreads and product cracks.</li>
        </ul>
      </TutorialHeading>
      <p className="section-copy">Market prices and spreads can confirm or challenge physical inventory stress signals.</p>
      <div className="flow-grid">
        {cards.map((card) => (
          <div className="flow-card" key={card.metric_id}>
            <span>{card.label}</span>
            <strong>{card.value === null ? "Unavailable" : formatValue(card.value, card.unit)}</strong>
            <p>{marketStatusLabel(card.status)} · <ConfidenceBadge confidence={card.source_confidence} /></p>
          </div>
        ))}
      </div>
      {available.length === 0
        ? missingCopy("Market data unavailable", "Set `FRED_API_KEY` and rerun `scripts/run_data_pipeline.sh` to populate WTI and Brent spot prices.")
        : null}
    </section>
  );
}

function AlertCenter({ alerts, showAll, onToggleAll, onViewMetric }: { alerts: AlertSummary[]; showAll: boolean; onToggleAll: () => void; onViewMetric: (metricId: string) => void }) {
  const visibleAlerts = showAll ? alerts : alerts.slice(0, 3);
  const counts = {
    critical: alerts.filter((alert) => alert.severity === "critical").length,
    warning: alerts.filter((alert) => alert.severity === "warning").length,
    watch: alerts.filter((alert) => alert.severity === "watch").length
  };
  return (
    <section className="panel" id="alerts">
      <div className="section-heading alert-heading">
        <TutorialHeading eyebrow="Alert Center" title="Prioritized Signals" infoTitle="Alert Center">
          <p>
            Alerts prioritize derived inventory, flow, market, and data-quality signals. Severity is based on configured-style percentile and weeks-to-floor thresholds.
          </p>
          <ul>
            <li>Sources: derived outputs from local EIA series and optional market/shipping layers.</li>
            <li>Alerts do not replace source data; they point you to what needs review.</li>
          </ul>
        </TutorialHeading>
        <div className="alert-counts">
          <span>{counts.critical} critical</span>
          <span>{counts.warning} warning</span>
          <span>{counts.watch} watch</span>
        </div>
      </div>
      <div className="alert-list redesigned">
        {visibleAlerts.length === 0
          ? missingCopy("No active alerts", "The current local data set has no active derived alerts.")
          : visibleAlerts.map((alert) => (
              <article className={`alert-card ${alert.severity}`} key={alert.alert_id}>
                <span className="severity-badge">{alert.severity.toUpperCase()}</span>
                <strong>{alert.title}</strong>
                <p>{alert.message}</p>
                <button type="button" onClick={() => onViewMetric(alert.metric_id)}>View in chart</button>
              </article>
            ))}
      </div>
      {alerts.length > 3 ? <button className="secondary-action" type="button" onClick={onToggleAll}>{showAll ? "Show top alerts" : "Show all alerts"}</button> : null}
    </section>
  );
}

function Drawer({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-heading">
          <h2>{title}</h2>
          <button type="button" onClick={onClose}>Close</button>
        </div>
        {children}
      </aside>
    </div>
  );
}

function drawerTitle(drawer: "data" | "methodology" | "metric") {
  if (drawer === "data") return "Data Status";
  if (drawer === "metric") return "Metric Detail";
  return "Methodology & Caveats";
}

function DataStatusContent({ data }: { data: DashboardData }) {
  return (
    <div className="drawer-list">
      {data.status.sources.map((source) => (
        <div key={source.source_id}>
          <strong>{source.source_id}</strong>
          <p>{source.confidence} · {source.status} · latest period {source.latest_period ?? "n/a"}</p>
          {source.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        </div>
      ))}
    </div>
  );
}

function MethodologyContent() {
  return (
    <div className="drawer-list">
      <div>
        <strong>Stress floors</strong>
        <p>Historical and percentile floors are stress proxies, not physical tank-bottom guarantees.</p>
      </div>
      <div>
        <strong>Projection lines</strong>
        <p>Projection lines extend recent draw rates forward. They are mechanical calculations, not forecasts.</p>
      </div>
      <div>
        <strong>Source confidence</strong>
        <p>OFFICIAL values come from EIA/DOE-style source-of-record data. MARKET and SHIPPING_ESTIMATE layers are separate confirmation/context sources.</p>
      </div>
    </div>
  );
}

function MetricDetailContent({ kpi, series, onUseInChart }: { kpi: KpiSummary; series: unknown; onUseInChart: () => void }) {
  return (
    <div className="drawer-list">
      <div>
        <strong>{kpi.label}</strong>
        <p>{formatValue(kpi.value, kpi.unit)} · week ending {kpi.latest_report_week_end ?? "n/a"}</p>
      </div>
      <div>
        <p>WoW: {formatSignedValue(kpi.wow_change, kpi.wow_change_unit)}</p>
        <p>4-week average: {formatSignedValue(kpi.four_week_avg_change, kpi.wow_change_unit)}/wk</p>
        <p>Percentile: {kpi.historical_percentile.toFixed(1)}th</p>
        <p>Selected floor: {formatValue(kpi.selected_floor_value, kpi.unit)}</p>
      </div>
      <button className="primary-action" type="button" onClick={onUseInChart}>Use in main chart</button>
    </div>
  );
}
