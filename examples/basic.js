import {
  aggregateMetricsByDate,
  summarizeTopPages,
  summarizePositionBands,
  createSeoSnapshot
} from "../src/index.js";

const rows = [
  { date: "2026-03-01", page: "/", clicks: 20, impressions: 200, ctr: 0.1, position: 8.4 },
  { date: "2026-03-01", page: "/blog", clicks: 15, impressions: 140, ctr: 0.1071, position: 11.2 },
  { date: "2026-03-02", page: "/", clicks: 25, impressions: 220, ctr: 0.1136, position: 7.8 },
  { date: "2026-03-02", page: "/guides/seo", clicks: 30, impressions: 310, ctr: 0.0968, position: 5.1 }
];

console.log("By date:", aggregateMetricsByDate(rows));
console.log("Top pages:", summarizeTopPages(rows, { limit: 3, sortBy: "clicks" }));
console.log("Position bands:", summarizePositionBands(rows));
console.log("Snapshot:", createSeoSnapshot(rows));
