import { LAW_REFS, lawLabel, lawUrl } from '../../shared/kzLaw.js';
import { useI18n } from '../i18n.jsx';

export default function LawChip({ id, law, status, showRule = false }) {
  const { lang, t } = useI18n();
  const ref = LAW_REFS[id];
  // Articles outside the hand-checked base come with their official title and wording.
  if (!ref && !law) return null;
  return (
    <div className={`lawchip ${status ? `is-${status}` : ''}`}>
      <a className="lawchip-link" href={lawUrl(id, lang)} target="_blank" rel="noreferrer">
        <span className="lawchip-label">{lawLabel(id, lang)}</span>
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </a>
      {status && status !== 'none' && <span className="lawchip-status">{t(`res.status.${status}`)}</span>}
      {showRule && (
        <p className="lawchip-rule">
          {ref
            ? <><strong>{ref.title[lang] || ref.title.en}.</strong> {ref.rule[lang] || ref.rule.en}</>
            : <><strong>{law.title}.</strong> «{law.text}»</>}
        </p>
      )}
    </div>
  );
}
