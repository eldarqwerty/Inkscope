import { useLabels } from '../lib/labels.js';
import CheckedOn from './CheckedOn.jsx';
import Logo from './Logo.jsx';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { LAW_BASE_CHECKED_ON } from '../../shared/kzLaw.js';

export default function Footer() {
  const l = useLabels();
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo size={26} />
            <span className="brand-word">inkscope</span>
          </div>
          <p className="footer-tag">{t('footer.tag')}</p>
        </div>
        <div className="footer-bottom">
          <p className="footer-meta mono">
            <CheckedOn /> · {LAW_BASE_CHECKED_ON} · © 2026 inkscope · {t('footer.made')}
          </p>
          <nav className="footer-links" aria-label="Footer">
            <Link to="/scan">{t('nav.cta')}</Link>
            {['templates','compare','pricing','account','terms'].map(key => <Link key={key} to={'/'+key}>{l(key)}</Link>)}
            <Link to="/privacy">{t('nav.privacy')}</Link>
            <a href="https://adilet.zan.kz" target="_blank" rel="noreferrer">adilet.zan.kz</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
