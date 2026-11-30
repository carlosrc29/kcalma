import { useSyncExternalStore } from 'react';
import type { Settings, Theme } from './types';

const KEY = 'kcalma.settings';

export const DEFAULT_MODEL = 'gemini-4-hydrogen';

export const MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (recomendado, plan gratuito)' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (plan gratuito)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (más rápido)' },
];

export const DEFAULT_SETTINGS: Settings = {
  kcalGoal: 2000,
  proteinGoal: 120,
  carbsGoal: 220,
  fatGoal: 65,
  apiKey: '',
  model: DEFAULT_MODEL,
  theme: 'auto',
};

const listeners = new Set<() => void>();
let cache: Settings = load();

function load(): Settings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export const getSettings = () => cache;

export function updateSettings(patch: Partial<Settings>) {
  cache = { ...cache, ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  if (patch.theme) applyTheme(cache.theme);
  listeners.forEach((l) => l());
}

export const isConfigured = () => localStorage.getItem(KEY) !== null;

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => cache,
  );
}

const dark = () => matchMedia('(prefers-color-scheme: dark)').matches;

export function applyTheme(theme: Theme) {
  const t = theme === 'auto' ? (dark() ? 'dark' : 'light') : theme;
  document.documentElement.dataset.theme = t;
  const color = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color || '#F2ECDF');
}

export function watchSystemTheme() {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (cache.theme === 'auto') applyTheme('auto');
  });
}
