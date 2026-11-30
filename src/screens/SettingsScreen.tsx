import { fmt } from '../lib/format';
import { useRef, useState } from 'react';
import { ACTIVITY, GOALS, computeTargets } from '../lib/nutrition';
import { DEFAULT_SETTINGS, MODELS, updateSettings, useSettings } from '../lib/settings';
import { analyzeText } from '../lib/gemini';
import { exportBackup, importBackup, wipeAll } from '../lib/backup';
import { dayKey } from '../lib/dates';
import type { Activity, GoalKind, Profile, Sex, Theme } from '../lib/types';
import { toast } from '../components/Toast';
import { IDown, ISpark, ITrash, IUp } from '../components/icons';

const DEFAULT_PROFILE: Profile = { sex: 'female', age: 30, weight: 65, height: 165, activity: 'light', goal: 'maintain' };

export function SettingsScreen() {
  const s = useSettings();
  const [p, setP] = useState<Profile>(s.profile ?? DEFAULT_PROFILE);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const t = computeTargets(p);
  const valid = p.age > 0 && p.weight > 0 && p.height > 0;

  const num = (v: string) => Math.max(0, Number(v.replace(',', '.')) || 0);

  const applyTargets = () => {
    updateSettings({ profile: p, kcalGoal: t.kcal, proteinGoal: t.protein, carbsGoal: t.carbs, fatGoal: t.fat });
    toast(`Objetivo actualizado: ${t.kcal} kcal`);
  };

  const test = async () => {
    setTesting(true);
    try {
      const r = await analyzeText('una manzana mediana', s.apiKey, s.model);
      toast(`Funciona ✓ Una manzana ≈ ${r.items.reduce((a, i) => a + i.kcal, 0)} kcal`);
    } catch (err) {
      toast((err as Error).message, true);
    } finally {
      setTesting(false);
    }
  };

  const doExport = async () => {
    const blob = await exportBackup();
    const name = `kcalma-${dayKey()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Copia de Kcalma' });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const doImport = async (file?: File) => {
    if (!file) return;
    try {
      const r = await importBackup(file);
      toast(`Importado: ${r.entries} comidas y ${r.favorites} favoritos`);
    } catch (err) {
      toast((err as Error).message, true);
    }
  };

  const doWipe = async () => {
    if (!confirm('¿Borrar TODAS las comidas y favoritos de este móvil? No se puede deshacer.')) return;
    if (!confirm('¿Seguro? Te recomiendo exportar una copia antes.')) return;
    await wipeAll();
    toast('Datos borrados');
  };

  return (
    <>
      <h1>
        <em>Ajustes</em>
      </h1>

      <section className="section">
        <div className="section-head">
          <h2>Calcula tu objetivo</h2>
        </div>
        <div className="stack">
          <div>
            <span className="label">Sexo</span>
            <div className="seg">
              {(
                [
                  ['female', 'Mujer'],
                  ['male', 'Hombre'],
                ] as [Sex, string][]
              ).map(([v, l]) => (
                <button key={v} aria-pressed={p.sex === v} onClick={() => setP({ ...p, sex: v })}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="grid-3">
            <label className="field">
              <span className="label">Edad</span>
              <input className="input" type="number" inputMode="numeric" value={p.age || ''} onChange={(e) => setP({ ...p, age: num(e.target.value) })} />
            </label>
            <label className="field">
              <span className="label">Peso (kg)</span>
              <input className="input" type="number" inputMode="decimal" value={p.weight || ''} onChange={(e) => setP({ ...p, weight: num(e.target.value) })} />
            </label>
            <label className="field">
              <span className="label">Altura (cm)</span>
              <input className="input" type="number" inputMode="numeric" value={p.height || ''} onChange={(e) => setP({ ...p, height: num(e.target.value) })} />
            </label>
          </div>
          <label className="field">
            <span className="label">Actividad</span>
            <select className="select" value={p.activity} onChange={(e) => setP({ ...p, activity: e.target.value as Activity })}>
              {Object.entries(ACTIVITY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label} — {v.hint}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Objetivo</span>
            <select className="select" value={p.goal} onChange={(e) => setP({ ...p, goal: e.target.value as GoalKind })}>
              {Object.entries(GOALS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          {valid && (
            <div className="result">
              <div className="spread" style={{ alignItems: 'flex-end' }}>
                <div>
                  <span className="label">Tu objetivo diario</span>
                  <div className="big">{fmt(t.kcal)} kcal</div>
                </div>
                <div className="mono small" style={{ textAlign: 'right', opacity: 0.8 }}>
                  Basal {t.bmr}
                  <br />
                  Gasto {t.tdee}
                </div>
              </div>
              <div className="mono small" style={{ marginTop: 10 }}>
                Proteína {t.protein} g · Hidratos {t.carbs} g · Grasa {t.fat} g
              </div>
            </div>
          )}
          <button className="btn primary block" onClick={applyTargets} disabled={!valid}>
            Usar este objetivo
          </button>
          <p className="muted small" style={{ margin: 0 }}>
            Fórmula de Mifflin-St Jeor. Es una estimación: ajústala según cómo evolucione tu peso.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h3>Objetivo manual</h3>
          <span className="kicker">por día</span>
        </div>
        <div className="grid-2">
          {(
            [
              ['kcalGoal', 'Calorías (kcal)'],
              ['proteinGoal', 'Proteína (g)'],
              ['carbsGoal', 'Hidratos (g)'],
              ['fatGoal', 'Grasa (g)'],
            ] as const
          ).map(([k, l]) => (
            <label className="field" key={k}>
              <span className="label">{l}</span>
              <input
                className="input"
                type="number"
                inputMode="numeric"
                value={s[k] || ''}
                onChange={(e) => updateSettings({ [k]: num(e.target.value) })}
                onBlur={(e) => !num(e.target.value) && updateSettings({ [k]: DEFAULT_SETTINGS[k] })}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Inteligencia artificial</h2>
        </div>
        <div className="stack">
          <div className="callout">
            Kcalma usa <b>Google Gemini</b> para analizar fotos y descripciones. Consigue tu clave gratis en{' '}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
              aistudio.google.com/apikey
            </a>{' '}
            (inicia sesión con tu cuenta de Google → <i>Create API key</i>) y pégala aquí.
          </div>
          <label className="field">
            <span className="label">Clave de API de Gemini</span>
            <div className="row">
              <input
                className="input"
                type={showKey ? 'text' : 'password'}
                value={s.apiKey}
                onChange={(e) => updateSettings({ apiKey: e.target.value.trim() })}
                placeholder="Pega aquí tu clave"
                autoComplete="off"
                spellCheck={false}
              />
              <button className="btn sm" onClick={() => setShowKey((v) => !v)}>
                {showKey ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </label>
          <label className="field">
            <span className="label">Modelo</span>
            <select className="select" value={s.model} onChange={(e) => updateSettings({ model: e.target.value })}>
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
              {!MODELS.some((m) => m.id === s.model) && <option value={s.model}>{s.model}</option>}
            </select>
          </label>
          <button className="btn block" onClick={test} disabled={!s.apiKey || testing}>
            <ISpark /> {testing ? 'Probando…' : 'Probar conexión'}
          </button>
          <p className="muted small" style={{ margin: 0 }}>
            La clave se guarda solo en este móvil. Las fotos y descripciones se envían a Google únicamente para analizarlas.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h3>Apariencia</h3>
        </div>
        <div className="seg">
          {(
            [
              ['auto', 'Automático'],
              ['light', 'Claro'],
              ['dark', 'Oscuro'],
            ] as [Theme, string][]
          ).map(([v, l]) => (
            <button key={v} aria-pressed={s.theme === v} onClick={() => updateSettings({ theme: v })}>
              {l}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h3>Tus datos</h3>
          <span className="kicker">guardados en este móvil</span>
        </div>
        <div className="stack">
          <div className="grid-2">
            <button className="btn" onClick={doExport}>
              <IDown /> Exportar
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              <IUp /> Importar
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              doImport(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <p className="muted small" style={{ margin: 0 }}>
            Exporta una copia de vez en cuando (por ejemplo a Google Drive). Al importar se combinan los datos con los que ya tienes. La clave de la IA no se incluye en la copia.
          </p>
          <button className="btn danger block sm" onClick={doWipe}>
            <ITrash /> Borrar todos los datos
          </button>
        </div>
      </section>

      <p className="kicker" style={{ textAlign: 'center', marginTop: 40 }}>
        Kcalma v1 · come con calma
      </p>
    </>
  );
}
