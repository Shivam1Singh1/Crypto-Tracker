// Theme selection rules.

export const THEMES = { light: 'light', dark: 'dark' };

// Used when there is neither a stored choice nor a readable system preference.
export const DEFAULT_THEME = THEMES.dark;

// True when a value is one of the two themes the app understands.
export function isTheme(value) {
  return value === THEMES.light || value === THEMES.dark;
}

// Decides which theme to start in.
export function resolveInitialTheme(stored, prefersDark) {
  if (isTheme(stored)) {
    return stored;
  }
  if (typeof prefersDark === 'boolean') {
    return prefersDark ? THEMES.dark : THEMES.light;
  }
  return DEFAULT_THEME;
}

// The theme the toggle should switch to.
export function nextTheme(current) {
  return current === THEMES.dark ? THEMES.light : THEMES.dark;
}

// Reads the operating system's colour preference.
export function systemPrefersDark() {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return null;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return null;
  }
}
