import ReactECharts from "echarts-for-react";
import type { StressChartResponse } from "../api/types";
import type { DrawMethod, FloorMode } from "../lib/stress";
import { drawRate, selectedFloor, weeksToFloor } from "../lib/stress";
import type { KpiSummary } from "../api/types";

interface StressChartProps {
  data: StressChartResponse;
  selectedMetricId: string;
  selectedKpi: KpiSummary | undefined;
  floorMode: FloorMode;
  customFloor: number | null;
  drawMethod: DrawMethod;
  timeRange: string;
  showProjection: boolean;
  showFloor: boolean;
}

function addWeeksLabel(index: number): string {
  return `+${index}w`;
}

export function StressChart({
  data,
  selectedMetricId,
  selectedKpi,
  floorMode,
  customFloor,
  drawMethod,
  timeRange,
  showProjection,
  showFloor
}: StressChartProps) {
  const visibleSeries = data.series.filter((series) => series.metric_id === selectedMetricId);
  const chartSeries = visibleSeries.length > 0 ? visibleSeries : data.series;
  const rangePoints = chartSeries[0]?.points ?? [];
  const rangeCount =
    timeRange === "6M" ? 26 : timeRange === "1Y" ? 52 : timeRange === "3Y" ? 156 : timeRange === "5Y" ? 260 : timeRange === "10Y" ? 520 : rangePoints.length;
  const floor = selectedFloor(chartSeries[0], floorMode, customFloor);
  const draw = drawRate(selectedKpi, drawMethod);
  const breachWeeks = weeksToFloor(selectedKpi?.value ?? null, floor, draw);
  const historicalPoints = rangePoints.slice(-rangeCount);
  const projectionPoints =
    showProjection && selectedKpi && draw !== null
      ? Array.from({ length: 26 }, (_, index) => ({
          period_end: addWeeksLabel(index + 1),
          value: Math.max(0, selectedKpi.value - draw * (index + 1))
        }))
      : [];
  const xLabels = [...historicalPoints.map((point) => point.period_end), ...projectionPoints.map((point) => point.period_end)];
  const visibleValues = [
    ...chartSeries.flatMap((series) => series.points.slice(-rangeCount).map((point) => point.value)),
    ...projectionPoints.map((point) => point.value),
    ...(showFloor && floor !== null ? [floor] : [])
  ].filter(Number.isFinite);
  const minValue = visibleValues.length ? Math.min(...visibleValues) : 0;
  const maxValue = visibleValues.length ? Math.max(...visibleValues) : 1;
  const yPadding = Math.max(10, (maxValue - minValue) * 0.15);
  const yMin = Math.max(0, Math.floor((minValue - yPadding) / 10) * 10);
  const yMax = Math.ceil((maxValue + yPadding) / 10) * 10;
  const option = {
    backgroundColor: "transparent",
    color: ["#58a6ff", "#ff9f43", "#3ddc97", "#c792ea", "#ff6b6b", "#66d9ef"],
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "cross" }
    },
    legend: {
      textStyle: { color: "#aeb8c7" },
      type: "scroll"
    },
    grid: {
      left: 48,
      right: 24,
      top: 44,
      bottom: 42
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      axisLine: { lineStyle: { color: "#3a4a60" } },
      axisLabel: { color: "#aeb8c7" },
      data: xLabels
    },
    yAxis: {
      type: "value",
      name: data.unit,
      min: yMin,
      max: yMax,
      scale: true,
      nameTextStyle: { color: "#aeb8c7" },
      axisLabel: { color: "#aeb8c7" },
      splitLine: { lineStyle: { color: "#263244" } }
    },
    series: [
      ...chartSeries.map((series) => ({
        name: series.label,
        type: "line",
        smooth: true,
        symbolSize: 5,
        data: [...historicalPoints.map((point) => point.value), ...projectionPoints.map(() => null)],
        markLine:
          showFloor && floor !== null
            ? {
                symbol: "none",
                lineStyle: { type: "dashed", color: "#ffcc66" },
                label: { color: "#ffcc66" },
                data: [{ yAxis: floor, name: "Selected floor" }]
              }
            : undefined
      })),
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
    ],
    graphic:
      breachWeeks !== null && breachWeeks > 0 && breachWeeks <= 26
        ? [
            {
              type: "text",
              right: 28,
              top: 52,
              style: {
                text: `Projected floor breach: ${breachWeeks.toFixed(1)} weeks`,
                fill: "#ffcc66",
                fontSize: 12
              }
            }
          ]
        : []
  };

  return (
    <div className="chart-wrap">
      <ReactECharts option={option} notMerge lazyUpdate style={{ height: "360px", width: "100%" }} />
    </div>
  );
}
