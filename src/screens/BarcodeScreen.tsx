import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { IScannerControls } from '@zxing/browser';
import { fetchProduct, type Product } from '../lib/openfoodfacts';
import { itemFromPer100 } from '../lib/nutrition';
import { setDraft } from '../lib/draft';
import { useTargetDate } from './AddScreen';
import { BackLink } from './AiScreens';
import { IArrowR, IBarcode } from '../components/icons';

type Phase = 'idle' | 'scanning' | 'loading' | 'found' | 'notfound';

export function BarcodeScreen() {
  const date = useTargetDate();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [code, setCode] = useState('');
  const [product, setProduct] = useState<Product | null>(null);
  const [grams, setGrams] = useState(100);
  const [error, setError] = useState('');

  const stop = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
  };

  useEffect(() => stop, []);

  const lookup = async (raw: string) => {
    stop();
    setCode(raw);
    setPhase('loading');
    setError('');
    try {
      const p = await fetchProduct(raw);
      if (!p) {
        setPhase('notfound');
        return;
      }
      setProduct(p);
      setGrams(p.serving ? Math.round(p.serving) : 100);
      setPhase('found');
    } catch (err) {
      setError((err as Error).message);
      setPhase('idle');
    }
  };

  const scan = async () => {
    setError('');
    setPhase('scanning');
    try {
      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
        import('@zxing/browser'),
        import('@zxing/library'),
      ]);
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
      ]);
      const reader = new BrowserMultiFormatReader(hints);
      let done = false;
      controlsRef.current = await reader.decodeFromConstraints(
        { video: { facingMode: 'environment' } },
        videoRef.current!,
        (result, _err, ctrl) => {
          if (result && !done) {
            done = true;
            ctrl.stop();
            navigator.vibrate?.(60);
            lookup(result.getText());
          }
        },
      );
    } catch {
      setPhase('idle');
      setError('No se ha podido abrir la cámara. Da permiso a la cámara o escribe el código a mano.');
    }
  };

  const review = () => {
    if (!product) return;
    setDraft({
      date,
      name: product.name,
      source: 'barcode',
      items: [itemFromPer100(product.name, grams, product.per100)],
    });
    navigate('/revisar');
  };

  const kcal = product ? Math.round((product.per100.kcal * grams) / 100) : 0;

  return (
    <div className="stack">
      <BackLink />
      <h1>
        Código de <em>barras</em>
      </h1>

      {(phase === 'idle' || phase === 'scanning' || phase === 'notfound') && (
        <>
          <div className={`photo-frame${phase === 'scanning' ? ' scanning' : ''}`}>
            {phase === 'scanning' && <div className="scanline" />}
            <video ref={videoRef} className="scanner" muted playsInline style={{ display: phase === 'scanning' ? 'block' : 'none' }} />
            {phase !== 'scanning' && (
              <button className="ph" style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={scan}>
                <IBarcode />
                Toca para escanear
              </button>
            )}
          </div>
          {phase === 'scanning' ? (
            <button
              className="btn block"
              onClick={() => {
                stop();
                setPhase('idle');
              }}
            >
              Cancelar
            </button>
          ) : (
            <button className="btn primary block" onClick={scan}>
              <IBarcode /> Escanear
            </button>
          )}
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim()) lookup(code.trim());
            }}
          >
            <label className="field" style={{ flex: 1 }}>
              <span className="label">O escribe el código</span>
              <input className="input" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="8410000000000" />
            </label>
            <button className="btn" type="submit" disabled={!code.trim()} aria-label="Buscar">
              <IArrowR />
            </button>
          </form>
        </>
      )}

      {phase === 'loading' && (
        <div className="thinking">
          Buscando {code}
          <span className="dots" />
        </div>
      )}

      {phase === 'notfound' && (
        <div className="callout">
          No encuentro el producto {code} en Open Food Facts. Puedes <Link to={`/anadir/texto?d=${date}`}>describirlo con IA</Link> o probar otro código.
        </div>
      )}

      {error && <div className="error">{error}</div>}

      {phase === 'found' && product && (
        <div className="stack fade-in">
          <div className="card row" style={{ alignItems: 'flex-start' }}>
            {product.image && <img src={product.image} alt="" style={{ width: 64, height: 64, objectFit: 'contain', background: '#fff' }} />}
            <div>
              <h3>{product.name}</h3>
              <div className="mono small muted" style={{ marginTop: 6 }}>
                Por 100 g: {product.per100.kcal} kcal · P {product.per100.protein} · H {product.per100.carbs} · G {product.per100.fat}
              </div>
            </div>
          </div>

          <label className="field">
            <span className="label">¿Cuántos gramos?</span>
            <input className="input" type="number" inputMode="decimal" min={0} value={grams || ''} onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))} />
          </label>
          <div className="chips">
            {product.serving && (
              <button className="chip" onClick={() => setGrams(Math.round(product.serving!))} aria-pressed={grams === Math.round(product.serving)}>
                1 ración · {Math.round(product.serving)} g
              </button>
            )}
            {[30, 50, 100, 200].map((g) => (
              <button key={g} className="chip" onClick={() => setGrams(g)} aria-pressed={grams === g}>
                {g} g
              </button>
            ))}
          </div>

          <div className="result spread">
            <span className="label" style={{ margin: 0 }}>
              {grams} g
            </span>
            <span className="big">{kcal} kcal</span>
          </div>

          <button className="btn primary block" onClick={review} disabled={grams <= 0}>
            Revisar y apuntar <IArrowR />
          </button>
          <button
            className="btn ghost block sm"
            onClick={() => {
              setProduct(null);
              setCode('');
              setPhase('idle');
            }}
          >
            Escanear otro
          </button>
        </div>
      )}
    </div>
  );
}
