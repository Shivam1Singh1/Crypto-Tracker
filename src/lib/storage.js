// Thin, failure-tolerant wrapper around `localStorage`.

// Namespace prefix, so keys cannot collide with anything else on the origin.
const PREFIX = 'crypto-tracker';

export const STORAGE_KEYS = {
  watchlist: `${PREFIX}:watchlist`,
  currency: `${PREFIX}:currency`,
  theme: `${PREFIX}:theme`,
};

function getStore() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    // Accessing the property itself can throw when storage is blocked.
    return null;
  }
}

// Reads and parses a JSON value.
export function readJson(key, fallback) {
  const store = getStore();
  if (!store) {
    return fallback;
  }

  try {
    const raw = store.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    // Corrupt or hand-edited value; treat it as absent.
    return fallback;
  }
}

// Serialises and stores a value.
export function writeJson(key, value) {
  const store = getStore();
  if (!store) {
    return false;
  }

  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
