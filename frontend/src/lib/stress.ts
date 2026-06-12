import type { KpiSummary, StressChartSeries } from "../api/types";

export type Severity = "NORMAL" | "WATCH" | "WARNING" | "CRITICAL";
export type FloorMode = "historical_low" | "p05" | "p10" | "custom";
export type DrawMethod = "last_week" | "four_week" | "eight_week" | "thirteen_week" | "scenario";

export function severityForKpi(kpi: KpiSummary): Severity {
  if (kpi.weeks_to_floor !== null && kpi.weeks_to_floor <= 4) {
    return "CRITICAL";
  }
  if (kpi.historical_percentile <= 5) {
    return "CRITICAL";
  }
  if (kpi.historical_percentile <= 10 || (kpi.weeks_to_floor !== null && kpi.weeks_to_floor <= 8)) {
    return "WARNING";
  }
  if (kpi.historical_percentile <= 25 || (kpi.weeks_to_floor !== null && kpi.weeks_to_floor <= 12)) {
    return "WATCH";
  }
  return "NORMAL";
}

export function stressScore(kpis: KpiSummary[]): number {
  const inventory = kpis.filter((kpi) => kpi.unit === "MMbbl");
  if (inventory.length === 0) {
    return 0;
  }
  const componentScores = inventory.map((kpi) => {
    const percentilePressure = Math.max(0, 100 - kpi.historical_percentile);
    const floorPressure =
      kpi.weeks_to_floor === null ? 0 : kpi.weeks_to_floor <= 0 ? 100 : Math.max(0, 100 - kpi.weeks_to_floor * 5);
    return Math.max(percentilePressure, floorPressure);
  });
  return Math.round(componentScores.reduce((sum, value) => sum + value, 0) / componentScores.length);
}

export function severityForScore(score: number): Severity {
  if (score >= 80) return "CRITICAL";
  if (score >= 62) return "WARNING";
  if (score >= 42) return "WATCH";
  return "NORMAL";
}

export function selectedFloor(series: StressChartSeries | undefined, mode: FloorMode, customFloor: number | null): number | null {
  if (!series) return null;
  const values = series.points.map((point) => point.value).filter(Number.isFinite).sort((a, b) => a - b);
  if (values.length === 0) return null;
  if (mode === "custom") return customFloor;
  if (mode === "historical_low") return values[0];
  const index = Math.floor((values.length - 1) * (mode === "p10" ? 0.1 : 0.05));
  return values[index];
}

export function drawRate(kpi: KpiSummary | undefined, method: DrawMethod): number | null {
  if (!kpi) return null;
  if (method === "last_week") return Math.max(0, -kpi.wow_change);
  if (method === "four_week") return Math.max(0, -kpi.four_week_avg_change);
  if (method === "eight_week") return null;
  if (method === "thirteen_week") return null;
  return Math.max(0, -kpi.four_week_avg_change);
}

export function weeksToFloor(current: number | null, floor: number | null, draw: number | null): number | null {
  if (current === null || floor === null || draw === null) return null;
  if (current <= floor) return 0;
  if (draw <= 0) return null;
  return (current - floor) / draw;
}

export function formatWeeks(weeks: number | null): string {
  if (weeks === null) return "No breach projected";
  if (weeks === 0) return "At or below selected floor";
  if (weeks < 1) return "<1 week";
  return `${weeks.toFixed(1)} weeks`;
}

export function progressToFloor(current: number, floor: number): number {
  if (current <= 0) return 0;
  if (current <= floor) return 100;
  const buffer = current - floor;
  return Math.max(0, Math.min(100, 100 - (buffer / current) * 100));
}

