import { sanitizeItem } from './nutrition';
import type { FoodItem } from './types';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

export interface AiResult {
  dish: string;
  confidence: 'alta' | 'media' | 'baja';
  notes: string;
  items: FoodItem[];
}

export class AiError extends Error {}

const SCHEMA = {
  type: 'object',
  properties: {
    dish: { type: 'string', description: 'Nombre corto del plato en español.' },
    confidence: { type: 'string', enum: ['alta', 'media', 'baja'] },
    notes: {
      type: 'string',
      description: 'Una frase breve con supuestos hechos (aceite, tamaño de ración...). Vacío si no hay nada relevante.',
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Ingrediente en español, con su forma de cocinado si aplica.' },
          grams: { type: 'number', description: 'Gramos estimados en la ración (peso cocinado si está cocinado).' },
          kcal: { type: 'number', description: 'Kilocalorías de esos gramos.' },
          protein: { type: 'number', description: 'Gramos de proteína de esos gramos.' },
          carbs: { type: 'number', description: 'Gramos de hidratos de carbono de esos gramos.' },
          fat: { type: 'number', description: 'Gramos de grasa de esos gramos.' },
        },
        required: ['name', 'grams', 'kcal', 'protein', 'carbs', 'fat'],
      },
    },
  },
  required: ['dish', 'confidence', 'notes', 'items'],
};

const BASE_RULES = `Eres un dietista-nutricionista experto en cocina española y mediterránea.
Reglas:
- Desglosa la comida en ingredientes individuales (p. ej. "arroz blanco cocido", "pechuga de pollo a la plancha", "aceite de oliva").
- Incluye ingredientes probables aunque no se vean del todo: aceite de cocinar, salsas, aliños, pan.
- Los gramos son el peso tal y como se come (cocinado si está cocinado).
- Calcula kcal y macronutrientes para esos gramos usando tablas de composición fiables (BEDCA, USDA).
- Comprueba que kcal ≈ 4·proteína + 4·hidratos + 9·grasa.
- Usa números, nunca rangos. Redondea los gramos a enteros.
- Todo en español.`;

export function extractText(data: unknown): string {
  const d = data as {
    steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
    outputs?: { type?: string; text?: string }[];
    output_text?: string;
  };
  if (typeof d?.output_text === 'string') return d.output_text;
  const fromSteps = (d?.steps ?? [])
    .filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text)
    .join('');
  if (fromSteps) return fromSteps;
  return (d?.outputs ?? [])
    .filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('');
}

export function parseAiJson(text: string): AiResult {
  const clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(clean);
  } catch {
    throw new AiError('La IA devolvió una respuesta que no se ha podido leer. Inténtalo de nuevo.');
  }
  const conf = raw.confidence;
  return {
    dish: String(raw.dish ?? '').trim() || 'Comida',
    confidence: conf === 'alta' || conf === 'baja' ? conf : 'media',
    notes: String(raw.notes ?? '').trim(),
    items: Array.isArray(raw.items) ? raw.items.map((i) => sanitizeItem(i as Record<string, unknown>)) : [],
  };
}

const JSON_FALLBACK = `
Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional, con esta forma:
{"dish": string, "confidence": "alta"|"media"|"baja", "notes": string, "items": [{"name": string, "grams": number, "kcal": number, "protein": number, "carbs": number, "fat": number}]}`;

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    const err = Array.isArray(data) ? data[0]?.error : data?.error;
    return String(err?.message ?? '');
  } catch {
    return '';
  }
}

async function post(payload: object, apiKey: string): Promise<Response> {
  try {
    return await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AiError('No se ha podido conectar con Gemini. Revisa tu conexión.');
  }
}

async function call(input: { type: string; text?: string; [k: string]: unknown }[], apiKey: string, model: string): Promise<AiResult> {
  if (!apiKey) throw new AiError('Falta tu clave de Gemini. Añádela en Ajustes.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new AiError('Sin conexión. El análisis con IA necesita internet.');

  let res = await post(
    { model, input, store: false, response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA } },
    apiKey,
  );
  let msg = res.ok ? '' : await errorMessage(res);

  // If structured output is rejected for this model, ask for JSON in the prompt instead.
  if (res.status === 400 && !/api key/i.test(msg)) {
    const plain = input.map((p, i) => (i === 0 && p.type === 'text' ? { ...p, text: p.text + JSON_FALLBACK } : p));
    res = await post({ model, input: plain, store: false }, apiKey);
    msg = res.ok ? '' : await errorMessage(res);
  }

  if (!res.ok) {
    if (res.status === 400 && /api key/i.test(msg)) throw new AiError('La clave de Gemini no es válida. Revísala en Ajustes.');
    if (res.status === 401 || res.status === 403) throw new AiError('La clave de Gemini no tiene permiso. Revísala en Ajustes.');
    if (res.status === 404) throw new AiError(`El modelo "${model}" no está disponible. Cambia de modelo en Ajustes.`);
    if (res.status === 429) throw new AiError('Has superado el límite gratuito de Gemini por ahora. Espera un poco y vuelve a intentarlo.');
    throw new AiError(`Gemini respondió con un error (${res.status}). ${msg}`.trim());
  }
  return parseAiJson(extractText(await res.json()));
}

export function analyzePhoto(base64Jpeg: string, hint: string, apiKey: string, model: string) {
  const prompt = `${BASE_RULES}
Analiza la foto. Identifica todos los alimentos del plato y estima los gramos usando como referencia el tamaño del plato, cubiertos, manos u otros objetos.
Si la foto no contiene comida, devuelve "items" vacío y explícalo en "notes".${hint.trim() ? `\nContexto que da el usuario: "${hint.trim()}"` : ''}`;
  return call(
    [
      { type: 'text', text: prompt },
      { type: 'image', data: base64Jpeg, mime_type: 'image/jpeg' },
    ],
    apiKey,
    model,
  );
}

export function analyzeText(description: string, apiKey: string, model: string) {
  const prompt = `${BASE_RULES}
El usuario describe lo que ha comido. Si no indica cantidades, asume una ración típica en España.
Descripción: "${description.trim()}"`;
  return call([{ type: 'text', text: prompt }], apiKey, model);
}
