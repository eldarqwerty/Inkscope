import { useLabels } from '../lib/labels.js';
import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';
import { Link, toHref, useRouter } from '../lib/router.jsx';
import { useI18n, LANG_LABEL } from '../i18n.jsx';
import { configured, fullName, storedUser } from '../lib/profile.js';
import { loginName } from '../../shared/login.js';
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
  const [section, setSection] = useState('');
  useEffect(() => {
    const sections = path === '/' ? ['how', 'law'].map(id => document.getElementById(id)).filter(Boolean) : [];
    const on = () => {
      setScrolled(window.scrollY > 8);
      const line = Math.min(innerHeight * .35, 200);
      const current = sections.find(el => {
        const rect = el.getBoundingClientRect();
        return rect.top <= line && rect.bottom > line;
      });
      setSection(current?.id || '');
    };
    on();
    window.addEventListener('scroll', on, { passive:true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [path]);

  const user = storedUser();
  const who = user && (fullName(loginName(user)) || loginName(user));
  const door = configured && !user ? '/login' : '/account';
  const current = to => path === to ? 'page' : undefined;
  const goHome = e => {
    if (path !== '/' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    scrollToTarget(0);
  };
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
        <Link to="/" className="brand" aria-label="inkscope home" onClick={goHome}>
          <Logo size={30} />
          <span className="brand-word">inkscope</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          <a href={toHref("/#how")} aria-current={section === 'how' ? 'location' : undefined} onClick={goSection('how')}>{t('nav.how')}</a>
          <a href={toHref("/#law")} aria-current={section === 'law' ? 'location' : undefined} onClick={goSection('law')}>{t('nav.law')}</a>
          <Link aria-current={path === '/templates' ? 'location' : current('/create')} to="/create">{t('nav.create')}</Link>
        </nav>
        <div className="nav-right">
          <LangSwitch />
          <Link className={`nav-user${user ? ' is-in' : ''}`} to={door} aria-current={current(door)} aria-label={user ? `${l('account')}: ${who}` : door === '/login' ? l('signin') : l('account')}>
            {user ? <b aria-hidden="true">{who[0].toUpperCase()}</b>
              : <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 10.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2ZM3.2 17.2c.7-3 3.4-4.7 6.8-4.7s6.1 1.7 6.8 4.7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>}
          </Link>
          <button type="button" className="menu-trigger" aria-label={l('menu')} aria-expanded={expanded} aria-controls="all-links" onClick={() => toggle(!expanded)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d={expanded ? 'M4 4l12 12M4 16L16 4' : 'M2 5h16M2 10h16M2 15h16'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
          {expanded && <nav id="all-links" className="card menu-pop">
            <Link aria-current={current('/scan')} to="/scan">{t('nav.cta')}</Link>
            <a className="menu-narrow" href={toHref("/#how")} onClick={goSection('how')}>{t('nav.how')}</a>
            <a className="menu-narrow" href={toHref("/#law")} onClick={goSection('law')}>{t('nav.law')}</a>
            <Link className="menu-narrow" aria-current={current('/create')} to="/create">{t('nav.create')}</Link>
            {['templates','compare','pricing','account'].map(key => <Link key={key} aria-current={current('/'+key)} to={'/'+key}>{l(key)}</Link>)}
            <Link aria-current={current('/privacy')} to="/privacy">{t('nav.privacy')}</Link>
            <Link aria-current={current('/terms')} to="/terms">{l('terms')}</Link>
          </nav>}
          <Link aria-current={current('/scan')} to="/scan" className="btn btn-ink btn-sm nav-cta">{t('nav.cta')}</Link>
        </div>
      </div>
    </header>
  );
}
