import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { sumNutrients } from './nutrition';
import type { Entry, FoodItem, Nutrients } from './types';

export const entryTotals = (e: Entry) => sumNutrients(e.items);

export function useDayEntries(date: string) {
  return useLiveQuery(() => db.entries.where('date').equals(date).sortBy('createdAt'), [date]);
}

/** Totals per day for an inclusive date range. Days without entries are absent. */
export function useRangeTotals(from: string, to: string) {
  return useLiveQuery(async () => {
    const entries = await db.entries.where('date').between(from, to, true, true).toArray();
    const byDay = new Map<string, FoodItem[]>();
    for (const e of entries) {
      const list = byDay.get(e.date) ?? [];
      list.push(...e.items);
      byDay.set(e.date, list);
    }
    const out = new Map<string, Nutrients>();
    byDay.forEach((items, day) => out.set(day, sumNutrients(items)));
    return out;
  }, [from, to]);
}

export interface SavedMeal {
  key: string;
  name: string;
  items: FoodItem[];
  kcal: number;
  favoriteId?: string;
}

export function useSavedMeals() {
  return useLiveQuery(async () => {
    const favs = await db.favorites.orderBy('name').toArray();
    const favorites: SavedMeal[] = favs.map((f) => ({
      key: f.id,
      name: f.name,
      items: f.items,
      kcal: sumNutrients(f.items).kcal,
      favoriteId: f.id,
    }));
    const latest = await db.entries.orderBy('createdAt').reverse().limit(80).toArray();
    const seen = new Set(favs.map((f) => f.name.toLowerCase()));
    const recents: SavedMeal[] = [];
    for (const e of latest) {
      const k = e.name.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      recents.push({ key: e.id, name: e.name, items: e.items, kcal: sumNutrients(e.items).kcal });
      if (recents.length >= 12) break;
    }
    return { favorites, recents };
  }, []);
}
