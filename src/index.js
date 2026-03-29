function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function round(value, digits = 4) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function ensureArray(rows) {
  if (!Array.isArray(rows)) {
    throw new TypeError("Expected rows to be an array.");
  }
}

function normalizeSeoRow(row = {}) {
  return {
    date: row.date ?? null,
    page: row.page ?? null,
    query: row.query ?? null,
    clicks: toNumber(row.clicks),
    impressions: toNumber(row.impressions),
    ctr: row.ctr == null ? null : toNumber(row.ctr),
    position: row.position == null ? null : toNumber(row.position)
  };
}

export function aggregateMetricsByDate(rows) {
  ensureArray(rows);

  const map = new Map();

  for (const rawRow of rows) {
    const row = normalizeSeoRow(rawRow);
    const date = row.date ?? "unknown";

    if (!map.has(date)) {
      map.set(date, {
        date,
        clicks: 0,
        impressions: 0,
        positionWeightedSum: 0,
        positionWeight: 0
      });
    }

    const entry = map.get(date);
    entry.clicks += row.clicks;
    entry.impressions += row.impressions;

    if (row.position != null && row.impressions > 0) {
      entry.positionWeightedSum += row.position * row.impressions;
      entry.positionWeight += row.impressions;
    }
  }

  return [...map.values()]
    .map((entry) => {
      const ctr = entry.impressions > 0 ? entry.clicks / entry.impressions : 0;
      const position = entry.positionWeight > 0 ? entry.positionWeightedSum / entry.positionWeight : null;

      return {
        date: entry.date,
        clicks: entry.clicks,
        impressions: entry.impressions,
        ctr: round(ctr),
        position: position == null ? null : round(position, 2)
      };
    })
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

export function calculateChange(current, previous) {
  const currentValue = toNumber(current);
  const previousValue = toNumber(previous);
  const absoluteChange = currentValue - previousValue;
  const percentageChange = previousValue === 0
    ? null
    : round((absoluteChange / previousValue) * 100, 2);

  return {
    current: currentValue,
    previous: previousValue,
    absoluteChange,
    percentageChange
  };
}

export function summarizeTopPages(rows, options = {}) {
  ensureArray(rows);

  const { limit = 10, sortBy = "clicks" } = options;
  const grouped = new Map();

  for (const rawRow of rows) {
    const row = normalizeSeoRow(rawRow);
    const page = row.page ?? "unknown";

    if (!grouped.has(page)) {
      grouped.set(page, {
        page,
        clicks: 0,
        impressions: 0,
        positionWeightedSum: 0,
        positionWeight: 0
      });
    }

    const entry = grouped.get(page);
    entry.clicks += row.clicks;
    entry.impressions += row.impressions;

    if (row.position != null && row.impressions > 0) {
      entry.positionWeightedSum += row.position * row.impressions;
      entry.positionWeight += row.impressions;
    }
  }

  return [...grouped.values()]
    .map((entry) => {
      const ctr = entry.impressions > 0 ? entry.clicks / entry.impressions : 0;
      const position = entry.positionWeight > 0 ? entry.positionWeightedSum / entry.positionWeight : null;
      return {
        page: entry.page,
        clicks: entry.clicks,
        impressions: entry.impressions,
        ctr: round(ctr),
        position: position == null ? null : round(position, 2)
      };
    })
    .sort((a, b) => toNumber(b[sortBy]) - toNumber(a[sortBy]))
    .slice(0, limit);
}

function getPositionBand(position) {
  if (position == null) return "unknown";
  if (position <= 3) return "1-3";
  if (position <= 10) return "4-10";
  if (position <= 20) return "11-20";
  return "21+";
}

export function summarizePositionBands(rows) {
  ensureArray(rows);

  const summary = {
    "1-3": 0,
    "4-10": 0,
    "11-20": 0,
    "21+": 0,
    unknown: 0
  };

  for (const rawRow of rows) {
    const row = normalizeSeoRow(rawRow);
    summary[getPositionBand(row.position)] += 1;
  }

  return summary;
}

export function createSeoSnapshot(rows) {
  ensureArray(rows);

  const normalized = rows.map(normalizeSeoRow);
  const totals = normalized.reduce((acc, row) => {
    acc.clicks += row.clicks;
    acc.impressions += row.impressions;
    if (row.position != null && row.impressions > 0) {
      acc.positionWeightedSum += row.position * row.impressions;
      acc.positionWeight += row.impressions;
    }
    return acc;
  }, {
    clicks: 0,
    impressions: 0,
    positionWeightedSum: 0,
    positionWeight: 0
  });

  const topPages = summarizeTopPages(normalized, { limit: 5, sortBy: "clicks" });
  const positionBands = summarizePositionBands(normalized);

  return {
    totals: {
      clicks: totals.clicks,
      impressions: totals.impressions,
      ctr: totals.impressions > 0 ? round(totals.clicks / totals.impressions) : 0,
      position: totals.positionWeight > 0 ? round(totals.positionWeightedSum / totals.positionWeight, 2) : null
    },
    topPages,
    positionBands,
    rowCount: normalized.length
  };
}

export { normalizeSeoRow };
