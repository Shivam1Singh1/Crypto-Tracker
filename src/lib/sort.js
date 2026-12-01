// Sorting rules for the market table.

// Sortable columns, mapped to the field each one reads.
export const SORT_COLUMNS = {
  rank: { field: 'market_cap_rank', label: '#', defaultDirection: 'asc' },
  name: { field: 'name', label: 'Coins', defaultDirection: 'asc' },
  price: { field: 'current_price', label: 'Price', defaultDirection: 'desc' },
  change: {
    field: 'price_change_percentage_24h',
    label: '24H %',
    defaultDirection: 'desc',
  },
  marketCap: { field: 'market_cap', label: 'Market Cap', defaultDirection: 'desc' },
};

// Column the table is ordered by before the visitor chooses one.
export const DEFAULT_SORT = { column: 'rank', direction: 'asc' };

// True when a value cannot participate in an ordering.
function isMissing(value) {
  return value === null || value === undefined || (typeof value === 'number' && !Number.isFinite(value));
}

// Returns a new array ordered by the given column.
export function sortCoins(coins, column, direction) {
  if (!Array.isArray(coins)) {
    return [];
  }

  const config = SORT_COLUMNS[column];
  if (!config) {
    return [...coins];
  }

  const multiplier = direction === 'asc' ? 1 : -1;

  return [...coins].sort((a, b) => {
    const left = a?.[config.field];
    const right = b?.[config.field];

    const leftMissing = isMissing(left);
    const rightMissing = isMissing(right);
    if (leftMissing && rightMissing) return 0;
    if (leftMissing) return 1;
    if (rightMissing) return -1;

    if (typeof left === 'string' && typeof right === 'string') {
      return left.localeCompare(right) * multiplier;
    }

    return (left - right) * multiplier;
  });
}

// Works out the next sort state when a column header is clicked.
export function nextSortState(current, column) {
  if (!SORT_COLUMNS[column]) {
    return current;
  }

  if (current.column === column) {
    return { column, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  }

  return { column, direction: SORT_COLUMNS[column].defaultDirection };
}
