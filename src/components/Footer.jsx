import CheckedOn from './CheckedOn.jsx';
import Logo from './Logo.jsx';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { LAW_BASE_CHECKED_ON } from '../../shared/kzLaw.js';

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-brand">
          <Logo size={26} />
          <span className="brand-word">inkscope</span>
        </div>
        <p className="footer-tag">{t('footer.tag')}</p>
        <div className="footer-links">
          <Link to="/scan">{t('nav.cta')}</Link>
          <Link to="/privacy">{t('nav.privacy')}</Link>
          <a href="https://adilet.zan.kz" target="_blank" rel="noreferrer">adilet.zan.kz</a>
        </div>
        <p className="footer-meta mono">
          <CheckedOn /> · {LAW_BASE_CHECKED_ON} · © 2026 inkscope · {t('footer.made')}
        </p>
      </div>
    </footer>
  );
}
