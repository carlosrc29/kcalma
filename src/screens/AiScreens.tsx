import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { analyzePhoto, analyzeText, type AiResult } from '../lib/gemini';
import { prepareImage } from '../lib/image';
import { setDraft, type Draft } from '../lib/draft';
import { uid } from '../lib/nutrition';
import { useSettings } from '../lib/settings';
import { useTargetDate } from './AddScreen';
import { ICamera, IChevL, IImage, ISpark } from '../components/icons';

const PHOTO_STEPS = ['Mirando el plato', 'Separando ingredientes', 'Estimando gramos', 'Calculando calorías'];
const TEXT_STEPS = ['Leyendo tu descripción', 'Buscando raciones típicas', 'Calculando calorías'];

export function BackLink({ to = -1 }: { to?: string | number }) {
  const navigate = useNavigate();
  return (
    <button className="back" onClick={() => (typeof to === 'number' ? navigate(to) : navigate(to))}>
      <IChevL /> Volver
    </button>
  );
}

function Thinking({ steps }: { steps: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 2200);
    return () => clearInterval(t);
  }, [steps]);
  return (
    <div className="thinking" aria-live="polite">
      {steps[i]}
      <span className="dots" />
    </div>
  );
}

function NeedsKey() {
  return (
    <div className="callout">
      Para usar la IA necesitas una clave gratuita de Gemini. <Link to="/ajustes">Añádela en Ajustes</Link> (tardas 1 minuto).
    </div>
  );
}

function resultToDraft(r: AiResult, base: Pick<Draft, 'date' | 'source' | 'photo'>): Draft {
  return {
    ...base,
    name: r.dish,
    notes: r.notes,
    confidence: r.confidence,
    items: r.items.length ? r.items : [{ id: uid(), name: '', grams: 100, kcal: 0, protein: 0, carbs: 0, fat: 0 }],
  };
}

export function PhotoScreen() {
  const date = useTargetDate();
  const navigate = useNavigate();
  const settings = useSettings();
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<Awaited<ReturnType<typeof prepareImage>> | null>(null);
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      setImg(await prepareImage(file));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const analyze = async () => {
    if (!img) return;
    setBusy(true);
    setError('');
    try {
      const r = await analyzePhoto(img.base64, hint, settings.apiKey, settings.model);
      setDraft(resultToDraft(r, { date, source: 'photo', photo: img.thumb }));
      navigate('/revisar');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const manual = () => {
    setDraft({
      date,
      name: '',
      source: 'photo',
      photo: img?.thumb,
      items: [{ id: uid(), name: '', grams: 100, kcal: 0, protein: 0, carbs: 0, fat: 0 }],
    });
    navigate('/revisar');
  };

  return (
    <div className="stack">
      <BackLink />
      <h1>
        Foto del <em>plato</em>
      </h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        Haz la foto desde arriba y con algo de referencia (cubiertos, la mano…) para que los gramos sean más precisos.
      </p>

      <div className={`photo-frame${busy ? ' scanning' : ''}`}>
        {busy && <div className="scanline" />}
        {img ? (
          <img src={img.preview} alt="Foto de la comida" />
        ) : (
          <button className="ph" style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => camRef.current?.click()}>
            <ICamera />
            Toca para hacer la foto
          </button>
        )}
      </div>

      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={galRef} type="file" accept="image/*" hidden onChange={onFile} />

      <div className="grid-2">
        <button className="btn" onClick={() => camRef.current?.click()} disabled={busy}>
          <ICamera /> {img ? 'Repetir' : 'Cámara'}
        </button>
        <button className="btn" onClick={() => galRef.current?.click()} disabled={busy}>
          <IImage /> Galería
        </button>
      </div>

      {img && (
        <>
          <label className="field">
            <span className="label">Pistas para la IA (opcional)</span>
            <input
              className="input"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="p. ej. frito en aceite de oliva, sin azúcar…"
              disabled={busy}
            />
          </label>
          {!settings.apiKey && <NeedsKey />}
          {busy ? (
            <Thinking steps={PHOTO_STEPS} />
          ) : (
            <button className="btn primary block" onClick={analyze} disabled={!settings.apiKey}>
              <ISpark /> Analizar con IA
            </button>
          )}
          {error && <div className="error">{error}</div>}
          {!busy && (
            <button className="btn ghost block sm" onClick={manual}>
              Prefiero apuntarlo a mano
            </button>
          )}
        </>
      )}
      {!img && error && <div className="error">{error}</div>}
    </div>
  );
}

const EXAMPLES = [
  'Dos tostadas de pan integral con aceite y tomate, y un café con leche',
  'Un plato de lentejas con chorizo',
  'Ensalada César con pollo y un yogur griego',
  'Un bocadillo de jamón serrano y una caña',
];

export function TextScreen() {
  const date = useTargetDate();
  const navigate = useNavigate();
  const settings = useSettings();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const analyze = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await analyzeText(text, settings.apiKey, settings.model);
      setDraft(resultToDraft(r, { date, source: 'text' }));
      navigate('/revisar');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <BackLink />
      <h1>
        Cuéntame qué <em>comiste</em>
      </h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        Cuantas más cantidades indiques (gramos, cucharadas, unidades), más exacto será el cálculo.
      </p>
      <textarea
        className="textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ej.: 150 g de arroz con pollo, una cucharada de aceite y una manzana"
        disabled={busy}
        autoFocus
      />
      {!text && (
        <div className="chips">
          {EXAMPLES.map((ex) => (
            <button key={ex} className="chip" onClick={() => setText(ex)}>
              {ex}
            </button>
          ))}
        </div>
      )}
      {!settings.apiKey && <NeedsKey />}
      {busy ? (
        <Thinking steps={TEXT_STEPS} />
      ) : (
        <button className="btn primary block" onClick={analyze} disabled={!settings.apiKey || text.trim().length < 3}>
          <ISpark /> Calcular con IA
        </button>
      )}
      {error && <div className="error">{error}</div>}
    </div>
  );
}
