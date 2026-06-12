import type { KpiSummary } from "../api/types";
import { formatValue } from "../utils/formatting";
import { weeksToFloor } from "./stress";

export interface ScenarioInput {
  hormuzDisruptionPct: number;
  durationWeeks: number;
  importLossMbd: number;
  sprReleaseMbd: number;
  exportReductionPct: number;
  refineryRunCutPct: number;
  productionResponseMbd: number;
  demandResponsePct: number;
}

export interface ScenarioMetricResult {
  metricId: string;
  label: string;
  baselineWeeks: number | null;
  scenarioWeeks: number | null;
  adjustedDraw: number;
  unit: string;
}

export interface ScenarioResult {
  earliest: ScenarioMetricResult | null;
  sprUsedMmbbl: number;
  netImportChangeMbd: number;
  refineryInputImpactMbd: number;
  productRisk: "Low" | "Medium" | "High";
  summary: string;
  metrics: ScenarioMetricResult[];
}

const scenarioMetricIds = [
  "commercial_crude_ex_spr",
  "spr_crude_stocks",
  "cushing_crude_stocks",
  "gasoline_stocks",
  "distillate_stocks",
  "total_crude_including_spr"
];

export const baseScenario: ScenarioInput = {
  hormuzDisruptionPct: 0,
  durationWeeks: 8,
  importLossMbd: 0,
  sprReleaseMbd: 0,
  exportReductionPct: 0,
  refineryRunCutPct: 0,
  productionResponseMbd: 0,
  demandResponsePct: 0
};

export function runScenario(kpis: KpiSummary[], input: ScenarioInput): ScenarioResult {
  const byId = new Map(kpis.map((kpi) => [kpi.metric_id, kpi]));
  const exports = byId.get("crude_exports")?.value ?? 0;
  const refineryInputs = byId.get("refinery_crude_inputs")?.value ?? 0;
  const exportReductionMbd = exports * (input.exportReductionPct / 100);
  const refineryImpactMbd = refineryInputs * (input.refineryRunCutPct / 100);
  const crudeShockMmbblPerWeek =
    (input.importLossMbd - input.sprReleaseMbd - exportReductionMbd - input.productionResponseMbd - refineryImpactMbd) * 7;
  const productShockMmbblPerWeek = Math.max(0, input.refineryRunCutPct / 100) * 4;

  const metrics = scenarioMetricIds
    .map((metricId) => byId.get(metricId))
    .filter((kpi): kpi is KpiSummary => Boolean(kpi))
    .map((kpi) => {
      const baselineDraw = Math.max(0, -kpi.four_week_avg_change);
      const shock =
        kpi.metric_id === "commercial_crude_ex_spr" || kpi.metric_id === "cushing_crude_stocks"
          ? crudeShockMmbblPerWeek
          : kpi.metric_id === "spr_crude_stocks"
            ? input.sprReleaseMbd * 7
            : kpi.metric_id === "gasoline_stocks" || kpi.metric_id === "distillate_stocks"
              ? productShockMmbblPerWeek
              : crudeShockMmbblPerWeek * 0.5;
      const adjustedDraw = Math.max(0, baselineDraw + shock);
      return {
        metricId: kpi.metric_id,
        label: kpi.label,
        baselineWeeks: weeksToFloor(kpi.value, kpi.selected_floor_value, baselineDraw),
        scenarioWeeks: weeksToFloor(kpi.value, kpi.selected_floor_value, adjustedDraw),
        adjustedDraw,
        unit: kpi.unit
      };
    });

  const earliest = metrics
    .filter((result) => result.scenarioWeeks !== null)
    .sort((a, b) => (a.scenarioWeeks ?? Number.POSITIVE_INFINITY) - (b.scenarioWeeks ?? Number.POSITIVE_INFINITY))[0] ?? null;
  const productRisk = input.refineryRunCutPct >= 15 ? "High" : input.refineryRunCutPct >= 5 ? "Medium" : "Low";
  const sprUsedMmbbl = input.sprReleaseMbd * 7 * input.durationWeeks;
  const summary = `This scenario assumes a ${input.hormuzDisruptionPct}% Hormuz disruption for ${input.durationWeeks} weeks, reducing U.S. crude imports by ${input.importLossMbd.toFixed(
    1
  )} mb/d. With ${input.sprReleaseMbd.toFixed(1)} mb/d of SPR release, the earliest selected floor is ${
    earliest ? `${earliest.label} in ${earliest.scenarioWeeks?.toFixed(1)} weeks` : "not projected to breach"
  }.`;

  return {
    earliest,
    sprUsedMmbbl,
    netImportChangeMbd: -input.importLossMbd + exportReductionMbd + input.productionResponseMbd,
    refineryInputImpactMbd: -refineryImpactMbd,
    productRisk,
    summary,
    metrics
  };
}

