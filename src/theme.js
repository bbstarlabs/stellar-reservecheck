export const THEME_STORAGE_KEY = 'reservecheck.theme.v1';

export function resolveInitialTheme(storage, prefersLight = false) {
  try {
    const saved = storage?.getItem?.(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return prefersLight ? 'light' : 'dark';
}

export function toggleTheme(current) {
  return current === 'light' ? 'dark' : 'light';
}

export function saveTheme(storage, theme) {
  const clean = theme === 'light' ? 'light' : 'dark';
  try { storage?.setItem?.(THEME_STORAGE_KEY, clean); } catch {}
  return clean;
}
