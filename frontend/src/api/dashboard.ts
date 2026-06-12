import { getJson } from "./client";
import type {
  AlertsResponse,
  CapacityUtilizationResponse,
  DashboardData,
  KpisResponse,
  MarketStripResponse,
  OptionalPanelResponse,
  SourcesResponse,
  SourceStatusResponse,
  StressChartResponse,
  TimeseriesResponse,
  WaterfallResponse
} from "./types";

export async function fetchDashboardData(): Promise<DashboardData> {
  const [status, sources, kpis, stressChart, alerts, timeseries, waterfall, marketStrip, capacityUtilization, hormuz] = await Promise.all([
    getJson<SourceStatusResponse>("/api/status"),
    getJson<SourcesResponse>("/api/sources"),
    getJson<KpisResponse>("/api/kpis"),
    getJson<StressChartResponse>("/api/stress-chart"),
    getJson<AlertsResponse>("/api/alerts"),
    getJson<TimeseriesResponse>("/api/timeseries"),
    getJson<WaterfallResponse>("/api/waterfall"),
    getJson<MarketStripResponse>("/api/market-strip"),
    getJson<CapacityUtilizationResponse>("/api/capacity-utilization"),
    getJson<OptionalPanelResponse>("/api/hormuz")
  ]);

  return { status, sources, kpis, stressChart, alerts, timeseries, waterfall, marketStrip, capacityUtilization, hormuz };
}
