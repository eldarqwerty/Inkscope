import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import HeroDoc from '../components/HeroDoc.jsx';
import SplitReveal from '../components/SplitReveal.jsx';
import Reveal from '../components/Reveal.jsx';
import CountUp from '../components/CountUp.jsx';
import SpotlightCard from '../components/SpotlightCard.jsx';
import { TreeScene } from '../components/XmasTree.jsx';
import { isHolidaySeason } from '../lib/season.js';
import CheckedOn from '../components/CheckedOn.jsx';
import LawChip from '../components/LawChip.jsx';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { gsap, reducedMotion } from '../lib/motion.js';
import { warmUp } from '../lib/api.js';
import { ACTS, LAW_REFS, LAW_BASE_CHECKED_ON, lawLabel, lawUrl } from '../../shared/kzLaw.js';
import { SAMPLES, SAMPLE_ORDER, sampleText } from '../samples.js';

const LAW_COUNT = Object.keys(LAW_REFS).length;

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
            <Link to="/scan?sample=loan" className="textbtn">{t('hero.cta2')} ↗</Link>
          </div>
          <p className="hero-micro hero-fade">{t('hero.micro')}</p>
        </div>
        <HeroDoc />
      </div>
    </section>
  );
}

function Traps() {
  const { t, lang } = useI18n();
  const items = [
    { k: 'rent', law: 'CCS-552', n: '01' },
    { k: 'job', law: 'LC-36', n: '02' },
    { k: 'loan', law: 'MF-7', n: '03' },
  ];
  return (
    <section className="section traps" id="problem">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">{t('traps.kicker')}</p>
          <SplitReveal className="h2">{t('traps.h2')}</SplitReveal>
          <p className="lead">{t('traps.sub')}</p>
        </div>
        <Reveal className="trap-grid">
          {items.map(it => (
            <article className="trap" key={it.k} data-reveal>
              <div className="trap-top">
                <span className="tag">{t(`traps.${it.k}.tag`)}</span>
                <span className="trap-n mono">{it.n}</span>
              </div>
              <h3 className="h3"><span className="marker-under">{t(`traps.${it.k}.h`)}</span></h3>
              <p>{t(`traps.${it.k}.p`)}</p>
              <LawChip id={it.law} />
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function How() {
  const { t, lang } = useI18n();
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.how-rail-fill', { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: '.how-steps', start: 'top 75%', end: 'bottom 55%', scrub: true },
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section className="section how" id="how" ref={ref}>
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">{t('how.kicker')}</p>
          <SplitReveal className="h2">{t('how.h2')}</SplitReveal>
        </div>
        <div className="how-rail" aria-hidden="true"><span className="how-rail-fill" /></div>
        <Reveal className="how-steps">
          {[1, 2, 3].map(i => (
            <div className="how-step" key={i} data-reveal>
              <span className="how-n mono">0{i}</span>
              <h3 className="h3">{t(`how.${i}.h`)}</h3>
              <p>{t(`how.${i}.p`)}</p>
            </div>
          ))}
        </Reveal>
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
          <p className="lb-acts mono">
            {Object.values(ACTS).map(a => a.name[lang] || a.name.en).join(' · ')}
          </p>
        </div>
        <Reveal className="lb-stats">
          <div className="lb-stat" data-reveal><CountUp to={LAW_COUNT} className="lb-num" /><span>{t('law.stat1')}</span></div>
          <div className="lb-stat" data-reveal><CountUp to={3} className="lb-num" /><span>{t('law.stat2')}</span></div>
          <div className="lb-stat" data-reveal><CountUp to={3} className="lb-num" /><span>{t('law.stat3')}</span></div>
          <div className="lb-stat" data-reveal><span className="lb-num">0</span><span>{t('law.stat4')}</span></div>
        </Reveal>
      </div>
      <div className="marquee" aria-label={t('law.kicker')}>
        <div className="marquee-track">{makeRow(0)}{makeRow(1)}</div>
      </div>
      <p className="wrap lb-checked mono"><CheckedOn /> · {LAW_BASE_CHECKED_ON}</p>
    </section>
  );
}

const FEAT_ICONS = {
  missing: <path d="M4 6h16M4 12h10M4 18h6M17 15l4 4m0-4-4 4" />,
  lang: <path d="M3 5h10M8 3v2m3 0c-1 5-4 8-8 9m3-6c1 2 3 4 6 5m3 6 4-10 4 10m-6.5-3h5" />,
  ask: <path d="M5 5h14v10H9l-4 4V5Zm5 4h4m-4 3h2" />,
  say: <path d="M4 12 20 4l-4 16-4-6-8-2Zm8 2 8-10" />,
  cal: <path d="M4 7h16v13H4V7Zm0 4h16M8 4v4m8-4v4m-6 7h4" />,
  share: <path d="M12 4v11m-4-7 4-4 4 4M5 14v6h14v-6" />,
};

function Features() {
  const { t, lang } = useI18n();
  const keys = ['missing', 'lang', 'ask', 'say', 'cal', 'share'];
  return (
    <section className="section features">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">{t('feat.kicker')}</p>
          <SplitReveal className="h2">{t('feat.h2')}</SplitReveal>
        </div>
        <Reveal className="feat-grid">
          {keys.map(k => (
            <SpotlightCard className="feat" key={k} data-reveal>
              <svg className="feat-ico" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {FEAT_ICONS[k]}
              </svg>
              <h3 className="h3">{t(`feat.${k}.h`)}</h3>
              <p>{t(`feat.${k}.p`)}</p>
            </SpotlightCard>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Samples() {
  const { t, lang } = useI18n();
  return (
    <section className="section samples" id="samples">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">{t('samples.kicker')}</p>
          <SplitReveal className="h2">{t('samples.h2')}</SplitReveal>
        </div>
        <Reveal className="sample-grid">
          {SAMPLE_ORDER.map(id => {
            const s = SAMPLES[id];
            const hi = s.flags.filter(f => f.risk === 'high').length;
            const viol = s.flags.filter(f => f.lawStatus === 'violates').length;
            return (
              <Link to={`/scan?sample=${id}`} className="sample-card" key={id} data-reveal>
                <div className="sample-paper" aria-hidden="true">
                  {sampleText(id, lang).split('\n').filter(Boolean).slice(0, 9).map((l, i) => <span key={i}>{l}</span>)}
                </div>
                <div className="sample-body">
                  <span className="tag">{t(`res.type.${s.contractType}`)}</span>
                  <h3 className="h3">{t(`sample.${id}`)}</h3>
                  <p className="mono sample-d">{t(`sample.${id}.d`)}</p>
                  <div className="sample-counts">
                    <span className="pill pill-high">{hi} {t('res.high').toLowerCase()}</span>
                    {viol > 0 && <span className="pill pill-law">{viol} × {t('res.status.violates').toLowerCase()}</span>}
                  </div>
                  <span className="sample-open">{t('samples.open')} <Arrow /></span>
                </div>
              </Link>
            );
          })}
        </Reveal>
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
          <p className="kicker">{t('priv.kicker')}</p>
          <SplitReveal className="h2">{t('priv.h2')}</SplitReveal>
          <Link to="/privacy" className="textlink">{t('priv.more')} <Arrow /></Link>
        </div>
        <Reveal as="ul" className="privacy-list">
          {[1, 2, 3, 4].map(i => (
            <li key={i} data-reveal>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {t(`priv.${i}`)}
            </li>
          ))}
        </Reveal>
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
          <SplitReveal className="h2">{t('faq.h2')}</SplitReveal>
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
  const { t, lang } = useI18n();
  return (
    <section className="final">
      <div className="wrap final-inner">
        <SplitReveal className="h2 final-h">
          {t('hero.h1a')} <em>{t('hero.h1b')}</em>
        </SplitReveal>
        <Link to="/scan" className="btn btn-light btn-lg">{t('hero.cta')} <Arrow /></Link>
      </div>
      {isHolidaySeason() && <TreeScene className="final-tree" />}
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
      <Features />
      <Samples />
      <Privacy />
      <Faq />
      <FinalCta />
    </main>
  );
}
