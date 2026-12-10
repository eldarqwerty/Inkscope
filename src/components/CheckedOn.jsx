import { useI18n } from '../i18n.jsx';

// "Base checked on adilet.zan.kz" with the site name as a real link to the official site.
export default function CheckedOn() {
  const { t } = useI18n();
  const [before, after = ''] = t('law.checked').split('adilet.zan.kz');
  return (
    <>
      {before}
      <a className="src-link" href="https://adilet.zan.kz" target="_blank" rel="noreferrer">adilet.zan.kz</a>
      {after}
    </>
  );
}
