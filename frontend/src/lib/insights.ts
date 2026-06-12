import type { KpiSummary } from "../api/types";
import { formatSignedValue, formatValue } from "../utils/formatting";
import { severityForKpi } from "./stress";

export function buildInsights(kpis: KpiSummary[]): string[] {
  const insights: string[] = [];
  const commercial = kpis.find((kpi) => kpi.metric_id === "commercial_crude_ex_spr");
  const refinery = kpis.find((kpi) => kpi.metric_id === "refinery_crude_inputs");
  const spr = kpis.find((kpi) => kpi.metric_id === "spr_crude_stocks");
  const cushing = kpis.find((kpi) => kpi.metric_id === "cushing_crude_stocks");
  const totalCrude = kpis.find((kpi) => kpi.metric_id === "total_crude_including_spr");

  if (commercial) {
    insights.push(
      `${commercial.label} is ${formatValue(commercial.value, commercial.unit)} for week ending ${
        commercial.latest_report_week_end ?? "the latest report"
      }, with a ${formatSignedValue(commercial.wow_change, commercial.wow_change_unit)} weekly move.`
    );
  }
  if (refinery) {
    insights.push(
      `Refinery crude inputs moved ${formatSignedValue(refinery.wow_change, refinery.wow_change_unit)} week over week; higher runs can draw crude while supporting product supply.`
    );
  }
  if (spr && severityForKpi(spr) !== "NORMAL") {
    insights.push(`SPR stocks are at the ${spr.historical_percentile.toFixed(1)}th historical percentile, so strategic reserve levels remain a key driver.`);
  }
  if (cushing && cushing.historical_percentile <= 25) {
    insights.push(`Cushing is at the ${cushing.historical_percentile.toFixed(1)}th percentile and should be monitored for delivery-hub stress.`);
  }
  if (totalCrude) {
    insights.push(`Total crude including SPR changed ${formatSignedValue(totalCrude.wow_change, totalCrude.wow_change_unit)} in the latest weekly report.`);
  }

  return insights.slice(0, 5);
}

