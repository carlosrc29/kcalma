import type { Nutrients, Settings } from '../lib/types';

import { fmt } from '../lib/format';

export function KcalHero({ totals, settings }: { totals: Nutrients; settings: Settings }) {
  const goal = settings.kcalGoal || 1;
  const pct = totals.kcal / goal;
  const over = pct > 1;
  const left = goal - totals.kcal;
  const fillPct = over ? (goal / totals.kcal) * 100 : pct * 100;

  return (
    <div>
      <div className={`hero-num${over ? ' over' : ''}`}>{fmt(totals.kcal)}</div>
      <div className="hero-sub">
        <span>
          de <b>{fmt(goal)}</b> kcal
        </span>
        <span>
          {over ? (
            <>
              te has pasado <b style={{ color: 'var(--tomato)' }}>+{fmt(-left)}</b>
            </>
          ) : (
            <>
              quedan <b>{fmt(left)}</b>
            </>
          )}
        </span>
      </div>
      <div className="ruler" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`fill${!over && pct >= 0.9 ? ' ok' : ''}`} style={{ width: `${fillPct}%` }} />
        {over && <div className="excess" style={{ width: `${100 - fillPct}%` }} />}
      </div>
      <div className="ruler-scale">
        <span>0</span>
        <span>{fmt(goal / 2)}</span>
        <span>{over ? `${fmt(totals.kcal)}` : fmt(goal)}</span>
      </div>
    </div>
  );
}

export function Macros({ totals, settings }: { totals: Nutrients; settings: Settings }) {
  const rows = [
    { key: 'Proteína', v: totals.protein, g: settings.proteinGoal, c: 'var(--protein)' },
    { key: 'Hidratos', v: totals.carbs, g: settings.carbsGoal, c: 'var(--carbs)' },
    { key: 'Grasa', v: totals.fat, g: settings.fatGoal, c: 'var(--fat)' },
  ];
  return (
    <div className="macros">
      {rows.map((r) => (
        <div className="macro" key={r.key}>
          <div className="name">
            <i style={{ background: r.c }} />
            {r.key}
          </div>
          <div className="val">
            {Math.round(r.v)}
            <small> / {r.g} g</small>
          </div>
          <div className="bar">
            <span style={{ width: `${Math.min(100, (r.v / (r.g || 1)) * 100)}%`, background: r.v > r.g * 1.05 ? 'var(--tomato)' : r.c }} />
          </div>
        </div>
      ))}
    </div>
  );
}
