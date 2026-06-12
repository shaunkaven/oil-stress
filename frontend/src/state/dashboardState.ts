export interface DashboardState {
  selectedMetricId: string;
  floorMethod: string;
  drawMethod: string;
  projectionHorizonWeeks: number;
}

export const defaultDashboardState: DashboardState = {
  selectedMetricId: "commercial_crude_ex_spr",
  floorMethod: "historical_p05",
  drawMethod: "4w_avg",
  projectionHorizonWeeks: 26
};

