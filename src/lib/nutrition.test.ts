import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeTargets, itemFromPer100, sanitizeItem, scaleItem, sumNutrients } from './nutrition';
import { analyzeText, extractText, parseAiJson } from './gemini';

const rice = { id: 'a', name: 'Arroz', grams: 150, kcal: 195, protein: 4, carbs: 42, fat: 0.5 };

describe('nutrition', () => {
  it('scales nutrients proportionally to grams', () => {
    expect(scaleItem(rice, 300)).toMatchObject({ grams: 300, kcal: 390, protein: 8, carbs: 84, fat: 1 });
  });

  it('keeps nutrients when the original weight is unknown', () => {
    expect(scaleItem({ ...rice, grams: 0 }, 100)).toMatchObject({ grams: 100, kcal: 195 });
  });

  it('builds items from per-100 g values and sums them', () => {
    const milk = itemFromPer100('Leche', 250, { kcal: 46, protein: 3.2, carbs: 4.8, fat: 1.6 });
    expect(milk).toMatchObject({ kcal: 115, protein: 8, carbs: 12, fat: 4 });
    expect(sumNutrients([rice, milk])).toEqual({ kcal: 310, protein: 12, carbs: 54, fat: 4.5 });
  });

  it('sanitizes loose AI values (strings, commas, negatives)', () => {
    expect(sanitizeItem({ name: '  Pan ', grams: '60,4', kcal: -5, protein: '5.25' })).toMatchObject({
      name: 'Pan',
      grams: 60,
      kcal: 0,
      protein: 5.3,
      carbs: 0,
    });
  });

  it('computes Mifflin-St Jeor targets', () => {
    const t = computeTargets({ sex: 'male', age: 30, weight: 80, height: 180, activity: 'moderate', goal: 'maintain' });
    expect(t.bmr).toBe(1780);
    expect(t.tdee).toBe(2759);
    expect(t.kcal).toBe(2760);
    expect(t.protein * 4 + t.carbs * 4 + t.fat * 9).toBeCloseTo(t.kcal, -1);
  });
});

describe('gemini response parsing', () => {
  it('reads JSON text from interaction steps', () => {
    const json = JSON.stringify({ dish: 'Tostada', confidence: 'alta', notes: '', items: [{ name: 'Pan', grams: 40, kcal: 100, protein: 3, carbs: 20, fat: 1 }] });
    const data = { steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: '```json\n' + json + '\n```' }] }] };
    const r = parseAiJson(extractText(data));
    expect(r.dish).toBe('Tostada');
    expect(r.items).toHaveLength(1);
    expect(r.items[0]).toMatchObject({ name: 'Pan', grams: 40, kcal: 100 });
  });

  it('falls back to safe defaults', () => {
    const r = parseAiJson('{"confidence":"???"}');
    expect(r).toMatchObject({ dish: 'Comida', confidence: 'media', items: [] });
    expect(() => parseAiJson('no es json')).toThrow();
  });
});

describe('gemini requests', () => {
  const ok = (text: string) => new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] }));
  afterEach(() => vi.unstubAllGlobals());

  it('retries without structured output when the model rejects it', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ error: { message: 'Unknown field response_format' } }]), { status: 400 }))
      .mockResolvedValueOnce(ok('{"dish":"Manzana","confidence":"alta","notes":"","items":[{"name":"Manzana","grams":180,"kcal":94,"protein":0.5,"carbs":25,"fat":0.3}]}'));
    vi.stubGlobal('fetch', fetchMock);
    const r = await analyzeText('una manzana', 'key', 'gemini-4-hydrogen');
    expect(r.items[0]).toMatchObject({ name: 'Manzana', kcal: 94 });
    const second = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(second.response_format).toBeUndefined();
    expect(second.input[0].text).toContain('ÚNICAMENTE con un objeto JSON');
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Api-Revision');
  });

  it('reports an invalid key without retrying', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([{ error: { message: 'API key not valid.' } }]), { status: 400 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(analyzeText('pan', 'bad', 'm')).rejects.toThrow('La clave de Gemini no es válida');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
