import type { Nutrients } from './types';

export interface Product {
  code: string;
  name: string;
  per100: Nutrients;
  serving?: number;
  image?: string;
}

const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export async function fetchProduct(code: string): Promise<Product | null> {
  const clean = code.replace(/\D/g, '');
  if (!clean) return null;
  const url = `https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=product_name,product_name_es,brands,nutriments,serving_quantity,image_front_small_url&lc=es`;
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error('No se ha podido conectar con Open Food Facts.');
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts respondió con un error (${res.status}).`);
  const data = await res.json();
  if (data.status !== 1 || !data.product) return null;
  const p = data.product;
  const n = p.nutriments ?? {};
  const kcal = num(n['energy-kcal_100g']) || num(n['energy_100g']) / 4.184;
  const name = [p.product_name_es || p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(' · ');
  return {
    code: clean,
    name: name || `Producto ${clean}`,
    per100: {
      kcal: Math.round(kcal),
      protein: num(n.proteins_100g),
      carbs: num(n.carbohydrates_100g),
      fat: num(n.fat_100g),
    },
    serving: num(p.serving_quantity) || undefined,
    image: p.image_front_small_url,
  };
}
