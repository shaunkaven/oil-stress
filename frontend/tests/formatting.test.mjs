import assert from "node:assert/strict";
import test from "node:test";

function formatInventory(value) {
  return `${value.toFixed(1)} MMbbl`;
}

function formatValue(value, unit) {
  if (unit === "percent") {
    return `${value.toFixed(1)}%`;
  }
  if (unit === "mb/d") {
    return `${value.toFixed(2)} mb/d`;
  }
  return `${value.toFixed(1)} ${unit}`;
}

function formatSigned(value) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}`;
}

test("formatInventory renders one decimal place and unit", () => {
  assert.equal(formatInventory(441.74), "441.7 MMbbl");
});

test("formatSigned renders plus sign only for positive values", () => {
  assert.equal(formatSigned(1.25), "+1.3");
  assert.equal(formatSigned(-1.25), "-1.3");
  assert.equal(formatSigned(0), "0.0");
});

test("formatValue respects flow and percent units", () => {
  assert.equal(formatValue(13.715, "mb/d"), "13.71 mb/d");
  assert.equal(formatValue(94.5, "percent"), "94.5%");
});
