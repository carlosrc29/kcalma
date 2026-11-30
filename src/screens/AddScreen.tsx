import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { dayKey, isValidDay, longDate, relativeLabel } from '../lib/dates';
import { setDraft } from '../lib/draft';
import { uid } from '../lib/nutrition';
import { useSavedMeals, type SavedMeal } from '../lib/queries';
import { IArrowR, IBarcode, ICamera, IPencil, IStar, IText } from '../components/icons';

export function useTargetDate() {
  const [sp] = useSearchParams();
  const d = sp.get('d');
  return isValidDay(d) ? d : dayKey();
}

export function AddScreen() {
  const date = useTargetDate();
  const navigate = useNavigate();
  const saved = useSavedMeals();
  const q = `?d=${date}`;

  const manual = () => {
    setDraft({
      date,
      name: '',
      source: 'manual',
      items: [{ id: uid(), name: '', grams: 100, kcal: 0, protein: 0, carbs: 0, fat: 0 }],
    });
    navigate('/revisar');
  };

  const pickSaved = (m: SavedMeal) => {
    setDraft({ date, name: m.name, source: 'saved', items: m.items.map((i) => ({ ...i, id: uid() })) });
    navigate('/revisar');
  };

  return (
    <>
      <h1>
        ¿Qué has <em>comido</em>?
      </h1>
      <p className="kicker" style={{ margin: '8px 0 22px' }}>
        Se apunta en: {relativeLabel(date)} · {longDate(date)}
      </p>

      <nav className="menu">
        <Link to={`/anadir/foto${q}`}>
          <span className="n">01</span>
          <span>
            <strong>Haz una foto</strong>
            <span className="d">La IA detecta ingredientes, gramos y calorías</span>
          </span>
          <ICamera />
        </Link>
        <Link to={`/anadir/texto${q}`}>
          <span className="n">02</span>
          <span>
            <strong>Descríbelo</strong>
            <span className="d">“Dos tostadas con aceite y un café con leche”</span>
          </span>
          <IText />
        </Link>
        <Link to={`/anadir/codigo${q}`}>
          <span className="n">03</span>
          <span>
            <strong>Código de barras</strong>
            <span className="d">Productos envasados (Open Food Facts)</span>
          </span>
          <IBarcode />
        </Link>
        <button onClick={manual}>
          <span className="n">04</span>
          <span>
            <strong>A mano</strong>
            <span className="d">Escribe tú los ingredientes y sus valores</span>
          </span>
          <IPencil />
        </button>
      </nav>

      {saved && saved.favorites.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h3>Favoritos</h3>
            <IStar filled width={16} height={16} style={{ color: 'var(--tomato)' }} />
          </div>
          <SavedList meals={saved.favorites} onPick={pickSaved} />
        </section>
      )}

      {saved && saved.recents.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h3>Recientes</h3>
            <span className="kicker">Toca para repetir</span>
          </div>
          <SavedList meals={saved.recents} onPick={pickSaved} />
        </section>
      )}
    </>
  );
}

function SavedList({ meals, onPick }: { meals: SavedMeal[]; onPick: (m: SavedMeal) => void }) {
  return (
    <div className="saved-list">
      {meals.map((m) => (
        <button className="saved-item" key={m.key} onClick={() => onPick(m)}>
          <span>
            <strong>{m.name}</strong>
            <span>
              {m.items.length} {m.items.length === 1 ? 'ingrediente' : 'ingredientes'} · {m.items.reduce((a, i) => a + i.grams, 0)} g
            </span>
          </span>
          <span className="row">
            <span className="k">{m.kcal} kcal</span>
            <IArrowR width={16} height={16} />
          </span>
        </button>
      ))}
    </div>
  );
}
