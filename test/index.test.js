import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateMetricsByDate,
  calculateChange,
  summarizeTopPages,
  summarizePositionBands,
  createSeoSnapshot
} from "../src/index.js";

const rows = [
  { date: "2026-03-01", page: "/", clicks: 20, impressions: 200, position: 8 },
  { date: "2026-03-01", page: "/blog", clicks: 10, impressions: 100, position: 12 },
  { date: "2026-03-02", page: "/", clicks: 30, impressions: 300, position: 6 }
];

test("aggregateMetricsByDate aggregates totals and derived metrics", () => {
  const result = aggregateMetricsByDate(rows);
  assert.equal(result.length, 2);
  assert.deepEqual(result[0], {
    date: "2026-03-01",
    clicks: 30,
    impressions: 300,
    ctr: 0.1,
    position: 9.33
  });
});

test("calculateChange returns absolute and percentage deltas", () => {
  const result = calculateChange(120, 100);
  assert.equal(result.absoluteChange, 20);
  assert.equal(result.percentageChange, 20);
});

test("summarizeTopPages groups and sorts pages", () => {
  const result = summarizeTopPages(rows, { limit: 2, sortBy: "clicks" });
  assert.equal(result[0].page, "/");
  assert.equal(result[0].clicks, 50);
});

test("summarizePositionBands counts rows in ranking bands", () => {
  const result = summarizePositionBands(rows);
  assert.deepEqual(result, {
    "1-3": 0,
    "4-10": 2,
    "11-20": 1,
    "21+": 0,
    unknown: 0
  });
});

test("createSeoSnapshot returns summary object", () => {
  const result = createSeoSnapshot(rows);
  assert.equal(result.totals.clicks, 60);
  assert.equal(result.rowCount, 3);
  assert.equal(result.topPages.length, 2);
});
