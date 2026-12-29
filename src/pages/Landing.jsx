import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import HeroDoc from '../components/HeroDoc.jsx';
import TrapObject from '../components/TrapObject.jsx';
import SplitReveal from '../components/SplitReveal.jsx';
import Reveal from '../components/Reveal.jsx';
import CountUp from '../components/CountUp.jsx';
import { isHolidaySeason } from '../lib/season.js';
import pen from '../assets/home/pen.webp';
import penShadow from '../assets/home/pen-shadow.webp';
import CheckedOn from '../components/CheckedOn.jsx';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { gsap, reducedMotion } from '../lib/motion.js';
import { whole } from '../lib/text.js';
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
              <article className={`trap trap-${id}`} key={id}>
                <div className="trap-text">
                  <p className="trap-type">{t(`traps.${id}.tag`)}</p>
                  <h3 className="h3"><Link to={`/scan?sample=${id}`}>{title}</Link></h3>
                  <p className="trap-quote"><Marked>{quote}</Marked></p>
                </div>
                <div className="trap-cost">
                  <p className="trap-sum">{t(`traps.${id}.sum`)}</p>
                  <p className="trap-note">{whole(t(`traps.${id}.note`))}</p>
                </div>
                <TrapObject id={id} />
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
  const ids = Object.keys(LAW_REFS);
  // Each chip opens the full act on the official site. The second copy only exists for the endless loop.
  const makeRow = copy => ids.map(id => (
    <a
      className="lb-item" key={`${copy}-${id}`}
      href={lawUrl(id, lang)} target="_blank" rel="noreferrer"
      aria-hidden={copy ? true : undefined} tabIndex={copy ? -1 : undefined}
    >
      <span className="mono">{lawLabel(id, lang)}</span>
      {LAW_REFS[id].title[lang] || LAW_REFS[id].title.en}
      <svg className="lb-ext" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
    </a>
  ));
  return (
    <section className="section lawbase" id="law">
      <div className="wrap lawbase-grid">
        <div>
          <p className="kicker kicker-light">{t('law.kicker')}</p>
          <SplitReveal className="h2 h2-light">
            {t('law.h2a')} <em>{t('law.h2b')}</em>
          </SplitReveal>
          <p className="lead lead-light">{t('law.p')}</p>
          <p className="lb-note">{t('law.note')}</p>
          <p className="lb-acts mono">
            {Object.values(ACTS).map(a => a.name[lang] || a.name.en).join(' · ')}
          </p>
        </div>
        <Reveal className="lb-stats">
          {['acts', 'stored', 'searched', 'explained'].map((key, i) => (
            <div className="lb-stat" data-reveal key={key}><CountUp to={LAW_COUNTS[key]} className="lb-num" /><span>{t(`law.stat${i + 1}`)}</span></div>
          ))}
        </Reveal>
      </div>
      <div className="marquee" aria-label={t('law.kicker')}>
        <div className="marquee-track">{makeRow(0)}{makeRow(1)}</div>
      </div>
      <p className="wrap lb-checked mono"><CheckedOn /> · {LAW_BASE_CHECKED_ON}</p>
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

/** The last page of the sample lease: the landlord has signed, the pen waits over the line of the tenant. */
function LastPage() {
  const { lang } = useI18n();
  const ref = useRef(null);
  const { sourceText } = sampleAnalysis('rent', lang);
  const lines = sourceText.slice(sourceText.search(/^7\. /m)).split('\n').filter(Boolean);
  const [head, risky, head2, plain, ...sides] = lines;
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ scrollTrigger: { trigger: ref.current.parentElement, start: 'top 80%', once: true } })
        .from(ref.current, { yPercent: 45, rotation: 7, duration: 1.1, ease: 'power3.out' })
        .from('.lp-pen', { x: 110, y: -80, rotation: 9, duration: 1.2, ease: 'power3.out' }, 0.75)
        .from('.lp-pen', { autoAlpha: 0, duration: 0.3 }, 0.75)
        .from('.lp-shade', { x: 150, y: 50, autoAlpha: 0, duration: 1.2, ease: 'power3.out' }, 0.75);
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <div className="last-page" aria-hidden="true">
      <div className="lp-sheet" ref={ref}>
        <b>{head}</b>
        <p><Marked>{risky}</Marked></p>
        <b>{head2}</b>
        <p>{plain}</p>
        <div className="lp-signs">
          {sides.map((side, i) => {
            const who = side.split(':')[0];
            return (
              <div className="lp-sign" key={who}>
                <span>{who}</span>
                <span className="lp-line">
                  {i === 1 && <>
                    <span className="lp-lift is-shade"><img className="lp-shade" src={penShadow} width="450" height="270" alt="" loading="lazy" /></span>
                    <span className="lp-lift"><img className="lp-pen" src={pen} width="900" height="540" alt="" loading="lazy" /></span>
                  </>}
                  {i === 0 && (
                    <svg viewBox="0 0 120 40" width="120" height="40">
                      <path d="M6 29C14 10 26 3 25 13 24 24 9 35 15 34c9-2 15-20 20-19 4 1-4 15 1 15 6 0 9-13 13-13 3 0-2 12 3 12 6 0 8-11 12-11 3 0 0 10 5 10 9 0 18-9 45-13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FinalCta() {
  const { t } = useI18n();
  return (
    <section className="final">
      <div className="wrap final-inner">
        <div className="final-copy">
          <h2 className="h2 final-h">{t('hero.h1a')} <em>{t('hero.h1b')}</em></h2>
          <Link to="/scan" className="btn btn-marker btn-lg">{t('hero.cta')} <Arrow /></Link>
          <p className="final-micro">{t('hero.micro')}</p>
        </div>
        <LastPage />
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
