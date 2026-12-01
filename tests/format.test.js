import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercentage,
  formatTime,
  sparklinePath,
  toChartRows,
} from '../src/lib/format.js';

// Display logic that once put `undefined` and `NaN` on screen.

test('formatCurrency prefixes the currency symbol', () => {
  assert.equal(formatCurrency(100, '$'), '$100.00');
  assert.equal(formatCurrency(100, '₹'), '₹100.00');
});

test('formatCurrency always shows both decimals at or above one unit', () => {
  // Keeps a column of prices aligned instead of ragged.
  assert.equal(formatCurrency(67000.5, '$'), '$67,000.50');
  assert.equal(formatCurrency(1.5, '$'), '$1.50');
});

test('formatCurrency groups thousands', () => {
  // Asserted loosely: the separator character is locale dependent.
  const formatted = formatCurrency(1234567, '$');
  assert.ok(formatted.startsWith('$'));
  assert.notEqual(formatted, '—');
  assert.ok(formatted.length > 11, 'should include group separators');
});

test('formatCurrency keeps more decimals for sub-unit prices', () => {
  // Sub-unit coins would all render identically at two decimals.
  assert.equal(formatCurrency(0.5, '$'), '$0.5');
  assert.ok(formatCurrency(0.00001234, '$').startsWith('$0.0000123'));
  assert.notEqual(
    formatCurrency(0.004321, '$'),
    '$0.00',
    'a small price must not round away to zero'
  );
});

test('formatCurrency falls back to a dash for missing values', () => {
  // CoinGecko omits these for coins it does not price in the currency.
  assert.equal(formatCurrency(null, '$'), '—');
  assert.equal(formatCurrency(undefined, '$'), '—');
  assert.equal(formatCurrency(NaN, '$'), '—');
  assert.equal(formatCurrency(Infinity, '$'), '—');
});

test('formatCurrency handles zero rather than treating it as missing', () => {
  assert.equal(formatCurrency(0, '$'), '$0.00');
});

test('formatCompactCurrency abbreviates by magnitude', () => {
  assert.equal(formatCompactCurrency(1.29e12, '$'), '$1.29T');
  assert.equal(formatCompactCurrency(45.5e9, '$'), '$45.50B');
  assert.equal(formatCompactCurrency(2.3e6, '$'), '$2.30M');
  assert.equal(formatCompactCurrency(5400, '$'), '$5.40K');
});

test('formatCompactCurrency drops a decimal above 100 to keep width stable', () => {
  assert.equal(formatCompactCurrency(250e9, '$'), '$250.0B');
});

test('formatCompactCurrency defers to full formatting below one thousand', () => {
  assert.equal(formatCompactCurrency(999, '$'), '$999.00');
});

test('formatCompactCurrency handles negatives and missing values', () => {
  assert.equal(formatCompactCurrency(-2.5e9, '$'), '$-2.50B');
  assert.equal(formatCompactCurrency(null, '$'), '—');
});

test('formatNumber renders a whole count', () => {
  assert.equal(formatNumber(null), '—');
  const formatted = formatNumber(19876543);
  assert.ok(formatted.length >= 8);
  assert.ok(!formatted.includes('.'), 'supply should not carry decimals');
});

test('formatPercentage renders two decimals with an explicit sign', () => {
  // The sign matters because colour alone does not convey direction to everyone reading the table.
  assert.equal(formatPercentage(2.3456), '+2.35%');
  assert.equal(formatPercentage(5), '+5.00%');
  assert.equal(formatPercentage(-1.042), '-1.04%');
});

test('formatPercentage rounds negatives toward the nearest value', () => {
  // Math.floor biased negatives away from zero: -2.344 became -2.35.
  assert.equal(formatPercentage(-2.344), '-2.34%');
});

test('formatPercentage treats zero as unsigned', () => {
  assert.equal(formatPercentage(0), '0.00%');
});

test('formatPercentage falls back to a dash for missing values', () => {
  assert.equal(formatPercentage(null), '—');
  assert.equal(formatPercentage(undefined), '—');
  assert.equal(formatPercentage(NaN), '—');
});

test('formatTime rejects unusable input', () => {
  assert.equal(formatTime(null), '—');
  assert.equal(formatTime(undefined), '—');
  assert.equal(formatTime(new Date('not a date')), '—');
});

test('formatTime renders a Date and a timestamp alike', () => {
  const stamp = 1717236000000;
  assert.equal(formatTime(stamp), formatTime(new Date(stamp)));
  assert.notEqual(formatTime(stamp), '—');
});

test('toChartRows always returns a header row', () => {
  assert.deepEqual(toChartRows(null), [['Date', 'Price']]);
  assert.deepEqual(toChartRows(undefined), [['Date', 'Price']]);
  assert.deepEqual(toChartRows({}), [['Date', 'Price']]);
});

test('toChartRows tolerates a non-array prices field', () => {
  // Guards against an error payload reaching the chart.
  assert.deepEqual(toChartRows({ prices: 'unavailable' }), [['Date', 'Price']]);
});

test('toChartRows maps each price point to a labelled row', () => {
  const rows = toChartRows({
    prices: [
      [1717200000000, 67000.5],
      [1717286400000, 68250.25],
    ],
  });

  assert.equal(rows.length, 3, 'header row plus one row per price point');
  assert.deepEqual(rows[0], ['Date', 'Price']);

  // Dates are rendered in the viewer's timezone, so only the shape and the price are asserted here.
  assert.equal(typeof rows[1][0], 'string');
  assert.ok(rows[1][0].length > 0);
  assert.equal(rows[1][1], 67000.5);
  assert.equal(rows[2][1], 68250.25);
});

test('toChartRows labels intraday points with a time', () => {
  // Two points on the same day must not share an identical label.
  const sameDay = {
    prices: [
      [1717200000000, 1],
      [1717221600000, 2],
    ],
  };

  const dateLabels = toChartRows(sameDay, false)
    .slice(1)
    .map((row) => row[0]);
  const timeLabels = toChartRows(sameDay, true)
    .slice(1)
    .map((row) => row[0]);

  assert.equal(dateLabels[0], dateLabels[1], 'date labels collide within a day');
  assert.notEqual(timeLabels[0], timeLabels[1], 'time labels stay distinct');
});

test('sparklinePath needs at least two usable points', () => {
  assert.equal(sparklinePath(null), '');
  assert.equal(sparklinePath(undefined), '');
  assert.equal(sparklinePath([]), '');
  assert.equal(sparklinePath([5]), '');
  assert.equal(sparklinePath([5, null]), '', 'nulls are discarded before counting');
});

test('sparklinePath spans the full width and height', () => {
  const path = sparklinePath([0, 50, 100], 100, 28);

  assert.ok(path.startsWith('M0.00,'), 'starts at the left edge');
  assert.ok(path.includes('L100.00,'), 'reaches the right edge');
  // Highest value sits at y=0, lowest at y=height — SVG y grows downward.
  assert.ok(path.includes(',0.00'), 'maximum touches the top');
  assert.ok(path.includes(',28.00'), 'minimum touches the bottom');
});

test('sparklinePath normalises to the series own range', () => {
  // A $4 coin and a $40,000 coin should give the same shape.
  const small = sparklinePath([1, 2, 3]);
  const large = sparklinePath([10000, 20000, 30000]);
  assert.equal(small, large);
});

test('sparklinePath draws a flat series without dividing by zero', () => {
  const path = sparklinePath([7, 7, 7], 100, 28);
  assert.ok(path.length > 0);
  assert.ok(!path.includes('NaN'), 'a zero range must not produce NaN coordinates');
});

test('sparklinePath emits one command per point', () => {
  const path = sparklinePath([1, 2, 3, 4, 5]);
  assert.equal(path.split(' ').length, 5);
  assert.equal((path.match(/M/g) ?? []).length, 1, 'only the first point is a moveto');
});
