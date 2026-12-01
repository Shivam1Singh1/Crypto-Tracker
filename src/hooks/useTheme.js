import { useCallback, useEffect, useState } from 'react';
import { readJson, writeJson, STORAGE_KEYS } from '../lib/storage';
import { isTheme, nextTheme, resolveInitialTheme, systemPrefersDark } from '../lib/theme';

// Owns the active theme: reads, applies and persists it.
export function useTheme() {
  const [theme, setTheme] = useState(() =>
    resolveInitialTheme(readJson(STORAGE_KEYS.theme, null), systemPrefersDark())
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    // Themes native scrollbars and controls, beyond the reach of CSS vars.
    root.style.colorScheme = theme;
    writeJson(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    // A stored choice wins, so this only matters before the first toggle.
    if (isTheme(readJson(STORAGE_KEYS.theme, null))) {
      return undefined;
    }

    let query;
    try {
      query = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return undefined;
    }

    const handleChange = (event) => setTheme(event.matches ? 'dark' : 'light');
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = useCallback(() => setTheme(nextTheme), []);

  return { theme, toggleTheme };
}
