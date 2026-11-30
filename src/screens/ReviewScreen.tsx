import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { db } from '../lib/db';
import { clearDraft, getDraft, type Draft } from '../lib/draft';
import { dayKey, isValidDay, parseDay } from '../lib/dates';
import { analyzeText } from '../lib/gemini';
import { scaleItem, sumNutrients, toNumber, uid } from '../lib/nutrition';
import { useSettings } from '../lib/settings';
import type { Entry, FoodItem, Nutrients } from '../lib/types';
import { BackLink } from './AiScreens';
import { toast } from '../components/Toast';
import { IClose, IMinus, IPencil, IPlus, ISpark, ITrash } from '../components/icons';

const emptyItem = (): FoodItem => ({ id: uid(), name: '', grams: 100, kcal: 0, protein: 0, carbs: 0, fat: 0 });

export function ReviewScreen() {
  const { id } = useParams();
  const [initial, setInitial] = useState<{ draft: Draft; entry?: Entry } | null | undefined>(() => {
    if (id) return undefined;
    const d = getDraft();
    return d ? { draft: d } : null;
  });

  useEffect(() => {
    if (!id) return;
    db.entries.get(id).then((e) =>
      setInitial(
        e
          ? { entry: e, draft: { date: e.date, name: e.name, items: e.items, source: e.source, photo: e.photo } }
          : null,
      ),
    );
  }, [id]);

  if (initial === null) return <Navigate to={id ? '/' : '/anadir'} replace />;
  if (initial === undefined) return null;
  return <Editor draft={initial.draft} entry={initial.entry} />;
}

function Editor({ draft, entry }: { draft: Draft; entry?: Entry }) {
  const navigate = useNavigate();
  const settings = useSettings();
  const [name, setName] = useState(draft.name);
  const [date, setDate] = useState(draft.date);
  const [items, setItems] = useState<FoodItem[]>(draft.items);
  const [open, setOpen] = useState<Set<string>>(() => new Set(!entry && draft.source === 'manual' ? draft.items.map((i) => i.id) : []));
  const [fav, setFav] = useState(false);
  const [favId, setFavId] = useState<string | undefined>();
  const [estimating, setEstimating] = useState<string | null>(null);
  const density = useRef(new Map<string, Nutrients>());

  useEffect(() => {
    if (!draft.name) return;
    db.favorites
      .filter((f) => f.name.toLowerCase() === draft.name.toLowerCase())
      .first()
      .then((f) => {
        if (f) {
          setFav(true);
          setFavId(f.id);
        }
      });
  }, [draft.name]);

  // Remember nutrients per gram so weights can be changed (even through 0) without losing data.
  useEffect(() => {
    for (const i of items) {
      if (i.grams > 0 && (i.kcal || i.protein || i.carbs || i.fat)) {
        density.current.set(i.id, { kcal: i.kcal / i.grams, protein: i.protein / i.grams, carbs: i.carbs / i.grams, fat: i.fat / i.grams });
      }
    }
  }, [items]);

  const patch = (id: string, p: Partial<FoodItem>) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...p } : i)));

  const setGrams = (item: FoodItem, grams: number) => {
    const g = Math.max(0, Math.round(grams));
    const d = density.current.get(item.id);
    if (d) {
      patch(item.id, {
        grams: g,
        kcal: Math.round(d.kcal * g),
        protein: Math.round(d.protein * g * 10) / 10,
        carbs: Math.round(d.carbs * g * 10) / 10,
        fat: Math.round(d.fat * g * 10) / 10,
      });
    } else {
      patch(item.id, { grams: g });
    }
  };

  const scaleAll = (f: number) => setItems((list) => list.map((i) => scaleItem(i, Math.round(i.grams * f))));

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const estimate = async (item: FoodItem) => {
    if (!item.name.trim()) {
      toast('Escribe primero el nombre del ingrediente', true);
      return;
    }
    setEstimating(item.id);
    try {
      const r = await analyzeText(`${item.grams || 100} g de ${item.name}`, settings.apiKey, settings.model);
      const t = sumNutrients(r.items);
      patch(item.id, { grams: item.grams || 100, ...t });
    } catch (err) {
      toast((err as Error).message, true);
    } finally {
      setEstimating(null);
    }
  };

  const total = sumNutrients(items);
  const valid = items.filter((i) => i.name.trim() || i.kcal > 0);

  const save = async () => {
    if (!valid.length) {
      toast('Añade al menos un ingrediente', true);
      return;
    }
    const finalItems = valid.map((i) => ({ ...i, name: i.name.trim() || 'Ingrediente' }));
    const finalName = name.trim() || finalItems.map((i) => i.name).slice(0, 3).join(', ');
    const day = isValidDay(date) ? date : dayKey();

    const when = parseDay(day);
    const ref = entry ? new Date(entry.createdAt) : new Date();
    when.setHours(ref.getHours(), ref.getMinutes(), ref.getSeconds());

    const record: Entry = {
      id: entry?.id ?? uid(),
      date: day,
      createdAt: entry && entry.date === day ? entry.createdAt : when.toISOString(),
      name: finalName,
      items: finalItems,
      source: draft.source,
      ...(draft.photo ? { photo: draft.photo } : {}),
    };
    await db.entries.put(record);

    if (fav) {
      await db.favorites.put({ id: favId ?? uid(), name: finalName, items: finalItems, createdAt: new Date().toISOString() });
    } else if (favId) {
      await db.favorites.delete(favId);
    }

    clearDraft();
    toast(entry ? 'Cambios guardados' : `Apuntado · ${sumNutrients(finalItems).kcal} kcal`);
    navigate(day === dayKey() ? '/' : `/dia/${day}`, { replace: true });
  };

  const remove = async () => {
    if (!entry || !confirm(`¿Borrar "${entry.name}"?`)) return;
    await db.entries.delete(entry.id);
    toast('Borrado');
    navigate(entry.date === dayKey() ? '/' : `/dia/${entry.date}`, { replace: true });
  };

  return (
    <div className="stack">
      <BackLink />
      <div className="spread" style={{ alignItems: 'flex-start' }}>
        <h1>{entry ? 'Editar' : <>Revisa y <em>apunta</em></>}</h1>
        {draft.confidence && <span className={`stamp ${draft.confidence}`}>Fiabilidad {draft.confidence}</span>}
      </div>

      {draft.photo && <img src={draft.photo} alt="" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', border: 'var(--rule)' }} />}

      {draft.notes && (
        <div className="note">
          <span className="label">La IA ha supuesto</span>
          {draft.notes}
        </div>
      )}

      {!entry && draft.source !== 'manual' && (
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          Comprueba los ingredientes y los gramos. Si falta algo, añádelo abajo: al cambiar los gramos se recalculan las calorías.
        </p>
      )}

      <div className="grid-2">
        <label className="field">
          <span className="label">Nombre</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Comida" />
        </label>
        <label className="field">
          <span className="label">Día</span>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      <div className="section-head" style={{ marginTop: 26 }}>
        <h3>Ingredientes</h3>
        <div className="row" style={{ gap: 6 }}>
          <span className="kicker">Ración</span>
          <button className="chip" onClick={() => scaleAll(0.5)}>
            ½
          </button>
          <button className="chip" onClick={() => scaleAll(1.5)}>
            ×1,5
          </button>
          <button className="chip" onClick={() => scaleAll(2)}>
            ×2
          </button>
        </div>
      </div>

      <div className="items" style={{ marginTop: 0 }}>
        {items.map((item) => (
          <div className="item" key={item.id}>
            <div className="item-top">
              <input
                className="item-name"
                value={item.name}
                onChange={(e) => patch(item.id, { name: e.target.value })}
                placeholder="Nombre del ingrediente"
                aria-label="Nombre del ingrediente"
              />
              <div className="item-tools">
                {settings.apiKey && (
                  <button className="icon-btn" onClick={() => estimate(item)} disabled={estimating === item.id} aria-label="Calcular valores con IA" title="Calcular con IA">
                    <ISpark style={estimating === item.id ? { animation: 'spin 1s linear infinite' } : undefined} />
                  </button>
                )}
                <button className="icon-btn" onClick={() => toggle(item.id)} aria-label="Editar valores" aria-pressed={open.has(item.id)}>
                  <IPencil />
                </button>
                <button className="icon-btn" onClick={() => setItems((l) => l.filter((i) => i.id !== item.id))} aria-label="Quitar ingrediente">
                  <IClose />
                </button>
              </div>
            </div>

            <div className="item-row2">
              <div className="item-grams">
                <button onClick={() => setGrams(item, item.grams - 10)} aria-label="Menos 10 gramos">
                  <IMinus width={16} height={16} />
                </button>
                <label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={item.grams || ''}
                    onChange={(e) => setGrams(item, toNumber(e.target.value))}
                    aria-label="Gramos"
                  />
                  <span>g</span>
                </label>
                <button onClick={() => setGrams(item, item.grams + 10)} aria-label="Más 10 gramos">
                  <IPlus width={16} height={16} />
                </button>
              </div>
              <div className="item-kcal">
                {item.kcal} <small>kcal</small>
              </div>
            </div>

            {open.has(item.id) ? (
              <div className="item-macros">
                {(
                  [
                    ['kcal', 'Kcal'],
                    ['protein', 'Prot.'],
                    ['carbs', 'Hidr.'],
                    ['fat', 'Grasa'],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k}>
                    <span className="label">{label}</span>
                    <input
                      className="input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={item[k] || ''}
                      placeholder="0"
                      onChange={(e) => {
                        density.current.delete(item.id);
                        patch(item.id, { [k]: toNumber(e.target.value) });
                      }}
                    />
                  </label>
                ))}
              </div>
            ) : (
              <div className="mini-macros">
                <span>
                  <i style={{ color: 'var(--protein)' }}>P</i> {item.protein} g
                </span>
                <span>
                  <i style={{ color: 'var(--carbs)' }}>H</i> {item.carbs} g
                </span>
                <span>
                  <i style={{ color: 'var(--fat)' }}>G</i> {item.fat} g
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        className="btn block"
        onClick={() => {
          const n = emptyItem();
          setItems((l) => [...l, n]);
          setOpen((s) => new Set(s).add(n.id));
        }}
      >
        <IPlus /> Añadir ingrediente
      </button>
      {settings.apiKey && (
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          Truco: escribe el nombre y los gramos y pulsa <ISpark width={13} height={13} style={{ verticalAlign: -2 }} /> para que la IA calcule sus valores.
        </p>
      )}

      <label className="check" style={{ marginTop: 20 }}>
        <input type="checkbox" checked={fav} onChange={(e) => setFav(e.target.checked)} />
        Guardar en favoritos
      </label>

      <div className="sticky-total">
        <div>
          <div className="t">Total</div>
          <div className="v">{total.kcal} kcal</div>
          <div className="m">
            P {total.protein} · H {total.carbs} · G {total.fat}
          </div>
        </div>
        <button className="btn primary" onClick={save}>
          {entry ? 'Guardar' : 'Apuntar'}
        </button>
      </div>

      {entry && (
        <button className="btn danger block" onClick={remove} style={{ marginTop: 18 }}>
          <ITrash /> Borrar del diario
        </button>
      )}
    </div>
  );
}
