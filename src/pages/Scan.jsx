import { useLabels } from '../lib/labels.js';
import { redact } from '../../shared/privacy.js';
import { RuleChecks } from './Tools.jsx';
import { TEXT_LIMIT } from '../../shared/evidence.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { useRouter } from '../lib/router.jsx';
import { analyzeContract, warmUp, STATIC, MAX_UPLOAD_BYTES } from '../lib/api.js';
import { loadHistory, saveToHistory, removeFromHistory, clearHistory } from '../lib/history.js';
import { scrollTop } from '../lib/motion.js';
import { SAMPLES, SAMPLE_ORDER, sampleAnalysis } from '../samples.js';
import Results from './Results.jsx';
import Analyzing from '../components/Analyzing.jsx';
import MaskEditor from '../components/MaskEditor.jsx';
import { cleanImage, preparePdf, textFile } from '../lib/prepare.js';

const MAX_FILES = 8;
const MAX_BYTES = 20 * 1024 * 1024;
const OK_EXT = /\.(pdf|txt|jpe?g|png|webp|heic|heif)$/i;

function fmtSize(b) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

function Input({ onResult, onSample, history, setHistory }) {
  const { t, lang } = useI18n();
  const l = useLabels();
  const [tab, setTab] = useState('file');
  const [items, setItems] = useState([]);
  const files = items.map(item => item.file);
  const [preparing, setPreparing] = useState(false);
  const [editing, setEditing] = useState(null);
  const [warned, setWarned] = useState(false);
  const [text, setText] = useState('');
  const [jurisdiction, setJurisdiction] = useState('KZ');
  const [error, setError] = useState('');
  const [errorDetail, setErrorDetail] = useState('');
  const [remember, setRemember] = useState(false);
  const tooLong = tab === 'text' && text.trim().length > TEXT_LIMIT;
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const abortRef = useRef(null);

  const [local, setLocal] = useState(false);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => { warmUp().then(setLocal); }, []);

  const addFiles = async list => {
    if (preparing || editing !== null) return;
    setError(''); setWarned(false);
    const incoming = Array.from(list || []);
    const next = [...items];
    setPreparing(true);
    try {
      for (const f of incoming) {
        if (!OK_EXT.test(f.name) && !/^(image\/|application\/pdf|text\/plain)/.test(f.type)) { setError(t('err.unsupported_file')); continue; }
        if (f.size > (/^image\//.test(f.type) ? MAX_BYTES : MAX_UPLOAD_BYTES)) { setError(t('err.file_too_large')); continue; }
        if (next.length >= MAX_FILES) { setError(t('err.too_many_files')); break; }
        const source = `${f.name}:${f.size}`;
        if (next.some(x => x.source === source)) continue;
        if (f.type === 'text/plain' || /\.txt$/i.test(f.name)) {
          const text = redact(await f.text());
          next.push({ source, kind: 'text', text, file: textFile(text, f.name), label: f.name });
        } else if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
          const out = await preparePdf(f, MAX_FILES - next.length);
          if (out.text) {
            next.push({ source, kind: 'text', text: out.text, file: textFile(out.text, f.name), label: f.name });
          } else if (out.pages > out.images.length) {
            setError(t('err.too_many_files'));
          } else {
            out.images.forEach((file, i) => next.push({ source, kind: 'image', file, label: `${f.name} · ${i + 1}` }));
          }
        } else {
          next.push({ source, kind: 'image', file: await cleanImage(f), label: f.name });
        }
      }
    } catch {
      setError(l('', 'Не удалось обработать файл. Оригинал не будет отправлен. Попробуй другой формат.', 'Could not prepare this file. The original will not be sent. Try another format.', 'Файлды өңдеу мүмкін болмады. Түпнұсқа жіберілмейді. Басқа форматты қолданып көріңіз.'));
    } finally {
      setItems(next);
      setPreparing(false);
    }
  };

  const submit = async () => {
    setError(''); setErrorDetail('');
    // Text extracted in the browser can use the same quote verification as pasted text.
    const extracted = tab === 'file' && items.every(item => item.kind === 'text')
      ? items.map(item => item.text).join('\n\n').trim() : '';
    const useExtracted = extracted.length >= 40 && extracted.length <= TEXT_LIMIT;
    const useFiles = tab === 'file' && !useExtracted ? files : [];
    const useText = tab === 'text' ? redact(text.trim()) : useExtracted ? extracted : '';
    if (!useFiles.length && useText.length < 40) { setError(t('err.no_input')); return; }
    const unmasked = tab === 'file' ? items.filter(i => i.kind !== 'text' && !i.masked).length : 0;
    if (unmasked && !warned) { setWarned(true); return; }
    if (tooLong) return;
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    onResult({ loading: { files: useFiles, jurisdiction, cancel: () => { ctrl.abort(); setBusy(false); onResult({}); } } });
    try {
      // Google's "high demand" errors and slow answers are usually gone a few seconds later:
      // retry once quietly while the progress screen keeps running.
      let data;
      try {
        data = await analyzeContract({ files: useFiles, text: useText, lang, jurisdiction, signal: ctrl.signal });
      } catch (e) {
        if (e.name === 'AbortError' || !['ai_busy', 'timeout', 'server_error'].includes(e.code)) throw e;
        await new Promise(r => setTimeout(r, 2500));
        if (ctrl.signal.aborted) return;
        data = await analyzeContract({ files: useFiles, text: useText, lang, jurisdiction, signal: ctrl.signal });
      }
      const analysis = { ...data, sourceText: useText || data.sourceText || '' };
      const label = useFiles.length ? useFiles[0].name + (useFiles.length > 1 ? ` +${useFiles.length - 1}` : '') : (analysis.summary.title || 'Text');
      if (remember) setHistory(saveToHistory(analysis, label));
      onResult({ analysis, attachments: useFiles });
    } catch (e) {
      if (e.name === 'AbortError') return;
      const key = `err.${e.code}`;
      const msg = t(key) === key ? t('err.generic') : t(key);
      setError(msg);
      setErrorDetail([e.code, e.detail].filter(Boolean).join(' · '));
      onResult({});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="scan-grid">
      {editing !== null && items[editing] && <MaskEditor file={items[editing].file} onCancel={() => setEditing(null)}
        onDone={(file, count) => { setItems(list => list.map((it, i) => i === editing ? { ...it, file, masked: it.masked || count > 0 } : it)); setEditing(null); setWarned(false); }} />}
      <div className="scan-main">
        <div className="card scan-card">
          <div className="seg" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'file'} className={tab === 'file' ? 'is-on' : ''} onClick={() => setTab('file')}>{t('scan.tab.file')}</button>
            <button type="button" role="tab" aria-selected={tab === 'text'} className={tab === 'text' ? 'is-on' : ''} onClick={() => setTab('text')}>{t('scan.tab.text')}</button>
          </div>

          {tab === 'file' ? (<>
            <div
              className={`drop ${drag ? 'is-drag' : ''}`}
              onDragOver={e => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M12 18v-6m-3 3 3-3 3 3" />
              </svg>
              <strong>{t('scan.drop.h')}</strong>
              <span className="muted small drop-mouse">{t('scan.drop.p')}</span>
              <span className="muted small drop-touch">{t('scan.drop.touch')}</span>
              <span className="btn btn-ink btn-sm">{t('scan.drop.btn')}</span>
              <input ref={fileRef} disabled={preparing} type="file" hidden multiple accept="image/*,.pdf,.txt,.heic,.heif,application/pdf,text/plain"
                onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
            </div>
            {/* Phones only: a plain one-photo field asks for the rear camera directly. */}
            <button type="button" className="btn btn-ghost take-photo" disabled={preparing} onClick={() => cameraRef.current?.click()}>{l('', 'Сфотографировать страницу', 'Take a photo of a page', 'Бетті суретке түсіру')}</button>
            <input ref={cameraRef} disabled={preparing} type="file" hidden accept="image/*" capture="environment"
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
          </>) : (
            <div className="paste">
              <textarea aria-label={t('scan.tab.text')} aria-invalid={tooLong} value={text} onChange={e => setText(e.target.value)} placeholder={t('scan.paste.ph')} rows={12} />
              <span className="paste-count mono">{text.trim().length.toLocaleString()} / {TEXT_LIMIT.toLocaleString()} {t('scan.chars')}</span>
            </div>
          )}

          {tab === 'text' ? <>
            <p className="small muted">{l('mask')}</p>
            {text && !tooLong && <details className="masked"><summary>{l('preview')}</summary><pre>{redact(text.trim())}</pre></details>}
            <p className="small muted">{l('', 'По вставленному тексту можно задать вопросы после проверки.', 'Paste text to ask follow-up questions after the check.', 'Тексеруден кейін сұрақ қою үшін мәтінді енгізіңіз.')}</p>
            {jurisdiction === 'KZ' && !tooLong && text.trim() && <RuleChecks text={text} showEmpty />}
          </> : <p className="small muted">{l('fileWarn')}</p>}
          {preparing && <p className="small muted" role="status">{l('', 'Готовим файлы…', 'Preparing files…', 'Файлдар дайындалуда…')}</p>}
          {tab === 'file' && items.some(i => i.kind === 'text') && <details className="masked"><summary>{l('preview')}</summary><pre>{items.filter(i => i.kind === 'text').map(i => i.text).join('\n\n')}</pre></details>}
          {tab === 'file' && files.length > 0 && (
            <ul className="files">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`}>
                  <span className="files-n mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="files-name">{items[i].label}
                    <span className={`files-state small ${items[i].kind === 'text' || items[i].masked ? 'is-safe' : ''}`}>{
                      items[i].kind === 'text' ? l('', 'Проверь скрытие данных в тексте', 'Review the masked text', 'Жасырылған мәтінді тексеріңіз')
                      : items[i].masked ? l('', '✓ Данные закрашены', '✓ Data covered', '✓ Деректер боялды')
                      : l('', 'Данные не закрашены', 'Data not covered', 'Деректер боялмаған')}</span>
                  </span>
                  {items[i].kind === 'image' && <button type="button" disabled={preparing} className="textbtn" onClick={() => setEditing(i)}>{items[i].masked ? l('', 'Ещё', 'More', 'Тағы') : l('', 'Скрыть данные', 'Hide data', 'Деректерді жасыру')}</button>}
                  <span className="muted small mono">{fmtSize(f.size)}</span>
                  <button type="button" className="iconbtn" disabled={preparing} aria-label={t('scan.remove')} onClick={() => { setItems(items.filter((_, j) => j !== i)); setWarned(false); }}>×</button>
                </li>
              ))}
            </ul>
          )}

          <div className="scan-opts">
            <div className="opt">
              <span className="opt-label">{t('scan.opt.law')}</span>
              <div className="seg seg-sm">
                <button type="button" className={jurisdiction === 'KZ' ? 'is-on' : ''} onClick={() => setJurisdiction('KZ')}>{t('scan.opt.kz')}</button>
                <button type="button" className={jurisdiction === 'OTHER' ? 'is-on' : ''} onClick={() => setJurisdiction('OTHER')}>{t('scan.opt.other')}</button>
              </div>
            </div>
          </div>

          <label className="remember small">
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
            {t('scan.remember')}
          </label>
          {tooLong && <p className="error" role="alert">{t('err.text_too_long')}</p>}
          {warned && <p className="error" role="alert">{l('', 'На некоторых фото личные данные не закрашены. Нажми «Скрыть данные» или «Проверить» ещё раз, чтобы отправить как есть.', 'Some photos still show personal data. Tap “Hide data”, or press Check again to send them as they are.', 'Кейбір фотода жеке деректер боялмаған. «Деректерді жасыру» батырмасын басыңыз немесе бар күйінде жіберу үшін «Тексеру» батырмасын қайта басыңыз.')}</p>}
          {error && (
            <p className="error" role="alert">
              {error}
              {errorDetail && <small className="error-detail mono">{errorDetail}</small>}
            </p>
          )}

          <div className="scan-go">
            <button type="button" className="btn btn-ink btn-lg" onClick={submit} disabled={busy || tooLong || preparing}>{t('scan.go')}</button>
            <span className="muted small">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              {local ? l('', 'Договор проверит модель на этом компьютере. В интернет он не уйдёт.', 'A model on this computer checks the contract. It does not go online.', 'Шартты осы компьютердегі модель тексереді. Ол интернетке жіберілмейді.') : t('scan.privacy')}
            </span>
          </div>
        </div>
      </div>

      <aside className="scan-side">
        <div className="card side-card">
          <p className="side-h">{t('scan.samples')}</p>
          <div className="side-samples">
            {SAMPLE_ORDER.map(id => (
              <button key={id} type="button" className="side-sample" onClick={() => onSample(id)}>
                <span className={`side-ico ico-${id}`} aria-hidden="true" />
                <span>
                  <strong>{t(`sample.${id}`)}</strong>
                  <span className="muted small mono">{t(`sample.${id}.d`)}</span>
                </span>
                <span className="side-count mono">{SAMPLES[id].flags.length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="card side-card">
          <div className="side-row">
            <p className="side-h">{t('scan.history')}</p>
            {history.length > 0 && <button type="button" className="textbtn" onClick={() => setHistory(clearHistory())}>{t('scan.history.clear')}</button>}
          </div>
          {history.length === 0 ? (
            <p className="muted small">{t('scan.history.empty')}</p>
          ) : (
            <ul className="hist">
              {history.map(h => (
                <li key={h.id}>
                  <button type="button" className="hist-open" onClick={() => onResult({ analysis: h.analysis })}>
                    <strong>{h.analysis.summary?.title || h.label}</strong>
                    <span className="muted small mono">{new Date(h.createdAt).toLocaleDateString()} · {h.analysis.flags?.length || 0} ⚑</span>
                  </button>
                  <button type="button" className="iconbtn" disabled={preparing} aria-label={t('scan.remove')} onClick={() => setHistory(removeFromHistory(h.id))}>×</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

export default function Scan() {
  const { t, lang } = useI18n();
  const { search, navigate } = useRouter();
  const [state, setState] = useState({});
  const [history, setHistory] = useState(loadHistory);
  const sampleId = useMemo(() => new URLSearchParams(search).get('sample'), [search]);

  useEffect(() => { scrollTop(); }, [state.loading, state.analysis, sampleId]);

  const sample = sampleId && SAMPLES[sampleId] ? sampleAnalysis(sampleId, lang) : null;
  const analysis = sample || state.analysis;

  const reset = () => {
    setState({});
    if (sampleId) navigate('/scan');
  };

  if (analysis) {
    return (
      <main className="page scan-page">
        <div className="wrap"><Results attachments={sample ? undefined : state.attachments} analysis={analysis} onBack={reset} /></div>
      </main>
    );
  }

  return (
    <main className="page scan-page">
      <div className="wrap">
        {state.loading && <Analyzing files={state.loading.files} jurisdiction={state.loading.jurisdiction} onCancel={state.loading.cancel} />}
        <div hidden={Boolean(state.loading)}>
        <header className="page-head">
          <h1 className="h1">{t('scan.h1')}</h1>
          <p className="lead">{t('scan.sub')}</p>
          {STATIC && <p className="note-sample">{t('scan.staticBanner')}</p>}
        </header>
        <Input
          onResult={setState}
          onSample={id => navigate(`/scan?sample=${id}`)}
          history={history}
          setHistory={setHistory}
        />
        </div>
      </div>
    </main>
  );
}
