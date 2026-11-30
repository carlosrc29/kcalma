import Dexie, { type EntityTable } from 'dexie';
import type { Entry, Favorite } from './types';

export const db = new Dexie('kcalma') as Dexie & {
  entries: EntityTable<Entry, 'id'>;
  favorites: EntityTable<Favorite, 'id'>;
};

db.version(1).stores({
  entries: 'id, date, createdAt, name',
  favorites: 'id, name, createdAt',
});
