import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialTheme, toggleTheme, saveTheme, THEME_STORAGE_KEY } from '../src/theme.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('resolveInitialTheme respects prefers-color-scheme on first visit and saved preference after', () => {
  const empty = memoryStorage();
  assert.equal(resolveInitialTheme(empty, true), 'light');
  assert.equal(resolveInitialTheme(empty, false), 'dark');
  saveTheme(empty, 'light');
  assert.equal(resolveInitialTheme(empty, false), 'light');
  assert.equal(empty.getItem(THEME_STORAGE_KEY), 'light');
});

test('toggleTheme switches between light and dark', () => {
  assert.equal(toggleTheme('dark'), 'light');
  assert.equal(toggleTheme('light'), 'dark');
});
