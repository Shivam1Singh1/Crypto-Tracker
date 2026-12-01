// Geometry for the price chart.

// Chooses "round" tick values covering a range.
export function niceTicks(min, max, targetCount = 5) {
  const count = Math.max(2, Math.floor(targetCount));

  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { ticks: [0, 1], lower: 0, upper: 1 };
  }

  // A flat series has no range to divide; open a window around it.
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 1;
    return { ticks: [min - pad, min, min + pad], lower: min - pad, upper: min + pad };
  }

  const rawStep = (max - min) / (count - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalised = rawStep / magnitude;

  let niceStep;
  if (normalised <= 1) niceStep = 1;
  else if (normalised <= 2) niceStep = 2;
  else if (normalised <= 5) niceStep = 5;
  else niceStep = 10;
  niceStep *= magnitude;

  const start = Math.floor(min / niceStep) * niceStep;
  const steps = Math.ceil((Math.ceil(max / niceStep) * niceStep - start) / niceStep);

  const ticks = [];
  // Multiplying from the start keeps float drift out of the labels.
  for (let i = 0; i <= steps; i += 1) {
    ticks.push(start + i * niceStep);
  }

  // Bounds come from the ticks, so scale and gridlines share a basis.
  return { ticks, lower: ticks[0], upper: ticks[ticks.length - 1] };
}

// Number of decimal places needed to write every tick at the same width.
export function axisDecimals(ticks) {
  if (!Array.isArray(ticks) || ticks.length < 2) {
    return 2;
  }

  const step = Math.abs(ticks[1] - ticks[0]);
  if (!Number.isFinite(step) || step === 0) {
    return 2;
  }

  return Math.min(8, Math.max(0, -Math.floor(Math.log10(step))));
}

// Formats one x-axis label.
function axisLabel(timestamp, withTime) {
  const date = new Date(timestamp);
  return withTime
    ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Builds everything the chart component needs to draw a series.
export function buildChartModel(series, options = {}) {
  const {
    width = 800,
    height = 320,
    padding = { top: 16, right: 16, bottom: 34, left: 64 },
    withTime = false,
    xTickCount = 6,
    yTickCount = 5,
  } = options;

  if (!Array.isArray(series)) {
    return null;
  }

  // Discards malformed pairs rather than letting a NaN coordinate silently break the path.
  const clean = series.filter(
    (pair) =>
      Array.isArray(pair) &&
      Number.isFinite(pair[0]) &&
      Number.isFinite(pair[1])
  );

  if (clean.length < 2) {
    return null;
  }

  const values = clean.map((pair) => pair[1]);
  const min = Math.min(...values);
  const max = Math.max(...values);

  const { ticks, lower, upper } = niceTicks(min, max, yTickCount);
  const span = upper - lower || 1;

  const plot = {
    left: padding.left,
    top: padding.top,
    right: width - padding.right,
    bottom: height - padding.bottom,
    width: width - padding.left - padding.right,
    height: height - padding.top - padding.bottom,
  };

  const step = plot.width / (clean.length - 1);

  const points = clean.map(([timestamp, value], index) => ({
    timestamp,
    value,
    x: plot.left + index * step,
    y: plot.top + (1 - (value - lower) / span) * plot.height,
  }));

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(' ');

  // Closed back along the baseline so the area can be filled.
  const areaPath = `${linePath} L${plot.right.toFixed(2)},${plot.bottom.toFixed(
    2
  )} L${plot.left.toFixed(2)},${plot.bottom.toFixed(2)} Z`;

  const yTicks = ticks.map((value) => ({
    value,
    y: plot.top + (1 - (value - lower) / span) * plot.height,
  }));

  // X labels are sampled at an even stride.
  const stride = Math.max(1, Math.round((points.length - 1) / Math.max(1, xTickCount - 1)));
  const xTicks = [];
  let previousLabel = null;
  for (let index = 0; index < points.length; index += stride) {
    const label = axisLabel(points[index].timestamp, withTime);
    if (label !== previousLabel) {
      xTicks.push({ label, x: points[index].x, index });
      previousLabel = label;
    }
  }

  const first = values[0];
  const last = values[values.length - 1];

  return {
    points,
    linePath,
    areaPath,
    yTicks,
    xTicks,
    plot,
    min,
    max,
    first,
    last,
    isPositive: last >= first,
  };
}

// Finds the series point nearest a horizontal position, for hover readouts.
export function nearestPointIndex(points, x) {
  if (!Array.isArray(points) || points.length === 0) {
    return -1;
  }

  let best = 0;
  let bestDistance = Infinity;

  points.forEach((point, index) => {
    const distance = Math.abs(point.x - x);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });

  return best;
}
