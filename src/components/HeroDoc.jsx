import { useRef, useState } from 'react';
import { useStack } from '../lib/useStack.js';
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
