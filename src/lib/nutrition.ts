import type { Activity, FoodItem, GoalKind, Nutrients, Profile } from './types';

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

const round1 = (n: number) => Math.round(n * 10) / 10;

export const toNumber = (v: unknown): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Rescales every nutrient of an item proportionally to a new weight. */
export function scaleItem(item: FoodItem, grams: number): FoodItem {
  const g = Math.max(0, grams);
  if (item.grams <= 0) return { ...item, grams: g };
  const f = g / item.grams;
  return {
    ...item,
    grams: g,
    kcal: Math.round(item.kcal * f),
    protein: round1(item.protein * f),
    carbs: round1(item.carbs * f),
    fat: round1(item.fat * f),
  };
}

export function sumNutrients(items: Nutrients[]): Nutrients {
  const t = items.reduce(
    (a, i) => ({
      kcal: a.kcal + (i.kcal || 0),
      protein: a.protein + (i.protein || 0),
      carbs: a.carbs + (i.carbs || 0),
      fat: a.fat + (i.fat || 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return { kcal: Math.round(t.kcal), protein: round1(t.protein), carbs: round1(t.carbs), fat: round1(t.fat) };
}

/** Builds an item from nutrients given per 100 g. */
export function itemFromPer100(name: string, grams: number, per100: Nutrients): FoodItem {
  const f = grams / 100;
  return {
    id: uid(),
    name,
    grams,
    kcal: Math.round(per100.kcal * f),
    protein: round1(per100.protein * f),
    carbs: round1(per100.carbs * f),
    fat: round1(per100.fat * f),
  };
}

/** Normalises loosely-typed data (AI output, imports) into a valid item. */
export function sanitizeItem(raw: Partial<Record<keyof FoodItem, unknown>>): FoodItem {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
    name: String(raw.name ?? '').trim() || 'Ingrediente',
    grams: Math.round(toNumber(raw.grams)),
    kcal: Math.round(toNumber(raw.kcal)),
    protein: round1(toNumber(raw.protein)),
    carbs: round1(toNumber(raw.carbs)),
    fat: round1(toNumber(raw.fat)),
  };
}

export const ACTIVITY: Record<Activity, { label: string; hint: string; factor: number }> = {
  sedentary: { label: 'Sedentaria', hint: 'Trabajo sentado, poco ejercicio', factor: 1.2 },
  light: { label: 'Ligera', hint: '1–3 días de ejercicio por semana', factor: 1.375 },
  moderate: { label: 'Moderada', hint: '3–5 días de ejercicio por semana', factor: 1.55 },
  high: { label: 'Alta', hint: '6–7 días de ejercicio por semana', factor: 1.725 },
  athlete: { label: 'Muy alta', hint: 'Entrenos dobles o trabajo físico', factor: 1.9 },
};

export const GOALS: Record<GoalKind, { label: string; factor: number }> = {
  lose: { label: 'Perder grasa', factor: 0.8 },
  'lose-slow': { label: 'Perder poco a poco', factor: 0.9 },
  maintain: { label: 'Mantener', factor: 1 },
  gain: { label: 'Ganar músculo', factor: 1.1 },
};

/** Mifflin–St Jeor BMR, activity multiplier and goal adjustment. */
export function computeTargets(p: Profile) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const tdee = bmr * ACTIVITY[p.activity].factor;
  const kcal = Math.round((tdee * GOALS[p.goal].factor) / 10) * 10;
  const proteinPerKg = p.goal === 'lose' || p.goal === 'lose-slow' || p.goal === 'gain' ? 2 : 1.6;
  const protein = Math.round(p.weight * proteinPerKg);
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, carbs, fat };
}
