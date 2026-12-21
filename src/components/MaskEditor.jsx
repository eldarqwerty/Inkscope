import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLabels } from '../lib/labels.js';
import { cleanImage } from '../lib/prepare.js';

const clamp = v => Math.min(1, Math.max(0, v));

// Full-screen editor: drag over personal data on a photo to cover it with black boxes.
export default function MaskEditor({ file, onDone, onCancel }) {
  const l = useLabels();
  const [url, setUrl] = useState('');
  const [boxes, setBoxes] = useState([]);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const areaRef = useRef(null);
  const startRef = useRef(null);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onCancel]);

  const point = e => {
    const r = areaRef.current.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };
  const rect = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

  const down = e => {
    e.preventDefault();
    areaRef.current.setPointerCapture(e.pointerId);
    startRef.current = point(e);
    setDraft(rect(startRef.current, startRef.current));
  };
  const move = e => { if (startRef.current) setDraft(rect(startRef.current, point(e))); };
  const up = e => {
    if (!startRef.current) return;
    const box = rect(startRef.current, point(e));
    startRef.current = null;
    setDraft(null);
    if (box.w > 0.01 && box.h > 0.005) setBoxes(list => [...list, box]);
  };

  const done = async () => {
    setSaving(true);
    try { onDone(await cleanImage(file, boxes), boxes.length); } finally { setSaving(false); }
  };

  const shown = draft ? [...boxes, draft] : boxes;
  return createPortal(
    <div className="mask-editor" role="dialog" aria-modal="true" aria-label={l('', 'Скрыть личные данные', 'Hide personal data', 'Жеке деректерді жасыру')}>
      <div className="mask-bar">
        <p>{l('', 'Проведи по ФИО, ИИН, адресу, номеру удостоверения и подписи — закрасим чёрным. Суммы и условия не трогай.', 'Drag over names, IINs, addresses, ID numbers and signatures to black them out. Leave sums and terms visible.', 'Аты-жөн, ЖСН, мекенжай, куәлік нөмірі мен қолтаңбаның үстінен жүргізіңіз — қара түске боялады. Сомалар мен шарттарды қалдырыңыз.')}</p>
        <div className="mask-actions">
          <button type="button" className="textbtn" disabled={!boxes.length} onClick={() => setBoxes(b => b.slice(0, -1))}>{l('', 'Отменить', 'Undo', 'Болдырмау')}</button>
          <button type="button" className="textbtn" onClick={onCancel}>{l('close')}</button>
          <button type="button" className="btn btn-ink btn-sm" disabled={saving} onClick={done}>
            {l('', 'Готово', 'Done', 'Дайын')}{boxes.length > 0 && ` · ${boxes.length}`}
          </button>
        </div>
      </div>
      <div className="mask-stage">
        {url && (
          <div className="mask-area" ref={areaRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <img src={url} alt="" draggable="false" />
            {shown.map((b, i) => (
              <span key={i} className={`mask-box ${b === draft ? 'is-draft' : ''}`}
                style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
