import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SORT,
  SORT_COLUMNS,
  nextSortState,
  sortCoins,
} from '../src/lib/sort.js';

// Minimal coin shapes carrying only the sorted fields.
const COINS = [
  { id: 'b', name: 'Bitcoin', market_cap_rank: 1, current_price: 67000, price_change_percentage_24h: 1.2, market_cap: 1.3e12 },
  { id: 'e', name: 'Ethereum', market_cap_rank: 2, current_price: 3500, price_change_percentage_24h: -0.8, market_cap: 4.2e11 },
  { id: 'a', name: 'Avalanche', market_cap_rank: 12, current_price: 35, price_change_percentage_24h: 4.5, market_cap: 1.3e10 },
];

test('sortCoins orders numerically in both directions', () => {
  const asc = sortCoins(COINS, 'price', 'asc').map((c) => c.id);
  const desc = sortCoins(COINS, 'price', 'desc').map((c) => c.id);

  assert.deepEqual(asc, ['a', 'e', 'b']);
  assert.deepEqual(desc, ['b', 'e', 'a']);
});

test('sortCoins orders strings alphabetically', () => {
  assert.deepEqual(
    sortCoins(COINS, 'name', 'asc').map((c) => c.id),
    ['a', 'b', 'e']
  );
});

test('sortCoins handles negative percentage changes', () => {
  assert.deepEqual(
    sortCoins(COINS, 'change', 'desc').map((c) => c.id),
    ['a', 'b', 'e']
  );
});

test('sortCoins does not mutate its input', () => {
  const original = COINS.map((coin) => coin.id);
  sortCoins(COINS, 'price', 'desc');
  assert.deepEqual(
    COINS.map((coin) => coin.id),
    original
  );
});

test('sortCoins pushes coins with missing figures to the end in both directions', () => {
  // Reversing the sort must not fill the top of the table with blanks.
  const withGaps = [
    { id: 'has', current_price: 10 },
    { id: 'null', current_price: null },
    { id: 'absent' },
    { id: 'nan', current_price: NaN },
  ];

  assert.equal(sortCoins(withGaps, 'price', 'asc')[0].id, 'has');
  assert.equal(sortCoins(withGaps, 'price', 'desc')[0].id, 'has');
  assert.equal(sortCoins(withGaps, 'price', 'asc').length, 4, 'nothing is dropped');
});

test('sortCoins tolerates non-array and unknown-column input', () => {
  assert.deepEqual(sortCoins(null, 'price', 'asc'), []);
  assert.deepEqual(sortCoins(undefined, 'price', 'asc'), []);
  assert.deepEqual(
    sortCoins(COINS, 'not-a-column', 'asc').map((c) => c.id),
    COINS.map((c) => c.id),
    'an unknown column leaves the order untouched'
  );
});

test('nextSortState flips direction when the active column is reclicked', () => {
  const first = nextSortState({ column: 'price', direction: 'desc' }, 'price');
  assert.deepEqual(first, { column: 'price', direction: 'asc' });

  const second = nextSortState(first, 'price');
  assert.deepEqual(second, { column: 'price', direction: 'desc' });
});

test('nextSortState starts a new column at its natural direction', () => {
  // Rank reads best ascending; market cap and price read best descending.
  assert.deepEqual(nextSortState(DEFAULT_SORT, 'marketCap'), {
    column: 'marketCap',
    direction: 'desc',
  });
  assert.deepEqual(nextSortState({ column: 'price', direction: 'asc' }, 'rank'), {
    column: 'rank',
    direction: 'asc',
  });
});

test('nextSortState ignores an unknown column', () => {
  const current = { column: 'rank', direction: 'asc' };
  assert.equal(nextSortState(current, 'nonsense'), current);
});

test('every sortable column declares a field and a default direction', () => {
  Object.entries(SORT_COLUMNS).forEach(([key, config]) => {
    assert.equal(typeof config.field, 'string', `${key} needs a field`);
    assert.ok(config.field.length > 0, `${key} field must not be empty`);
    assert.ok(
      ['asc', 'desc'].includes(config.defaultDirection),
      `${key} needs a valid default direction`
    );
  });
});

test('the default sort refers to a real column', () => {
  assert.ok(SORT_COLUMNS[DEFAULT_SORT.column]);
});
