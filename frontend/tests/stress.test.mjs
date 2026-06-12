import assert from "node:assert/strict";
import test from "node:test";

function weeksToFloor(current, floor, draw) {
  if (current === null || floor === null || draw === null) return null;
  if (current <= floor) return 0;
  if (draw <= 0) return null;
  return (current - floor) / draw;
}

function severityForKpi(kpi) {
  if (kpi.weeks_to_floor !== null && kpi.weeks_to_floor <= 4) return "CRITICAL";
  if (kpi.historical_percentile <= 5) return "CRITICAL";
  if (kpi.historical_percentile <= 10 || (kpi.weeks_to_floor !== null && kpi.weeks_to_floor <= 8)) return "WARNING";
  if (kpi.historical_percentile <= 25 || (kpi.weeks_to_floor !== null && kpi.weeks_to_floor <= 12)) return "WATCH";
  return "NORMAL";
}

test("weeksToFloor handles normal draw", () => {
  assert.equal(weeksToFloor(100, 80, 5), 4);
});

test("weeksToFloor returns zero when current is below floor", () => {
  assert.equal(weeksToFloor(75, 80, 5), 0);
});

test("weeksToFloor returns null when inventory is building", () => {
  assert.equal(weeksToFloor(100, 80, 0), null);
});

test("weeksToFloor returns null for missing floor or draw", () => {
  assert.equal(weeksToFloor(100, null, 5), null);
  assert.equal(weeksToFloor(100, 80, null), null);
});

test("severityForKpi uses floor and percentile thresholds", () => {
  assert.equal(severityForKpi({ weeks_to_floor: 3.9, historical_percentile: 40 }), "CRITICAL");
  assert.equal(severityForKpi({ weeks_to_floor: 20, historical_percentile: 8 }), "WARNING");
  assert.equal(severityForKpi({ weeks_to_floor: 11, historical_percentile: 40 }), "WATCH");
  assert.equal(severityForKpi({ weeks_to_floor: null, historical_percentile: 80 }), "NORMAL");
});
