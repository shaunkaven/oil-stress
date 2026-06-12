import type { SourceStatusResponse } from "../api/types";

interface DataFreshnessBannerProps {
  status: SourceStatusResponse | null;
  onDetails?: () => void;
}

export function DataFreshnessBanner({ status, onDetails }: DataFreshnessBannerProps) {
  if (!status) {
    return <aside className="freshness-banner">Loading local source status from FastAPI...</aside>;
  }

  return (
    <aside className="freshness-banner">
      Official EIA week ending: {status.latest_eia_report_week_end ?? "not loaded"} · Daily refresh:{" "}
      {status.latest_successful_refresh_utc ?? "not run"} ·
      <button className="inline-link" type="button" onClick={onDetails}>Details</button>
      {status.warnings.length > 0 ? <span className="banner-warning"> · {status.warnings[0]}</span> : null}
    </aside>
  );
}
