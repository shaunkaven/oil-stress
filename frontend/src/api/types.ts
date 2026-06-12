export type Confidence =
  | "OFFICIAL"
  | "PREVIEW"
  | "MARKET"
  | "SHIPPING_ESTIMATE"
  | "SCENARIO"
  | "CONFIG_ASSUMPTION"
  | "DERIVED";

export interface KpiSummary {
  metric_id: string;
  label: string;
  group: string;
  value: number;
  unit: string;
  wow_change: number;
  wow_change_unit: string;
  four_week_avg_change: number;
  historical_percentile: number;
  selected_floor_method: string;
  selected_floor_value: number;
  weeks_to_floor: number | null;
  source_confidence: Confidence;
  source_id: string;
  source_label: string;
  source_freshness: string;
  last_updated_utc: string;
  latest_report_week_end: string | null;
  flags: string[];
}

export interface DataFreshness {
  latest_eia_report_week_end?: string | null;
  latest_eia_release_date?: string | null;
  latest_successful_refresh_utc?: string | null;
  stale_sources?: string[];
  warnings?: string[];
}

export interface KpisResponse {
  generated_at_utc: string;
  data_freshness: DataFreshness;
  kpis: KpiSummary[];
}

export interface SourceStatusResponse {
  generated_at_utc: string | null;
  latest_eia_report_week_end: string | null;
  latest_eia_release_date: string | null;
  latest_successful_refresh_utc: string | null;
  sources: Array<{
    source_id: string;
    confidence: Confidence;
    enabled: boolean;
    status: string;
    last_success_utc: string | null;
    latest_period: string | null;
    latest_raw_file: string | null;
    warnings: string[];
  }>;
  jobs: Array<{
    job_id: string;
    last_status: string;
    last_run_utc: string;
    duration_seconds: number;
  }>;
  warnings: string[];
}

export interface StressChartSeries {
  metric_id: string;
  label: string;
  source_confidence: Confidence;
  points: Array<{ period_end: string; value: number }>;
  floor: {
    method: string;
    label: string;
    value: number;
    source_confidence: Confidence;
  };
  projection: Array<{ period_end: string; value: number }>;
}

export interface StressChartResponse {
  generated_at_utc: string;
  data_freshness: DataFreshness;
  default_metric_id: string;
  unit: string;
  series: StressChartSeries[];
}

export interface AlertSummary {
  alert_id: string;
  severity: "info" | "watch" | "warning" | "critical";
  metric_id: string;
  title: string;
  message: string;
  triggered_at_utc: string;
  source_confidence: Confidence;
  status: string;
}

export interface AlertsResponse {
  generated_at_utc: string;
  data_freshness: DataFreshness;
  alerts: AlertSummary[];
}

export interface SourcesResponse {
  sources: Record<string, unknown>;
  status: SourceStatusResponse["sources"];
}

export interface TimeseriesResponse {
  generated_at_utc: string | null;
  records: Array<{
    metric_id: string;
    metric_label: string;
    period_end: string;
    normalized_value: number;
    normalized_unit: string;
    source_id: string;
    source_confidence: Confidence;
  }>;
}

export interface WaterfallResponse {
  generated_at_utc?: string;
  data_freshness?: DataFreshness;
  contributions?: Array<{
    metric_id: string;
    label: string;
    change: number;
    unit: string;
    source_confidence: Confidence;
  }>;
  status?: string;
}

export interface MarketStripResponse {
  generated_at_utc?: string;
  data_freshness?: DataFreshness;
  cards?: Array<{
    metric_id: string;
    label: string;
    value: number | null;
    unit: string;
    period_end: string | null;
    source_confidence: Confidence;
    status: string;
  }>;
}

export interface CapacityUtilizationResponse {
  generated_at_utc?: string;
  data_freshness?: DataFreshness;
  status?: string;
  source?: {
    source_id: string;
    label: string;
    url: string;
    status: string;
    note: string;
  } | null;
  items: Array<{
    region_id: string;
    label: string;
    metric_id: string;
    inventory_mmbbl: number;
    working_capacity_mmbbl: number | null;
    net_available_shell_capacity_mmbbl: number | null;
    spare_working_capacity_mmbbl: number | null;
    utilization_pct: number | null;
    capacity_as_of_date: string | null;
    inventory_period_end: string | null;
    source_confidence: Confidence;
  }>;
}

export interface OptionalPanelResponse {
  generated_at_utc?: string;
  data_freshness?: DataFreshness;
  status?: string;
  source_id?: string;
  items?: unknown[];
}

export interface DashboardData {
  status: SourceStatusResponse;
  sources: SourcesResponse;
  kpis: KpisResponse;
  stressChart: StressChartResponse;
  alerts: AlertsResponse;
  timeseries: TimeseriesResponse;
  waterfall: WaterfallResponse;
  marketStrip: MarketStripResponse;
  capacityUtilization: CapacityUtilizationResponse;
  hormuz: OptionalPanelResponse;
}
