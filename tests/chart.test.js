import test from 'node:test';
import assert from 'node:assert/strict';

import { axisDecimals, buildChartModel, nearestPointIndex, niceTicks } from '../src/lib/chart.js';

const DAY = 86400000;

// Builds `count` daily points starting at `start`.
function series(count, start = 1764547200000, value = (i) => 0.11 + i * 0.001) {
  return Array.from({ length: count }, (_, i) => [start + i * DAY, value(i)]);
}

test('niceTicks produces round, evenly spaced values', () => {
  const { ticks } = niceTicks(0.1109, 0.1162, 5);

  assert.ok(ticks.length >= 2);
  const gaps = ticks.slice(1).map((t, i) => Number((t - ticks[i]).toPrecision(10)));
  assert.equal(new Set(gaps).size, 1, 'every gap should be identical');
});

test('niceTicks brackets the data range', () => {
  const { ticks, lower, upper } = niceTicks(0.1109, 0.1162, 5);
  assert.ok(lower <= 0.1109, 'lower bound must not clip the minimum');
  assert.ok(upper >= 0.1162, 'upper bound must not clip the maximum');
  assert.equal(ticks[0], lower);
  assert.equal(ticks[ticks.length - 1], upper);
});

test('niceTicks opens a window around a flat series', () => {
  // Dividing by a zero range would otherwise put the line on an edge.
  const { ticks, lower, upper } = niceTicks(5, 5, 5);
  assert.ok(upper > lower);
  assert.ok(ticks.includes(5));
});

test('niceTicks tolerates non-finite input', () => {
  const { ticks } = niceTicks(NaN, Infinity, 5);
  assert.deepEqual(ticks, [0, 1]);
});

test('buildChartModel needs at least two usable points', () => {
  assert.equal(buildChartModel(null), null);
  assert.equal(buildChartModel(undefined), null);
  assert.equal(buildChartModel([]), null);
  assert.equal(buildChartModel(series(1)), null);
});

test('buildChartModel discards malformed pairs', () => {
  // A NaN coordinate would otherwise poison the whole path string.
  const model = buildChartModel([
    [1764547200000, 0.11],
    [NaN, 0.12],
    [1764720000000, null],
    'nonsense',
    [1764806400000, 0.13],
  ]);

  assert.ok(model);
  assert.equal(model.points.length, 2);
  assert.ok(!model.linePath.includes('NaN'));
});

test('buildChartModel spans the plot area horizontally', () => {
  const model = buildChartModel(series(8), { width: 800, height: 320 });

  assert.equal(model.points[0].x, model.plot.left);
  assert.ok(Math.abs(model.points[model.points.length - 1].x - model.plot.right) < 0.001);
});

test('buildChartModel maps the highest value above the lowest', () => {
  const model = buildChartModel(series(8));
  const highest = model.points.reduce((a, b) => (a.value > b.value ? a : b));
  const lowest = model.points.reduce((a, b) => (a.value < b.value ? a : b));

  // SVG y grows downward, so a larger value sits at a smaller y.
  assert.ok(highest.y < lowest.y);
  assert.ok(highest.y >= model.plot.top);
  assert.ok(lowest.y <= model.plot.bottom);
});

test('buildChartModel closes the area path along the baseline', () => {
  const model = buildChartModel(series(5));
  assert.ok(model.areaPath.startsWith('M'));
  assert.ok(model.areaPath.endsWith('Z'), 'area must be a closed shape');
  assert.ok(model.areaPath.includes(model.plot.bottom.toFixed(2)));
});

test('buildChartModel never repeats a consecutive x-axis label', () => {
  // Guards the duplicate-label bug: a 7-day range returns eight points.
  const sameDayTail = [...series(7), [1764547200000 + 6 * DAY + 3600000, 0.118]];
  const model = buildChartModel(sameDayTail, { xTickCount: 8 });

  const labels = model.xTicks.map((tick) => tick.label);
  labels.slice(1).forEach((label, i) => {
    assert.notEqual(label, labels[i], `label "${label}" repeated consecutively`);
  });
});

test('buildChartModel labels intraday ranges with times', () => {
  const hourly = Array.from({ length: 6 }, (_, i) => [
    1764547200000 + i * 3600000,
    0.11 + i * 0.001,
  ]);

  const dateLabels = buildChartModel(hourly, { withTime: false }).xTicks.map((t) => t.label);
  const timeLabels = buildChartModel(hourly, { withTime: true }).xTicks.map((t) => t.label);

  // Within one day, date labels collapse to a single tick; times do not.
  assert.ok(timeLabels.length > dateLabels.length);
});

test('buildChartModel reports direction from first to last', () => {
  assert.equal(buildChartModel(series(5)).isPositive, true);
  assert.equal(buildChartModel(series(5, undefined, (i) => 1 - i * 0.1)).isPositive, false);
});

test('buildChartModel keeps a flat series inside the plot area', () => {
  const flat = buildChartModel(series(5, undefined, () => 0.5));
  assert.ok(flat);
  flat.points.forEach((point) => {
    assert.ok(Number.isFinite(point.y));
    assert.ok(point.y >= flat.plot.top && point.y <= flat.plot.bottom);
  });
});

test('nearestPointIndex finds the closest point to a position', () => {
  const { points } = buildChartModel(series(5), { width: 800 });

  assert.equal(nearestPointIndex(points, points[0].x), 0);
  assert.equal(nearestPointIndex(points, points[3].x + 1), 3);
  assert.equal(nearestPointIndex(points, -500), 0, 'clamps to the left');
  assert.equal(nearestPointIndex(points, 99999), points.length - 1, 'clamps to the right');
});

test('nearestPointIndex reports -1 when there is nothing to hit', () => {
  assert.equal(nearestPointIndex([], 10), -1);
  assert.equal(nearestPointIndex(null, 10), -1);
});

test('axisDecimals writes every tick to one precision', () => {
  // 0.110, 0.112 … 0.120 rather than 0.11, 0.112, 0.12.
  assert.equal(axisDecimals([0.11, 0.112, 0.114, 0.116, 0.118, 0.12]), 3);
  assert.equal(axisDecimals([0, 1000, 2000]), 0);
  assert.equal(axisDecimals([0, 0.5, 1]), 1);
});

test('axisDecimals falls back safely on degenerate input', () => {
  assert.equal(axisDecimals([]), 2);
  assert.equal(axisDecimals([5]), 2);
  assert.equal(axisDecimals(null), 2);
  assert.equal(axisDecimals([3, 3]), 2, 'a zero step has no implied precision');
});
