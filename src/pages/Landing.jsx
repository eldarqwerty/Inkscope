import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import HeroDoc from '../components/HeroDoc.jsx';
import SplitReveal from '../components/SplitReveal.jsx';
import { isHolidaySeason } from '../lib/season.js';
import CheckedOn from '../components/CheckedOn.jsx';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { gsap, reducedMotion } from '../lib/motion.js';
import { warmUp } from '../lib/api.js';
import { sampleAnalysis } from '../samples.js';
import { ACTS, LAW_COUNTS, LAW_REFS, LAW_BASE_CHECKED_ON, lawLabel, lawUrl } from '../../shared/kzLaw.js';

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Hero() {
  const { t, lang } = useI18n();
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-fade', { autoAlpha: 0, y: 18, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.55 });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" ref={ref}>
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow hero-fade">{t('hero.eyebrow')}</p>
          <SplitReveal as="h1" className="hero-h1" onScroll={false} delay={0.15}>
            {t('hero.h1a')} <em>{t('hero.h1b')}</em>
          </SplitReveal>
          <p className="hero-sub hero-fade">{t('hero.sub')}</p>
          <div className="hero-ctas hero-fade">
            <Link to="/scan" className="btn btn-ink btn-lg">{t('hero.cta')} <Arrow /></Link>
            <Link to="/create" className="btn btn-ghost btn-lg">{t('nav.create')}</Link>
          </div>
          <p className="hero-micro hero-fade">{t('hero.micro')}</p>
        </div>
        <HeroDoc />
      </div>
    </section>
  );
}

/** Keeps a sum such as 4 500 ₸ on one line. */
const whole = text => text.replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0');

/** Contract text with the yellow marker, drawn once when it comes into view. */
function Marked({ children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(ref.current, {
        backgroundSize: '0% 78%', duration: 1, ease: 'power2.inOut',
        scrollTrigger: { trigger: ref.current, start: 'top 82%', once: true },
      });
    });
    return () => ctx.revert();
  }, []);
  return <mark className="marked" ref={ref}>{children}</mark>;
}

// Clauses of the sample contracts. The sums are the ones their reports show.
const TRAPS = [{ id: 'rent', flag: 1 }, { id: 'job', flag: 1 }, { id: 'loan', flag: 1 }];

function Traps() {
  const { t, lang } = useI18n();
  return (
    <section className="section traps" id="problem">
      <div className="wrap">
        <h2 className="h2">{t('traps.h2')}</h2>
        <p className="lead traps-lead">{t('traps.sub')}</p>
        <div className="trap-rows">
          {TRAPS.map(({ id, flag }) => {
            const { title, quote } = sampleAnalysis(id, lang).flags[flag];
            return (
              <article className="trap" key={id}>
                <div>
                  <p className="trap-type">{t(`traps.${id}.tag`)}</p>
                  <h3 className="h3"><Link to={`/scan?sample=${id}`}>{title}</Link></h3>
                </div>
                <p className="trap-quote"><Marked>{quote}</Marked></p>
                <div>
                  <p className="trap-sum">{t(`traps.${id}.sum`)}</p>
                  <p className="trap-note">{whole(t(`traps.${id}.note`))}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** One clause on its way through the check: the photo, the finding, the message to send. */
function How() {
  const { t, lang } = useI18n();
  const { sourceText, flags } = sampleAnalysis('loan', lang);
  const flag = flags[0];
  const shows = [
    <div className="how-photo"><div className="how-sheet"><b>{sourceText.split('\n')[0]}</b><i /><i /><i /><i /><i /></div></div>,
    <div className="how-clause"><p><Marked>{whole(flag.quote)}</Marked></p><b>{lawLabel(flag.lawRefId, lang)}</b></div>,
    <div className="how-message"><p>{whole(flag.whatToSay)}</p></div>,
  ];
  return (
    <section className="section how" id="how">
      <div className="wrap">
        <h2 className="h2">{t('how.h2')}</h2>
        <ol className="how-steps">
          {shows.map((show, i) => (
            <li className="how-step" key={i}>
              <div className="how-show">{show}</div>
              <h3 className="h3">{i + 1}. {t(`how.${i + 1}.h`)}</h3>
              <p>{t(`how.${i + 1}.p`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LawBase() {
  const { t, lang } = useI18n();
  const rows = [LAW_COUNTS.stored, LAW_COUNTS.searched, LAW_COUNTS.explained, 0];
  return (
    <section className="section lawbase" id="law">
      <div className="wrap lawbase-grid">
        <div>
          <h2 className="h2">{t('law.h2a')} {t('law.h2b')}</h2>
          <p className="lead">{t('law.short')}</p>
        </div>
        <dl className="lb-rows">
          {rows.map((n, i) => (
            <div key={i}><dt>{t(`law.row${i + 1}`)}</dt><dd>{n.toLocaleString('ru-RU')}</dd></div>
          ))}
        </dl>
        <details className="lb-more">
          <summary>{t('law.more')}</summary>
          <p>{t('law.p')}</p>
          <p>{t('law.note')}</p>
          <p>{Object.values(ACTS).map(a => a.name[lang] || a.name.en).join(', ')}.</p>
          <ul>
            {Object.keys(LAW_REFS).map(id => (
              <li key={id}><a className="src-link" href={lawUrl(id, lang)} target="_blank" rel="noreferrer">{lawLabel(id, lang)}</a> {LAW_REFS[id].title[lang] || LAW_REFS[id].title.en}</li>
            ))}
          </ul>
          <p><CheckedOn />, {LAW_BASE_CHECKED_ON}</p>
        </details>
      </div>
    </section>
  );
}

function Privacy() {
  const { t, lang } = useI18n();
  return (
    <section className="section privacy-block">
      <div className="wrap privacy-grid">
        <div>
          <h2 className="h2">{t('priv.h2')}</h2>
          <Link to="/privacy" className="textlink">{t('priv.more')} <Arrow /></Link>
        </div>
        <ul className="privacy-list">
          {[1, 2, 3, 4].map(i => <li key={i}>{t(`priv.${i}`)}</li>)}
        </ul>
      </div>
    </section>
  );
}

function Faq() {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(0);
  return (
    <section className="section faq">
      <div className="wrap faq-grid">
        <div className="faq-side">
          <h2 className="h2">{t('faq.h2')}</h2>
          <p className="faq-lead">{t('faq.side')}</p>
          <Link to="/scan?sample=rent" className="textlink">{t('faq.sample')} <Arrow /></Link>
          {isHolidaySeason() && (
            <div className="ny-card">
              <svg className="ny-flake" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
                  <path d="M20 3v34M5.3 11.5l29.4 17M5.3 28.5l29.4-17" />
                  <path d="m15.5 6.5 4.5 4 4.5-4M15.5 33.5l4.5-4 4.5 4M6.6 17.6l6.1-.9-2.4-5.5M33.4 22.4l-6.1.9 2.4 5.5M6.6 22.4l6.1.9-2.4 5.5M33.4 17.6l-6.1-.9 2.4-5.5" />
                </g>
              </svg>
              <p className="ny-badge">{t('ny.badge')}</p>
              <h3 className="ny-title">{t('ny.title')}</h3>
              <p className="ny-text">{t('ny.text')}</p>
              <Link to="/scan" className="btn btn-marker btn-sm">{t('nav.cta')}</Link>
            </div>
          )}
        </div>
        <div className="faq-list">
          {[1, 2, 3, 4, 5].map(i => (
            <div className={`faq-item ${open === i ? 'is-open' : ''}`} key={i}>
              <button type="button" className="faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? 0 : i)}>
                <span>{t(`faq.q${i}`)}</span>
                <span className="faq-plus" aria-hidden="true" />
              </button>
              <div className="faq-a"><div><p>{t(`faq.a${i}`)}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  const { t } = useI18n();
  return (
    <section className="final">
      <div className="wrap final-inner">
        <h2 className="h2 final-h">{t('hero.h1a')} <em>{t('hero.h1b')}</em></h2>
        <Link to="/scan" className="btn btn-ink btn-lg">{t('hero.cta')} <Arrow /></Link>
      </div>
    </section>
  );
}

export default function Landing() {
  useEffect(() => { warmUp(); }, []);
  return (
    <main>
      <Hero />
      <Traps />
      <How />
      <LawBase />
      <Privacy />
      <Faq />
      <FinalCta />
    </main>
  );
}
