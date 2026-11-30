import { fmt } from '../lib/format';
import { Link, useSearchParams } from 'react-router-dom';
import { addDays, dayKey, daysInRange, MONTHS, mondayIndex, WEEKDAYS_SHORT } from '../lib/dates';
import { useRangeTotals } from '../lib/queries';
import { useSettings } from '../lib/settings';
import { IChevL, IChevR } from '../components/icons';

export type Level = 'under' | 'ok' | 'over';

/** Within ±10 % of the goal counts as "on target". */
export function levelOf(kcal: number, goal: number): Level {
  const r = kcal / (goal || 1);
  if (r > 1.1) return 'over';
  if (r >= 0.9) return 'ok';
  return 'under';
}

export function CalendarScreen() {
  const [sp, setSp] = useSearchParams();
  const today = dayKey();
  const m = sp.get('m');
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : today.slice(0, 7);
  const [y, mo] = month.split('-').map(Number);

  const first = `${month}-01`;
  const last = dayKey(new Date(y, mo, 0));
  const gridStart = addDays(first, -mondayIndex(new Date(y, mo - 1, 1)));
  const gridEnd = addDays(last, 6 - mondayIndex(new Date(y, mo, 0)));
  const days = daysInRange(gridStart, gridEnd);

  const settings = useSettings();
  const totals = useRangeTotals(gridStart, gridEnd);

  const shift = (n: number) => {
    const d = new Date(y, mo - 1 + n, 1);
    setSp({ m: dayKey(d).slice(0, 7) }, { replace: true });
  };

  const monthDays = [...(totals?.entries() ?? [])].filter(([d]) => d >= first && d <= last && d <= today);
  const logged = monthDays.length;
  const avg = logged ? Math.round(monthDays.reduce((a, [, t]) => a + t.kcal, 0) / logged) : 0;
  const onTarget = monthDays.filter(([, t]) => levelOf(t.kcal, settings.kcalGoal) === 'ok').length;

  return (
    <>
      <div className="daybar">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mes anterior">
          <IChevL />
        </button>
        <h2 style={{ textTransform: 'capitalize', fontStyle: 'italic', fontWeight: 500 }}>
          {MONTHS[mo - 1]} <span className="mono" style={{ fontSize: 16, fontStyle: 'normal' }}>{y}</span>
        </h2>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Mes siguiente">
          <IChevR />
        </button>
      </div>

      <div className="cal" style={{ marginTop: 14 }}>
        {WEEKDAYS_SHORT.map((d) => (
          <div className="wd" key={d}>
            {d}
          </div>
        ))}
        {days.map((d) => {
          const t = totals?.get(d);
          const lvl = t ? levelOf(t.kcal, settings.kcalGoal) : null;
          const h = t ? Math.min(100, (t.kcal / (settings.kcalGoal || 1)) * 100) : 0;
          const cls = ['day', d.slice(0, 7) !== month && 'out', d === today && 'today'].filter(Boolean).join(' ');
          return (
            <Link key={d} to={d === today ? '/' : `/dia/${d}`} className={cls} aria-label={`${d}${t ? `, ${t.kcal} kcal` : ''}`}>
              {lvl && <span className={`lvl ${lvl}`} style={{ height: `${h}%` }} />}
              <span className="d">{Number(d.slice(8))}</span>
              <span className="k">{t ? t.kcal : ''}</span>
            </Link>
          );
        })}
      </div>

      <div className="legend">
        <span>
          <i className="under" />
          Por debajo
        </span>
        <span>
          <i className="ok" />
          En objetivo (±10 %)
        </span>
        <span>
          <i className="over" />
          Por encima
        </span>
      </div>

      <section className="section">
        <div className="section-head">
          <h3>Resumen del mes</h3>
          <Link to="/datos?p=month" className="kicker">
            Ver gráficas →
          </Link>
        </div>
        <div className="figures" style={{ borderTop: 'none' }}>
          <div className="figure">
            <span className="kicker">Días apuntados</span>
            <div className="v">{logged}</div>
          </div>
          <div className="figure">
            <span className="kicker">Media diaria</span>
            <div className="v">
              {fmt(avg)} <small>kcal</small>
            </div>
          </div>
          <div className="figure">
            <span className="kicker">En objetivo</span>
            <div className="v">
              {onTarget}
              <small> / {logged}</small>
            </div>
          </div>
          <div className="figure">
            <span className="kicker">Objetivo</span>
            <div className="v">
              {fmt(settings.kcalGoal)} <small>kcal</small>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
