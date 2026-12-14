import { useState } from 'react';
import { useLabels } from '../lib/labels.js';
import { savedDrafts, storeDrafts } from '../lib/profile.js';

function download(blob, extension) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'inkscope.' + extension;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

async function word(text) {
  const { Document, Paragraph, TextRun, Packer } = await import('docx');
  const children = text.split('\n').map((line,i) => new Paragraph({
    spacing: { after:80 },
    children:[new TextRun({ text:line, font:'Times New Roman', size:i ? 24 : 28, bold:!i })],
  }));
  download(await Packer.toBlob(new Document({ sections:[{ children }] })), 'docx');
}

export function DocumentEditor({ initial, onBack, id, copy }) {
  const l = useLabels();
  const [draft, edit] = useState(initial);
  const [last, remember] = useState(initial);
  const [notice, report] = useState('');
  const [key] = useState(() => id || crypto.randomUUID?.() || String(Date.now()));
  function save() {
    try {
      storeDrafts([{ id:key, text:draft, createdAt:new Date().toISOString() }, ...savedDrafts().filter(x => x.id !== key)]);
      remember(draft);
      report('saved');
    } catch { report('error'); }
  }
  return <section className="lease-editor">
    <div className="lease-row">
      <button className="textbtn" onClick={() => {
        if (draft === last || confirm(l('', 'Закрыть без сохранения правок?', 'Discard unsaved changes?', 'Өзгерістерді сақтамай жабу керек пе?'))) onBack();
      }}>← {copy?.edit || l('close')}</button>
      <button className="btn btn-ghost" disabled={!draft.trim()} onClick={() => download(new Blob(['\uFEFF',draft],{type:'text/plain;charset=utf-8'}),'txt')}>TXT ↓</button>
      <button className="btn btn-marker" disabled={!draft.trim()} onClick={() => word(draft).catch(() => report('error'))}>Word ↓</button>
      <button className="btn btn-ink" disabled={!draft.trim()} onClick={() => window.print()}>{copy?.print || 'PDF'}</button>
    </div>
    <p className="small">{copy?.notice || l('draft')}</p>
    <textarea lang="ru" aria-label={copy?.draft || l('files')} value={draft} onChange={e => {edit(e.target.value); report('');}} />
    <div className="actions">
      <button className="btn btn-ink" disabled={!draft.trim()} onClick={save}>{l('save')}</button>
      {notice && <span role="status">{l(notice)}</span>}
      <span className="small muted">{l('storeNote')}</span>
    </div>
    <div className="lease-print" lang="ru">{draft}</div>
  </section>;
}
