import test from 'node:test';
import assert from 'node:assert/strict';

import { STORAGE_KEYS, readJson, writeJson } from '../src/lib/storage.js';

// No `localStorage` here, so these also cover the unavailable path.

// Installs a minimal in-memory `localStorage` on `globalThis.window`.
function stubStorage(options = {}) {
  const { throwOnWrite = false, throwOnRead = false, initial = {} } = options;
  const data = new Map(Object.entries(initial));
  const previous = globalThis.window;

  globalThis.window = {
    localStorage: {
      getItem(key) {
        if (throwOnRead) {
          throw new Error('storage read blocked');
        }
        return data.has(key) ? data.get(key) : null;
      },
      setItem(key, value) {
        if (throwOnWrite) {
          throw new Error('quota exceeded');
        }
        data.set(key, value);
      },
    },
  };

  return () => {
    globalThis.window = previous;
  };
}

test('readJson returns the fallback when storage is unavailable', () => {
  assert.equal(globalThis.window, undefined, 'no window in this runtime');
  assert.deepEqual(readJson(STORAGE_KEYS.watchlist, []), []);
  assert.equal(readJson(STORAGE_KEYS.currency, 'usd'), 'usd');
});

test('writeJson reports failure instead of throwing when storage is unavailable', () => {
  assert.equal(writeJson(STORAGE_KEYS.currency, 'eur'), false);
});

test('writeJson then readJson round-trips a value', () => {
  const restore = stubStorage();
  try {
    assert.equal(writeJson(STORAGE_KEYS.watchlist, ['bitcoin', 'solana']), true);
    assert.deepEqual(readJson(STORAGE_KEYS.watchlist, []), ['bitcoin', 'solana']);
  } finally {
    restore();
  }
});

test('readJson returns the fallback for a missing key', () => {
  const restore = stubStorage();
  try {
    assert.equal(readJson('crypto-tracker:absent', 'default'), 'default');
  } finally {
    restore();
  }
});

test('readJson returns the fallback for corrupt JSON', () => {
  // A hand-edited or truncated value must not break rendering.
  const restore = stubStorage({ initial: { [STORAGE_KEYS.watchlist]: '{not json' } });
  try {
    assert.deepEqual(readJson(STORAGE_KEYS.watchlist, []), []);
  } finally {
    restore();
  }
});

test('readJson survives storage that throws on access', () => {
  // Safari in private mode and blocked third-party storage both throw.
  const restore = stubStorage({ throwOnRead: true });
  try {
    assert.deepEqual(readJson(STORAGE_KEYS.watchlist, ['fallback']), ['fallback']);
  } finally {
    restore();
  }
});

test('writeJson survives a quota error', () => {
  const restore = stubStorage({ throwOnWrite: true });
  try {
    assert.equal(writeJson(STORAGE_KEYS.watchlist, ['bitcoin']), false);
  } finally {
    restore();
  }
});

test('storage keys are namespaced to avoid collisions on the origin', () => {
  Object.values(STORAGE_KEYS).forEach((key) => {
    assert.ok(key.startsWith('crypto-tracker:'), `${key} should be namespaced`);
  });
});

test('readJson preserves falsy stored values rather than replacing them', () => {
  const restore = stubStorage({ initial: { 'crypto-tracker:zero': '0' } });
  try {
    assert.equal(readJson('crypto-tracker:zero', 99), 0);
  } finally {
    restore();
  }
});
