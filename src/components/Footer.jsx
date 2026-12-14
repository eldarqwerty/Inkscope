import { useLabels } from '../lib/labels.js';
import CheckedOn from './CheckedOn.jsx';
import Logo from './Logo.jsx';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { LAW_BASE_CHECKED_ON } from '../../shared/kzLaw.js';

export default function Footer() {
  const l = useLabels();
  const { t } = useI18n();
  const groups = [
    [l('tools'), [['scan', t('nav.cta')], ['create', t('nav.create')], ['compare', l('compare')]]],
    ['Inkscope', [['templates', l('templates')], ['pricing', l('pricing')], ['account', l('account')]]],
    [l('', 'Правовая информация', 'Legal', 'Құқықтық ақпарат'), [['privacy', t('nav.privacy')], ['terms', l('terms')]]],
  ];
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-top">
          <div>
            <Link to="/" className="brand">
              <Logo size={32} />
              <span className="brand-word">inkscope</span>
            </Link>
            <p className="footer-tag">{t('footer.tag')}</p>
          </div>
          {groups.map(([heading, links],i) => (
            <nav className="footer-links" key={heading} aria-label={heading}>
              <h3>{heading}</h3>
              {links.map(([route,label]) => <Link key={route} to={'/'+route}>{label}</Link>)}
              {i === 2 && <a href="https://adilet.zan.kz" target="_blank" rel="noreferrer">adilet.zan.kz ↗</a>}
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {Math.max(2027, new Date().getFullYear())} inkscope</span>
          <span><CheckedOn /> · <time dateTime={LAW_BASE_CHECKED_ON}>{LAW_BASE_CHECKED_ON}</time></span>
          <span>{t('footer.made')}</span>
        </div>
      </div>
    </footer>
  );
}
