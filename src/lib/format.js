// Pure display-formatting helpers.

// Shown wherever the API omits a value.
const EMPTY = '—';

// True when a value cannot be rendered as a number.
function isUnusable(value) {
  return typeof value !== 'number' || !Number.isFinite(value);
}

// Formats a monetary amount with a thousands separator.
export function formatCurrency(value, symbol) {
  if (isUnusable(value)) {
    return EMPTY;
  }

  const magnitude = Math.abs(value);

  // At or above one unit, both decimals are always shown, so a column of prices stays aligned.
  let options = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  if (magnitude > 0 && magnitude < 0.01) {
    options = { maximumFractionDigits: 8 };
  } else if (magnitude > 0 && magnitude < 1) {
    options = { maximumFractionDigits: 4 };
  }

  return `${symbol}${value.toLocaleString(undefined, options)}`;
}

// Compact form for figures where scale matters more than precision.
export function formatCompactCurrency(value, symbol) {
  if (isUnusable(value)) {
    return EMPTY;
  }

  const units = [
    { limit: 1e12, suffix: 'T' },
    { limit: 1e9, suffix: 'B' },
    { limit: 1e6, suffix: 'M' },
    { limit: 1e3, suffix: 'K' },
  ];

  const magnitude = Math.abs(value);
  const unit = units.find((candidate) => magnitude >= candidate.limit);

  if (!unit) {
    return formatCurrency(value, symbol);
  }

  const scaled = value / unit.limit;
  // Two decimals below 100, one above, so the string stays a similar width.
  const decimals = Math.abs(scaled) < 100 ? 2 : 1;
  return `${symbol}${scaled.toFixed(decimals)}${unit.suffix}`;
}

// Formats a plain count, such as a circulating supply.
export function formatNumber(value) {
  if (isUnusable(value)) {
    return EMPTY;
  }
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

// Two decimals with an explicit sign, so direction is not colour-only.
export function formatPercentage(value) {
  if (isUnusable(value)) {
    return EMPTY;
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

// Formats a timestamp as a short local time, for the "last updated" label.
export function formatTime(value) {
  if (value === null || value === undefined) {
    return EMPTY;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return EMPTY;
  }

  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// Converts a market-chart payload into header-plus-rows form.
export function toChartRows(historicalData, withTime = false) {
  const header = ['Date', 'Price'];

  if (!historicalData || !Array.isArray(historicalData.prices)) {
    return [header];
  }

  const rows = historicalData.prices.map(([timestamp, price]) => {
    const date = new Date(timestamp);
    const label = withTime
      ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return [label, price];
  });

  return [header, ...rows];
}

// Builds an SVG path describing a sparkline through the given values.
export function sparklinePath(values, width = 100, height = 28) {
  if (!Array.isArray(values)) {
    return '';
  }

  const points = values.filter((value) => !isUnusable(value));
  if (points.length < 2) {
    return '';
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  // A flat series has no range to scale against; draw it down the middle.
  const span = max - min || 1;
  const step = width / (points.length - 1);

  return points
    .map((value, index) => {
      const x = index * step;
      const y = height - ((value - min) / span) * height;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}
