import assert from "node:assert/strict";
import test from "node:test";

function scenarioSprUsed(sprReleaseMbd, durationWeeks) {
  return sprReleaseMbd * 7 * durationWeeks;
}

function netImportChange(importLossMbd, exportReductionMbd, productionResponseMbd) {
  return -importLossMbd + exportReductionMbd + productionResponseMbd;
}

test("scenario SPR barrels used converts mb/d to MMbbl over weeks", () => {
  assert.equal(scenarioSprUsed(1, 8), 56);
});

test("scenario net import change accounts for import loss and export restraint", () => {
  assert.equal(netImportChange(1.2, 0.4, 0.1), -0.7);
});
