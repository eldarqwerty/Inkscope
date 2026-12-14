import { useI18n } from '../i18n.jsx';
import { useEffect, useRef, useState } from 'react';
import { leaseBlocks, leaseTerms, requiredTerms } from '../../shared/lease.js';
import { reducedMotion } from '../lib/motion.js';

function Paper({ blocks, active }) {
  const paper = useRef(null);
  const target = blocks.find(b => b.id.split(' ').includes(active))?.id;
  useEffect(() => {
    const el = paper.current;
    const line = el.querySelector('.current');
    if (!line && active) return;
    const top = line ? line.offsetTop - Math.max(16, (el.clientHeight - line.offsetHeight) / 2) : 0;
    el.scrollTo({ top, behavior: reducedMotion() ? 'instant' : 'smooth' });
  }, [active, target]);
  return <div ref={paper} className="lease-paper" tabIndex={0}>
    {blocks.map(({ id, text }) => (
      <p key={id} className={id === target ? 'current' : ''} data-section={id}>{text}</p>
    ))}
  </div>;
}

export default function LeasePreview({ values, active, labels }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const terms = leaseTerms(values);
  const count = requiredTerms.filter(k => terms[k] && (k !== 'end' || !terms.start || terms.end > terms.start)).length;
  const { lang } = useI18n();
  const blocks = leaseBlocks(values, lang);
  const indicator = <span className="mono">{count} / {requiredTerms.length}</span>;
  return <>
    <aside className="lease-preview card">
      <header><strong>{labels.preview}</strong><span>{labels.completed} {indicator}</span></header>
      <div className="lease-track"><i style={{ transform: `scaleX(${count / requiredTerms.length})` }} /></div>
      <Paper blocks={blocks} active={active} />
    </aside>
    <button type="button" className="lease-open btn btn-ink" aria-haspopup="dialog"
      onClick={() => { dialog.current.showModal(); setOpen(true); }}>
      {labels.preview} {indicator}
    </button>
    <dialog ref={dialog} onClose={() => setOpen(false)} className="lease-modal" aria-label={labels.preview}>
      <header><strong>{labels.preview}</strong>
        <button type="button" className="textbtn" onClick={() => dialog.current.close()}>{labels.close} ×</button>
      </header>
      {open && <Paper blocks={blocks} active={active} />}
    </dialog>
  </>;
}
