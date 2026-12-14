import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { gsap, reducedMotion } from '../lib/motion.js';

const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// A sketched contract page: a centred title, then paragraphs of grey lines.
// Some lines carry a marker stroke (red / amber / green) that sits exactly on the line,
// so the marks never drift the way they did over a real photo.
const PAGE = [
  { w: 52, title: true }, { w: 34, title: true, gapAfter: true },
  { w: 94 }, { w: 88 }, { w: 91, mark: 'f1' }, { w: 62, gapAfter: true },
  { w: 90 }, { w: 95 }, { w: 84, mark: 'f2' }, { w: 92, mark: 'f2' }, { w: 48, gapAfter: true },
  { w: 93 }, { w: 86 }, { w: 90 }, { w: 70, gapAfter: true },
  { w: 92 }, { w: 89, mark: 'f3' }, { w: 58, gapAfter: true },
  { w: 94 }, { w: 80 },
];

export default function Analyzing({ files = [], onCancel, jurisdiction }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const [sec, setSec] = useState(0);
  const pages = files.length;

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSec(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const sheet = ref.current.querySelector('.az-front');
      const duration = 3.6;
      const scan = gsap.timeline({ repeat: -1, repeatDelay: 0.35 });
      scan.fromTo('.az-beam', { yPercent: -100 }, { yPercent: 0, ease: 'none', duration });
      sheet.querySelectorAll('.az-find').forEach(mark => {
        const position = mark.parentElement.offsetTop / sheet.clientHeight;
        scan.fromTo(mark, { scaleX: 0 }, { scaleX: 1, duration: .36, ease: 'power2.out' }, position * duration);
      });
      scan.to('.az-find', { opacity: 0, duration: .35 }, duration + .3);
    }, ref);
    return () => ctx.revert();
  }, []);

  const tip = jurisdiction === 'KZ' && !reducedMotion() ? 1 + Math.floor(sec / 9) % 5 : 5;
  return (
    <section className="az" ref={ref}>
      <div className="az-stage" aria-hidden="true">
        {pages > 1 && <div className="az-sheet az-back2" />}
        {pages > 1 && <div className="az-sheet az-back1" />}
        <div className="az-sheet az-front">
          <div className="az-lines">
            {PAGE.map((r, i) => (
              <span key={i} className={`${r.title ? 'is-title' : ''} ${r.gapAfter ? 'gap-after' : ''}`} style={{ width: `${r.w}%` }}>
                {r.mark && <i className={`az-find az-${r.mark}`} />}
              </span>
            ))}
          </div>
          <div className="az-beam" />
        </div>
      </div>
      <div className="az-copy">
        <h2 className="h2" role="status">{t('load.h')}</h2>
        <div className="az-progress">
          <div className="az-meta mono"><span>{t('load.elapsed')}</span><time>{fmt(sec)}</time></div>
          <div className="az-bar" aria-hidden="true"><span /></div>
        </div>
        <div className="az-foot">
          <p className="muted small">{t('load.slow')}</p>
          {onCancel && <button type="button" className="textbtn" onClick={onCancel}>{t('load.cancel')}</button>}
        </div>
        <div className="az-tip">
          <p className="az-tip-h">{t('load.tip')}</p>
          <p key={tip} className="az-tip-t">{t(`load.tip${tip}`)}</p>
        </div>
      </div>
    </section>
  );
}
