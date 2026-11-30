import { db } from './db';
import { sanitizeItem } from './nutrition';
import { getSettings, updateSettings } from './settings';
import type { Entry, Favorite, Settings } from './types';
import { isValidDay } from './dates';

interface Backup {
  app: 'kcalma';
  version: 1;
  exportedAt: string;
  settings: Omit<Settings, 'apiKey'>;
  entries: Entry[];
  favorites: Favorite[];
}

export async function exportBackup(): Promise<Blob> {
  const { apiKey: _omit, ...settings } = getSettings();
  void _omit;
  const backup: Backup = {
    app: 'kcalma',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    entries: await db.entries.toArray(),
    favorites: await db.favorites.toArray(),
  };
  return new Blob([JSON.stringify(backup)], { type: 'application/json' });
}

/** Merges a backup into the current data (same ids are overwritten). */
export async function importBackup(file: Blob): Promise<{ entries: number; favorites: number }> {
  let data: Partial<Backup>;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('El archivo no es una copia de seguridad válida.');
  }
  if (data.app !== 'kcalma' || !Array.isArray(data.entries)) {
    throw new Error('El archivo no es una copia de seguridad de Kcalma.');
  }
  const entries: Entry[] = data.entries
    .filter((e) => e && typeof e.id === 'string' && isValidDay(e.date))
    .map((e) => ({ ...e, items: (e.items ?? []).map(sanitizeItem) }));
  const favorites: Favorite[] = (data.favorites ?? [])
    .filter((f) => f && typeof f.id === 'string')
    .map((f) => ({ ...f, items: (f.items ?? []).map(sanitizeItem) }));

  await db.transaction('rw', db.entries, db.favorites, async () => {
    await db.entries.bulkPut(entries);
    await db.favorites.bulkPut(favorites);
  });
  if (data.settings) {
    const { apiKey: _ignored, ...rest } = data.settings as Settings;
    void _ignored;
    updateSettings(rest);
  }
  return { entries: entries.length, favorites: favorites.length };
}

export async function wipeAll() {
  await db.transaction('rw', db.entries, db.favorites, async () => {
    await db.entries.clear();
    await db.favorites.clear();
  });
}
