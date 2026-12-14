import { useLabels } from '../lib/labels.js';
import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';
import { Link, toHref, useRouter } from '../lib/router.jsx';
import { useI18n, LANG_LABEL } from '../i18n.jsx';
import { scrollToTarget } from '../lib/motion.js';

export function LangSwitch({ compact = false }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={`langswitch ${compact ? 'is-compact' : ''}`} role="group" aria-label="Language">
      {Object.keys(LANG_LABEL).map(l => (
        <button key={l} type="button" className={l === lang ? 'is-on' : ''} aria-pressed={l === lang} onClick={() => setLang(l)}>
          {LANG_LABEL[l]}
        </button>
      ))}
    </div>
  );
}

export default function Nav() {
  const { t } = useI18n();
  const l = useLabels();
  const [expanded, toggle] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const close = e => { if (e.key === 'Escape' || (e.type === 'click' && !e.target.closest('.menu-trigger'))) toggle(false); };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => {document.removeEventListener('click', close);document.removeEventListener('keydown', close);};
  }, [expanded]);
  const { path, navigate } = useRouter();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const goSection = id => e => {
    e.preventDefault();
    if (path !== '/') {
      navigate('/');
      setTimeout(() => scrollToTarget(`#${id}`), 80);
    } else scrollToTarget(`#${id}`);
  };

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="nav-inner">
        <Link to="/" className="brand" aria-label="inkscope home">
          <Logo size={30} />
          <span className="brand-word">inkscope</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          <a href={toHref("/#how")} onClick={goSection('how')}>{t('nav.how')}</a>
          <a href={toHref("/#law")} onClick={goSection('law')}>{t('nav.law')}</a>
          <Link to="/create">{t('nav.create')}</Link>
          <Link to="/pricing">{l('pricing')}</Link>
          <Link to="/account">{l('account')}</Link>
        </nav>
        <div className="nav-right">
          <LangSwitch />
          <button type="button" className="menu-trigger" aria-label={l('menu')} aria-expanded={expanded} aria-controls="all-links" onClick={() => toggle(!expanded)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d={expanded ? 'M4 4l12 12M4 16L16 4' : 'M2 5h16M2 10h16M2 15h16'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
          {expanded && <nav id="all-links" className="card menu-pop">
            <Link to="/account">{l('account')} ↗</Link>
            <Link to="/scan">{t('nav.cta')}</Link>
            <Link to="/create">{t('nav.create')}</Link>
            {['templates','compare','pricing'].map(key => <Link key={key} to={'/'+key}>{l(key)}</Link>)}
            <Link to="/privacy">{t('nav.privacy')}</Link>
            <Link to="/terms">{l('terms')}</Link>
          </nav>}
          {path !== '/scan' && (
            <Link to="/scan" className="btn btn-ink btn-sm nav-cta">{t('nav.cta')}</Link>
          )}
        </div>
      </div>
    </header>
  );
}
