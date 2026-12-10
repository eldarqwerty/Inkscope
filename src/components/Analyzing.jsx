import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { gsap, reducedMotion } from '../lib/motion.js';
import { LAW_REFS, lawLabel } from '../../shared/kzLaw.js';

// The "we are checking your contract" screen.
// Left: the user's own document (photo, pasted text, or a sketched page for a PDF) with a lens moving
// along the lines and findings being marked. Right: real progress, the articles being compared, and a tip.

const IMG = /\.(jpe?g|png|webp)$/i;
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function usePreview(files) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const img = files.find(f => IMG.test(f.name) || /^image\/(jpe?g|png|webp)$/.test(f.type));
    if (!img) return undefined;
    const u = URL.createObjectURL(img);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [files]);
  return url;
}

export default function Analyzing({ files = [], text = '', onCancel }) {
  const { t, lang } = useI18n();
  const ref = useRef(null);
  const [sec, setSec] = useState(0);
  const [lawI, setLawI] = useState(0);
  const [tipI, setTipI] = useState(0);
  const preview = usePreview(files);
  const pages = Math.max(1, files.length);
  const ids = useMemo(() => Object.keys(LAW_REFS).sort(() => Math.random() - 0.5), []);

  useEffect(() => {
    const a = setInterval(() => setSec(s => s + 1), 1000);
    const b = setInterval(() => setLawI(i => i + 1), 1100);
    const c = setInterval(() => setTipI(i => i + 1), 6500);
    return () => { clearInterval(a); clearInterval(b); clearInterval(c); };
  }, []);

  // Steps follow the clock: reading, then comparing with the law, then writing.
  const step = sec < 4 ? 1 : sec < 14 ? 2 : 3;
  // Progress eases towards 94% and waits there for the answer; it never pretends to be done.
  const progress = Math.round(94 * (1 - Math.exp(-sec / 14)));
  const page = Math.min(pages, 1 + Math.floor(sec / 2.5) % pages);

  const lines = useMemo(() => {
    if (text) return text.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 16);
    return null;
  }, [text]);

  useLayoutEffect(() => {
    if (reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.az-sheet', { y: 30, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 });
      gsap.fromTo('.az-beam', { top: '-6%' }, { top: '100%', duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true });
      gsap.to('.az-lens', {
        keyframes: [
          { x: 150, y: 40, duration: 1.4 }, { x: 40, y: 120, duration: 1.2 }, { x: 190, y: 190, duration: 1.5 },
          { x: 70, y: 270, duration: 1.3 }, { x: 170, y: 330, duration: 1.4 }, { x: 20, y: 20, duration: 1.6 },
        ],
        ease: 'sine.inOut', repeat: -1,
      });
      gsap.fromTo('.az-find', { scaleX: 0 }, {
        scaleX: 1, duration: 0.6, ease: 'power2.out', transformOrigin: '0 50%',
        stagger: { each: 1.6, repeat: -1, repeatDelay: 3.2 },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  const shown = [0, 1, 2].map(k => ids[(lawI + k) % ids.length]);
  const tips = [1, 2, 3, 4, 5];

  return (
    <section className="az" ref={ref} aria-live="polite" aria-busy="true">
      <div className="az-stage" aria-hidden="true">
        {pages > 1 && <div className="az-sheet az-back2" />}
        {pages > 1 && <div className="az-sheet az-back1" />}
        <div className="az-sheet az-front">
          {preview ? (
            <img className="az-photo" src={preview} alt="" />
          ) : lines ? (
            <div className="az-text">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>
          ) : (
            <div className="az-lines">
              {[88, 72, 94, 60, 90, 78, 84, 66, 92, 58, 86, 70, 80].map((w, i) => (
                <span key={i} style={{ width: `${w}%` }} />
              ))}
            </div>
          )}
          {/* findings being marked: red, amber, green */}
          <i className="az-find az-f1" /><i className="az-find az-f2" /><i className="az-find az-f3" />
          <div className="az-beam" />
          <div className="az-lens">
            <svg viewBox="0 0 64 64" width="64" height="64">
              <circle cx="32" cy="32" r="26" fill="rgba(255,255,255,0.18)" stroke="#111318" strokeWidth="3" />
              <circle cx="32" cy="32" r="8" fill="none" stroke="#ffc83d" strokeWidth="3" />
              <path d="M32 14v8M32 42v8M14 32h8M42 32h8" stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        {files.length > 0 && <span className="az-page mono">{t('load.page').replace('{n}', page).replace('{m}', pages)}</span>}
      </div>

      <div className="az-copy">
        <h2 className="h2">{t('load.h')}</h2>

        <div className="az-progress">
          <div className="az-bar"><span style={{ width: `${progress}%` }} /></div>
          <div className="az-meta mono"><span>{progress}%</span><span>{fmt(sec)}</span></div>
        </div>

        <ol className="az-steps">
          {[1, 2, 3].map(i => (
            <li key={i} className={step === i ? 'is-on' : step > i ? 'is-done' : ''}>
              <span className="az-dot">{step > i && <svg viewBox="0 0 16 16" width="12" height="12"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
              {t(`load.${i}`)}
            </li>
          ))}
        </ol>

        <div className={`az-feed ${step >= 2 ? 'is-live' : ''}`}>
          <p className="az-feed-h mono">{t('load.feed')}</p>
          <ul>
            {shown.map((id, k) => (
              <li key={`${id}-${lawI}-${k}`} className={k === 0 ? 'is-now' : ''}>
                <b className="mono">{lawLabel(id, lang)}</b>
                <span>{LAW_REFS[id].title[lang] || LAW_REFS[id].title.en}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="az-tip">
          <p className="az-tip-h">{t('load.tip')}</p>
          <p key={tipI} className="az-tip-t">{t(`load.tip${tips[tipI % tips.length]}`)}</p>
        </div>

        <div className="az-foot">
          <p className="muted small">{t('load.slow')}</p>
          {onCancel && <button type="button" className="textbtn" onClick={onCancel}>{t('load.cancel')}</button>}
        </div>
      </div>
    </section>
  );
}
