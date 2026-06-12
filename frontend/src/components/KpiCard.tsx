import { ChevronRight } from "lucide-react";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { formatSignedValue, formatValue } from "../utils/formatting";
import { progressToFloor, type Severity } from "../lib/stress";

interface KpiCardProps {
  metricId: string;
  title: string;
  value: number;
  unit: string;
  change: number;
  changeUnit: string;
  fourWeekAverageChange: number;
  percentile: string;
  floor: string;
  floorValue: number;
  confidence: string;
  freshness: string;
  latestReportWeekEnd: string | null;
  isSelected: boolean;
  canViewInStressChart: boolean;
  severity: Severity;
  sparkline: Array<{ period_end: string; value: number }>;
  onViewInStressChart: (metricId: string) => void;
  onOpenDetail: (metricId: string) => void;
}

export function KpiCard({
  metricId,
  title,
  value,
  unit,
  change,
  changeUnit,
  fourWeekAverageChange,
  percentile,
  floor,
  floorValue,
  confidence,
  freshness,
  latestReportWeekEnd,
  isSelected,
  canViewInStressChart,
  severity,
  sparkline,
  onViewInStressChart,
  onOpenDetail
}: KpiCardProps) {
  const progress = unit === "MMbbl" ? progressToFloor(value, floorValue) : null;
  const points = sparkline.slice(-12);
  const min = Math.min(...points.map((point) => point.value));
  const max = Math.max(...points.map((point) => point.value));
  const span = max - min || 1;
  const polyline = points
    .map((point, index) => `${(index / Math.max(1, points.length - 1)) * 100},${34 - ((point.value - min) / span) * 30}`)
    .join(" ");

  return (
    <article className={`kpi-card ${isSelected ? "selected" : ""} severity-${severity.toLowerCase()}`}>
      <div className="kpi-card-header">
        <button className="kpi-title-button" type="button" onClick={() => onOpenDetail(metricId)}>
          {title}
        </button>
        <ConfidenceBadge confidence={confidence} />
      </div>
      <strong>{formatValue(value, unit)}</strong>
      <div className="kpi-meta-row">
        <span className={change < 0 ? "negative" : "positive"}>{formatSignedValue(change, changeUnit)} WoW</span>
        <span>{percentile}</span>
      </div>
      <svg className="sparkline" viewBox="0 0 100 36" aria-hidden="true">
        <polyline points={polyline} />
      </svg>
      <div className="kpi-meta-row">
        <span>{severity}</span>
        <span>{unit === "MMbbl" ? floor : "Operational metric"}</span>
      </div>
      {progress !== null ? (
        <div className="floor-progress" aria-label={`Progress to selected floor ${progress.toFixed(0)} percent`}>
          <span style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      <p>
        Week ending {latestReportWeekEnd ?? "n/a"} · {freshness}
      </p>
      <button
        className="card-action"
        type="button"
        disabled={!canViewInStressChart}
        onClick={() => onViewInStressChart(metricId)}
      >
        {canViewInStressChart ? (isSelected ? "Viewing in stress chart" : "View in stress chart") : "Operational metric — no tank-bottom floor"}{" "}
        <ChevronRight size={15} />
      </button>
    </article>
  );
}
