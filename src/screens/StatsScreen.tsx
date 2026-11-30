import { fmt } from '../lib/format';
import { useSearchParams } from 'react-router-dom';
import { addDays, dayKey, daysInRange, MONTHS, parseDay, startOfWeek, WEEKDAYS_SHORT } from '../lib/dates';
import { useRangeTotals } from '../lib/queries';
import { useSettings } from '../lib/settings';
import { levelOf } from './CalendarScreen';
import { IChevL, IChevR } from '../components/icons';
import type { Nutrients } from '../lib/types';

type Period = 'week' | 'month';

function periodRange(p: Period, offset: number) {
  const today = dayKey();
  if (p === 'week') {
    const from = addDays(startOfWeek(today), offset * 7);
    const to = addDays(from, 6);
    const a = parseDay(from);
    const b = parseDay(to);
    const label =
      offset === 0
        ? 'Esta semana'
        : offset === -1
          ? 'La semana pasada'
          : `${a.getDate()} ${MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3)}`;
    return { from, to, label };
  }
  const t = parseDay(today);
  const first = new Date(t.getFullYear(), t.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const label = offset === 0 ? 'Este mes' : `${MONTHS[first.getMonth()]} ${first.getFullYear()}`;
  return { from: dayKey(first), to: dayKey(last), label };
}

export function StatsScreen() {
  const [sp, setSp] = useSearchParams();
  const period: Period = sp.get('p') === 'month' ? 'month' : 'week';
  const offset = Math.min(0, Number(sp.get('o')) || 0);
  const settings = useSettings();
  const { from, to, label } = periodRange(period, offset);
  const totals = useRangeTotals(from, to);
  const today = dayKey();

  const set = (p: Period, o: number) => setSp({ p, o: String(o) }, { replace: true });

  const days = daysInRange(from, to);
  const logged = days.map((d) => totals?.get(d)).filter((t): t is Nutrients => !!t);
  const n = logged.length || 1;
  const avg = {
    kcal: Math.round(logged.reduce((a, t) => a + t.kcal, 0) / n),
    protein: Math.round(logged.reduce((a, t) => a + t.protein, 0) / n),
    carbs: Math.round(logged.reduce((a, t) => a + t.carbs, 0) / n),
    fat: Math.round(logged.reduce((a, t) => a + t.fat, 0) / n),
  };
  const onTarget = logged.filter((t) => levelOf(t.kcal, settings.kcalGoal) === 'ok').length;
  const pastDays = days.filter((d) => d <= today).length;
  const balance = logged.reduce((a, t) => a + (t.kcal - settings.kcalGoal), 0);

  const pk = avg.protein * 4;
  const ck = avg.carbs * 4;
  const fk = avg.fat * 9;
  const mk = pk + ck + fk || 1;

  return (
    <>
      <div className="seg">
        <button aria-pressed={period === 'week'} onClick={() => set('week', 0)}>
          Semana
        </button>
        <button aria-pressed={period === 'month'} onClick={() => set('month', 0)}>
          Mes
        </button>
      </div>

      <div className="daybar" style={{ marginTop: 14 }}>
        <button className="icon-btn" onClick={() => set(period, offset - 1)} aria-label="Periodo anterior">
          <IChevL />
        </button>
        <h2 style={{ fontStyle: 'italic', fontWeight: 500 }}>{label.charAt(0).toUpperCase() + label.slice(1)}</h2>
        <button className="icon-btn" onClick={() => set(period, offset + 1)} disabled={offset === 0} aria-label="Periodo siguiente" style={{ opacity: offset === 0 ? 0.25 : 1 }}>
          <IChevR />
        </button>
      </div>

      <BarChart days={days} totals={totals} goal={settings.kcalGoal} period={period} today={today} />
      <div className="legend">
        <span>
          <i style={{ borderTop: '2px dashed var(--tomato)', height: 0, width: 16 }} />
          Objetivo {fmt(settings.kcalGoal)} kcal
        </span>
        <span>
          <i className="over" />
          Exceso
        </span>
        <span>
          <i style={{ background: 'var(--ink-3)' }} />
          Por debajo
        </span>
      </div>

      <div className="figures section">
        <div className="figure">
          <span className="kicker">Media diaria</span>
          <div className="v">
            {fmt(avg.kcal)} <small>kcal</small>
          </div>
        </div>
        <div className="figure">
          <span className="kicker">Días en objetivo</span>
          <div className="v">
            {onTarget}
            <small> / {logged.length} apuntados</small>
          </div>
        </div>
        <div className="figure">
          <span className="kicker">Balance vs objetivo</span>
          <div className="v" style={{ color: balance > 0 ? 'var(--tomato)' : undefined }}>
            {balance > 0 ? '+' : ''}
            {fmt(balance)} <small>kcal</small>
          </div>
        </div>
        <div className="figure">
          <span className="kicker">Constancia</span>
          <div className="v">
            {pastDays ? Math.round((logged.length / pastDays) * 100) : 0}
            <small> %</small>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <h3>Reparto de macros</h3>
          <span className="kicker">% de las kcal</span>
        </div>
        {logged.length ? (
          <div className="split">
            <div style={{ width: `${(pk / mk) * 100}%`, background: 'var(--protein)' }}>P {Math.round((pk / mk) * 100)}%</div>
            <div style={{ width: `${(ck / mk) * 100}%`, background: 'var(--carbs)' }}>H {Math.round((ck / mk) * 100)}%</div>
            <div style={{ width: `${(fk / mk) * 100}%`, background: 'var(--fat)' }}>G {Math.round((fk / mk) * 100)}%</div>
          </div>
        ) : (
          <p className="muted">Sin datos en este periodo.</p>
        )}

        <div className="grid-3" style={{ marginTop: 16 }}>
          {(
            [
              ['Proteína', avg.protein, settings.proteinGoal, 'var(--protein)'],
              ['Hidratos', avg.carbs, settings.carbsGoal, 'var(--carbs)'],
              ['Grasa', avg.fat, settings.fatGoal, 'var(--fat)'],
            ] as const
          ).map(([name, v, g, c]) => (
            <div key={name} className="macro">
              <div className="name">
                <i style={{ background: c }} />
                {name}
              </div>
              <div className="val">
                {v}
                <small> / {g} g</small>
              </div>
              <div className="mono small muted">media diaria</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function BarChart({
  days,
  totals,
  goal,
  period,
  today,
}: {
  days: string[];
  totals: Map<string, Nutrients> | undefined;
  goal: number;
  period: Period;
  today: string;
}) {
  const W = 340;
  const H = 180;
  const top = 14;
  const bottom = 22;
  const values = days.map((d) => totals?.get(d)?.kcal ?? 0);
  const max = Math.max(goal * 1.25, ...values) || 1;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const slot = W / days.length;
  const bw = Math.max(3, slot * (period === 'week' ? 0.56 : 0.62));
  const gy = y(goal);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Calorías por día">
      <defs>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2.5" height="5" fill="var(--tomato)" />
        </pattern>
      </defs>
      <line x1="0" x2={W} y1={H - bottom} y2={H - bottom} stroke="var(--ink)" strokeWidth="1.5" />
      {days.map((d, i) => {
        const v = values[i];
        const x = i * slot + (slot - bw) / 2;
        const label = period === 'week' ? WEEKDAYS_SHORT[i] : (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : '';
        const future = d > today;
        const base = Math.min(v, goal);
        return (
          <g key={d}>
            {v > 0 && (
              <>
                <rect x={x} y={y(base)} width={bw} height={H - bottom - y(base)} fill={levelOf(v, goal) === 'under' ? 'var(--ink-3)' : 'var(--ink)'} />
                {v > goal && <rect x={x} y={y(v)} width={bw} height={y(goal) - y(v)} fill="url(#hatch)" stroke="var(--tomato)" strokeWidth="1" />}
                {period === 'week' && (
                  <text x={x + bw / 2} y={y(v) - 4} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 700 }}>
                    {v}
                  </text>
                )}
              </>
            )}
            {v === 0 && !future && <rect x={x} y={H - bottom - 2} width={bw} height={2} fill="var(--ink-3)" />}
            <text x={i * slot + slot / 2} y={H - 6} textAnchor="middle" style={d === today ? { fill: 'var(--tomato)', fontWeight: 700 } : undefined}>
              {label}
            </text>
          </g>
        );
      })}
      <line x1="0" x2={W} y1={gy} y2={gy} stroke="var(--tomato)" strokeWidth="1.5" strokeDasharray="5 4" />
    </svg>
  );
}
