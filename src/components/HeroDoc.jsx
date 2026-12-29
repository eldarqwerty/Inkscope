import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { useLabels } from '../lib/labels.js';
import { Link } from '../lib/router.jsx';
import { lawLabel } from '../../shared/kzLaw.js';
import { sampleAnalysis } from '../samples.js';

const examples = ['loan', 'rent', 'job'];
const icons = {
  loan: 'M3 6h18v13H3z M3 10h18 M6 15h3',
  rent: 'M3 10l9-7 9 7 M5 9v12h5v-7h4v7h5V9',
  job: 'M3 7h18v13H3z M8 7V4h8v3 M3 11l9 3 9-3 M12 13v3',
};

// The flat stack stays for people who asked for less motion or less data, for weak phones and
// for browsers without a real graphics card.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)');
function canDraw() {
  const { connection, deviceMemory, hardwareConcurrency } = navigator;
  if (calm().matches || connection?.saveData || /[23]g/.test(connection?.effectiveType || '')) return false;
  if (deviceMemory <= 2 || hardwareConcurrency <= 2) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** 'wait' while the 3D stack loads, then '3d', or 'flat' if it can not or is late. */
function useStack(ref, index) {
  const [view, setView] = useState(() => canDraw() ? 'wait' : 'flat');
  const stack = useRef(null);
  const shown = useRef(index);

  useEffect(() => {
    if (view !== 'wait') return undefined;
    let over = false;
    let made = null;
    const flat = () => {
      over = true;
      clearTimeout(late);
      clearTimeout(slow);
      if (made) ref.current.dataset.still = '';   // seen once, do not play it again
      made?.destroy();
      made = stack.current = null;
      setView('flat');
    };
    const late = setTimeout(flat, 2500);
    const slow = setTimeout(flat, 1000);     // the fonts are still on their way: do not ask for more
    const quiet = calm();
    quiet.addEventListener('change', flat);
    document.fonts.ready
      .then(() => new Promise(done => (window.requestIdleCallback || setTimeout)(done, { timeout: 400 })))
      .then(() => { clearTimeout(slow); return over ? null : import('../lib/stack3d.js'); })
      .then(m => m && !over ? m.createStack(ref.current, flat) : null)
      .then(s => {
        if (!s) return;
        if (over) return void s.destroy();
        clearTimeout(late);
        made = stack.current = s;
        s.start();
        setView('3d');
      })
      .catch(e => {
        if (over) return;
        console.warn('[inkscope] flat stack:', e.message);
        flat();
      });
    return () => {
      over = true;
      clearTimeout(late);
      clearTimeout(slow);
      quiet.removeEventListener('change', flat);
      made?.destroy();
      stack.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    delete ref.current.dataset.still;
    if (!stack.current) return;
    ref.current.dataset.turned = '';
    stack.current.change();
  }, [index]);

  return view;
}

export default function HeroDoc() {
  const { t } = useI18n();
  const l = useLabels();
  const [index, select] = useState(0);
  const touch = useRef(null);
  const tabs = useRef(null);
  const sheets = useRef(null);
  const view = useStack(sheets, index);
  function move(delta, from = index, focus = false) {
    const next = (from + delta + examples.length) % examples.length;
    select(next);
    if (focus) tabs.current.children[next].focus();
  }

  function onSwipe(e) {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(end.clientY - start.clientY)) {
      move(dx < 0 ? 1 : -1);
    }
  }

  return <section className="herodoc" aria-label={t('samples.h2')}>
    <div className="hd-picks" ref={tabs} role="group" aria-label={t('hero.cta2')}>
      {examples.map((key,i) => <button type="button" key={key} aria-pressed={i === index}
        onClick={() => select(i)} onKeyDown={e => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            move(e.key === 'ArrowRight' ? 1 : -1, i, true);
          }
        }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={icons[key]} /></svg>
        {key === 'job' ? l('', 'Работа','Job','Жұмыс') : t('res.type.' + key)}
      </button>)}
    </div>
    <div className="hd-stack" ref={sheets} data-view={view} onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchEnd={onSwipe} onTouchCancel={() => { touch.current = null; }} aria-live="polite" aria-atomic="true">
      {examples.map((id, i) => <Example key={id} id={id} index={i} active={i === index} />)}
    </div>
  </section>;
}

function Example({ id, index, active }) {
  const { t, lang } = useI18n();
  const l = useLabels();
  const { sourceText, flags } = sampleAnalysis(id, lang);
  const [title, meta] = sourceText.split('\n');
  const flag = flags[0];
  const clause = sourceText.split('\n').find(line => line.includes(flag.quote)) || flag.quote;

  return <div className="hd-sheet" aria-hidden={!active}>
    <article className="hd-paper">
      <div className="hd-caption mono">
        <span>{l('', 'Пример','Sample','Мысал')} · 0{index+1} / 03</span>
        <span aria-hidden="true">•••</span>
      </div>
      <h2>{title}</h2>
      <p className="hd-meta mono">{meta}</p>
      <div className="hd-bars" aria-hidden="true"><i/><i/></div>
      <p className="hd-excerpt"><mark>{clause}</mark></p>
      <div className="hd-bars" aria-hidden="true"><i/><i/></div>
      <div className="hd-scan" aria-hidden="true" />
    </article>
    <Link className="hd-note" to={'/scan?sample='+id}>
      <div className="hd-risk"><i aria-hidden="true" />{flag.title}</div>
      <p>{flag.explanation.split('. ')[0].replace(/\.$/,'')}.</p>
      <div className="hd-bottom"><span className="mono">{lawLabel(flag.lawRefId,lang)}</span>
        <span>{t('samples.open')} ↗</span>
      </div>
    </Link>
  </div>;
}
