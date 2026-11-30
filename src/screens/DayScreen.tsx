import { fmt } from '../lib/format';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { addDays, dayKey, isValidDay, longDate, relativeLabel, timeOf } from '../lib/dates';
import { entryTotals, useDayEntries } from '../lib/queries';
import { sumNutrients } from '../lib/nutrition';
import { DEFAULT_SETTINGS, useSettings } from '../lib/settings';
import { KcalHero, Macros } from '../components/Summary';
import { IBarcode, ICamera, IChevL, IChevR, IPencil, IText } from '../components/icons';

export function DayScreen() {
  const params = useParams();
  const navigate = useNavigate();
  const today = dayKey();
  const date = isValidDay(params.date) ? params.date : today;
  const settings = useSettings();
  const entries = useDayEntries(date);
  const totals = sumNutrients((entries ?? []).flatMap((e) => e.items));

  const go = (n: number) => {
    const k = addDays(date, n);
    navigate(k === today ? '/' : `/dia/${k}`, { replace: true });
  };

  const needsGoal = !settings.profile && settings.kcalGoal === DEFAULT_SETTINGS.kcalGoal;
  const q = `?d=${date}`;

  return (
    <>
      <div className="daybar">
        <button className="icon-btn" onClick={() => go(-1)} aria-label="Día anterior">
          <IChevL />
        </button>
        <Link to={`/calendario?m=${date.slice(0, 7)}`} className="title">
          <strong>{relativeLabel(date)}</strong>
          <span className="kicker">{longDate(date)}</span>
        </Link>
        <button className="icon-btn" onClick={() => go(1)} aria-label="Día siguiente">
          <IChevR />
        </button>
      </div>

      <KcalHero totals={totals} settings={settings} />
      <Macros totals={totals} settings={settings} />

      {(needsGoal || !settings.apiKey) && (
        <div className="callout section">
          {needsGoal ? (
            <>
              Empieza calculando tu objetivo diario en <Link to="/ajustes">Ajustes</Link>. Ahora mismo uso 2.000 kcal por defecto.
            </>
          ) : (
            <>
              Para analizar fotos y descripciones con IA, añade tu clave gratuita de Gemini en <Link to="/ajustes">Ajustes</Link>.
            </>
          )}
        </div>
      )}

      <section className="ticket" aria-label="Comidas del día">
        <div className="ticket-head">
          Ticket · {date.split('-').reverse().join('/')} · {entries?.length ?? 0} {entries?.length === 1 ? 'línea' : 'líneas'}
        </div>

        {entries && entries.length === 0 && (
          <div className="empty">
            <p>{date === today ? 'Todavía no has apuntado nada hoy.' : 'Nada apuntado este día.'}</p>
            <div className="quick-add">
              <Link className="btn" to={`/anadir/foto${q}`}>
                <ICamera />
                Foto
              </Link>
              <Link className="btn" to={`/anadir/texto${q}`}>
                <IText />
                Texto
              </Link>
              <Link className="btn" to={`/anadir/codigo${q}`}>
                <IBarcode />
                Código
              </Link>
              <Link className="btn" to={`/anadir${q}`}>
                <IPencil />
                Otro
              </Link>
            </div>
          </div>
        )}

        {entries?.map((e) => {
          const t = entryTotals(e);
          return (
            <Link to={`/entrada/${e.id}`} className="ticket-line" key={e.id}>
              {e.photo ? <img className="thumb" src={e.photo} alt="" /> : <span className="time">{timeOf(e.createdAt)}</span>}
              <span className="what">
                <strong>{e.name}</strong>
                <span>
                  {e.photo && `${timeOf(e.createdAt)} · `}P {Math.round(t.protein)} · H {Math.round(t.carbs)} · G {Math.round(t.fat)}
                  {e.items.length > 1 && ` · ${e.items.length} ingr.`}
                </span>
              </span>
              <span className="kcal">
                {t.kcal}
                <small>kcal</small>
              </span>
            </Link>
          );
        })}

        {entries && entries.length > 0 && (
          <>
            <div className="ticket-total">
              <span>Total</span>
              <b>{fmt(totals.kcal)} kcal</b>
            </div>
            <div className="barcode-deco" aria-hidden />
          </>
        )}
      </section>
    </>
  );
}
