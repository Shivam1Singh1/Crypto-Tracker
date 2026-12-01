import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_THEME,
  THEMES,
  isTheme,
  nextTheme,
  resolveInitialTheme,
  systemPrefersDark,
} from '../src/lib/theme.js';

test('isTheme accepts only the two known themes', () => {
  assert.equal(isTheme('light'), true);
  assert.equal(isTheme('dark'), true);
  assert.equal(isTheme('Dark'), false, 'matching is case sensitive');
  assert.equal(isTheme('sepia'), false);
  assert.equal(isTheme(null), false);
  assert.equal(isTheme(undefined), false);
  assert.equal(isTheme(''), false);
});

test('resolveInitialTheme prefers an explicit stored choice', () => {
  // A stored choice outranks the system setting in both directions.
  assert.equal(resolveInitialTheme('light', true), THEMES.light);
  assert.equal(resolveInitialTheme('dark', false), THEMES.dark);
});

test('resolveInitialTheme follows the system when nothing is stored', () => {
  assert.equal(resolveInitialTheme(null, true), THEMES.dark);
  assert.equal(resolveInitialTheme(null, false), THEMES.light);
  assert.equal(resolveInitialTheme(undefined, false), THEMES.light);
});

test('resolveInitialTheme ignores a corrupt stored value', () => {
  // A stale entry must not pin the app to a theme that does not exist.
  assert.equal(resolveInitialTheme('neon', true), THEMES.dark);
  assert.equal(resolveInitialTheme(42, false), THEMES.light);
  assert.equal(resolveInitialTheme({}, false), THEMES.light);
});

test('resolveInitialTheme falls back when no preference can be read', () => {
  // null from `systemPrefersDark` is not the same as "prefers light".
  assert.equal(resolveInitialTheme(null, null), DEFAULT_THEME);
  assert.equal(resolveInitialTheme(null, undefined), DEFAULT_THEME);
});

test('nextTheme alternates and is its own inverse', () => {
  assert.equal(nextTheme(THEMES.dark), THEMES.light);
  assert.equal(nextTheme(THEMES.light), THEMES.dark);
  assert.equal(nextTheme(nextTheme(THEMES.dark)), THEMES.dark);
});

test('nextTheme recovers from an unknown current value', () => {
  // Not-dark is treated as light, so the toggle always lands valid.
  assert.equal(nextTheme('nonsense'), THEMES.dark);
  assert.equal(nextTheme(null), THEMES.dark);
});

test('systemPrefersDark returns null when matchMedia is unavailable', () => {
  assert.equal(globalThis.window, undefined, 'no window in this runtime');
  assert.equal(systemPrefersDark(), null);
});

test('systemPrefersDark reports the media query result', () => {
  const previous = globalThis.window;
  try {
    globalThis.window = { matchMedia: (q) => ({ matches: q.includes('dark') }) };
    assert.equal(systemPrefersDark(), true);

    globalThis.window = { matchMedia: () => ({ matches: false }) };
    assert.equal(systemPrefersDark(), false);
  } finally {
    globalThis.window = previous;
  }
});

test('systemPrefersDark survives a matchMedia that throws', () => {
  const previous = globalThis.window;
  try {
    globalThis.window = {
      matchMedia() {
        throw new Error('blocked');
      },
    };
    assert.equal(systemPrefersDark(), null);
  } finally {
    globalThis.window = previous;
  }
});

test('the default theme is one the app understands', () => {
  assert.ok(isTheme(DEFAULT_THEME));
});
