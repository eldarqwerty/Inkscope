import { useLabels } from '../lib/labels.js';
import { redact } from '../../shared/privacy.js';
import { RuleChecks } from './Tools.jsx';
import { TEXT_LIMIT } from '../../shared/evidence.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { useRouter } from '../lib/router.jsx';
import { analyzeContract, warmUp, STATIC, MAX_UPLOAD_BYTES } from '../lib/api.js';
import { loadHistory, saveToHistory, removeFromHistory, clearHistory } from '../lib/history.js';
import { whole } from '../lib/text.js';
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
  const texts = items.filter(item => item.kind === 'text');
  const [preparing, setPreparing] = useState(false);
  const [editing, setEditing] = useState(null);
  const [warned, setWarned] = useState(false);
  const [text, setText] = useState('');
  const [jurisdiction, setJurisdiction] = useState('KZ');
  const [error, setError] = useState('');
  const [errorDetail, setErrorDetail] = useState('');
  const [remember, setRemember] = useState(false);
  const [settings, setSettings] = useState(false);
  const tooLong = tab === 'text' && text.trim().length > TEXT_LIMIT;
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const abortRef = useRef(null);

  const [local, setLocal] = useState(false);

  const empty = tab === 'file' ? !items.length : !text.trim();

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
    const cancel = () => { ctrl.abort(); setBusy(false); onResult({}); };
    onResult({ loading: { files: useFiles, jurisdiction, cancel } });
    const withText = data => ({ ...data, sourceText: useText || data.sourceText || '' });
    let first = null;
    const onEarly = data => {
      first = withText(data);
      onResult({ analysis: first, attachments: useFiles, cancel });
    };
    try {
      const ask = () => analyzeContract({ files: useFiles, text: useText, lang, jurisdiction, signal: ctrl.signal, onEarly }).catch(e => {
        if (e.name === 'AbortError' || !first) throw e;
        // The first findings are already on the screen, so they stay as the report.
        return { ...first, pending: undefined };
      });
      // Google's "high demand" errors and slow answers are usually gone a few seconds later:
      // retry once quietly while the progress screen keeps running.
      const data = await ask().catch(async e => {
        if (!['ai_busy', 'timeout', 'server_error'].includes(e.code)) throw e;
        await new Promise(r => setTimeout(r, 2500));
        return ask();
      });
      const analysis = withText(data);
      const label = useFiles.length ? useFiles[0].name + (useFiles.length > 1 ? ` +${useFiles.length - 1}` : '') : (analysis.summary.title || 'Text');
      if (remember) setHistory(saveToHistory(analysis, label));
      // Someone who is already reading the first findings switches to the full report themselves.
      const reading = first && window.scrollY > 240;
      onResult(reading ? { analysis: first, attachments: useFiles, cancel, full: analysis } : { analysis, attachments: useFiles, refined: Boolean(first) });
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
        <div className="scan-tabs" role="tablist" aria-label={t('scan.h1')}>
          {['file', 'text'].map(id => (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="scan-panel" aria-selected={tab === id} onClick={() => setTab(id)}>{t(`scan.tab.${id}`)}</button>
          ))}
        </div>

        <div className="scan-panel" id="scan-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'file' ? (<>
            {files.length > 0 && (
              <ul className="files">
                {items.map((item, i) => (
                  <li key={`${item.source}-${i}`}>
                    <span className="files-name">{item.label}</span>
                    <span className={`files-state ${item.kind === 'text' || item.masked ? 'is-safe' : ''}`}>{
                      item.kind === 'text' ? l('', 'Проверь скрытие данных в тексте', 'Review the masked text', 'Жасырылған мәтінді тексеріңіз')
                      : item.masked ? l('', 'Данные закрашены', 'Data covered', 'Деректер боялды')
                      : l('', 'Данные не закрашены', 'Data not covered', 'Деректер боялмаған')}<span className="files-size">, {fmtSize(item.file.size).replace(' ', '\u00a0')}</span></span>
                    {item.kind === 'image' && <button type="button" disabled={preparing} className="linkbtn" onClick={() => setEditing(i)}>{item.masked ? l('', 'Закрасить ещё', 'Cover more', 'Тағы бояу') : l('', 'Скрыть данные', 'Hide data', 'Деректерді жасыру')}</button>}
                    <button type="button" className="iconbtn" disabled={preparing} aria-label={`${t('scan.remove')}: ${item.label}`} onClick={() => { setItems(items.filter((_, j) => j !== i)); setWarned(false); }}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {items.length < MAX_FILES && (
              <div
                className={`drop ${drag ? 'is-drag' : ''} ${files.length ? 'is-more' : ''}`}
                onDragOver={e => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
                onClick={() => fileRef.current?.click()}
              >
                {!files.length && <>
                  <strong>{t('scan.drop.h')}</strong>
                  <p className="drop-mouse">{t('scan.drop.p')}</p>
                  <p className="drop-touch">{t('scan.drop.touch')}</p>
                </>}
                <div className="drop-actions">
                  <button type="button" className={`btn ${files.length ? 'btn-ghost' : 'btn-ink'}`} disabled={preparing}>{files.length ? t('scan.drop.more') : t('scan.drop.btn')}</button>
                  {/* Phones only: a plain one-photo field asks for the rear camera directly. */}
                  <button type="button" className="btn btn-ghost take-photo" disabled={preparing} onClick={e => { e.stopPropagation(); cameraRef.current?.click(); }}>{l('', 'Сфотографировать', 'Take a photo', 'Суретке түсіру')}</button>
                </div>
              </div>
            )}
            {/* Outside the drop zone: their own clicks must not open the dialog again. */}
            <input ref={fileRef} disabled={preparing} type="file" hidden multiple accept="image/*,.pdf,.txt,.heic,.heif,application/pdf,text/plain"
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
            <input ref={cameraRef} disabled={preparing} type="file" hidden accept="image/*" capture="environment"
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
            <p className="scan-quality">{t('scan.quality')}</p>
            {preparing && <p role="status">{l('', 'Готовим файлы…', 'Preparing files…', 'Файлдар дайындалуда…')}</p>}
            {texts.length > 0 && <details className="masked"><summary>{l('preview')}</summary><pre>{texts.map(i => i.text).join('\n\n')}</pre></details>}
          </>) : (<>
            <textarea aria-label={t('scan.tab.text')} aria-invalid={tooLong} value={text} onChange={e => { setText(e.target.value); setError(''); }} placeholder={t('scan.paste.ph')} rows={8} />
            {text.trim() && <p className="paste-count">{text.trim().length.toLocaleString('ru-RU')} / {TEXT_LIMIT.toLocaleString('ru-RU')} {t('scan.chars')}</p>}
            {text.trim() && !tooLong && <details className="masked"><summary>{l('preview')}</summary><p>{l('mask')}</p><pre>{redact(text.trim())}</pre></details>}
          </>)}
        </div>

        <p className="scan-privacy">
          {local ? l('', 'Договор проверит модель на этом компьютере. В интернет он не уйдёт.', 'A model on this computer checks the contract. It does not go online.', 'Шартты осы компьютердегі модель тексереді. Ол интернетке жіберілмейді.')
            : tab === 'file' ? t('scan.privacy') : t('scan.privacy.text')}
        </p>

        {tooLong && <p className="error" role="alert">{t('err.text_too_long')}</p>}
        {warned && !error && <p className="error" role="alert">{l('', 'На некоторых фото личные данные не закрашены. Нажми «Скрыть данные» или «Проверить» ещё раз, чтобы отправить как есть.', 'Some photos still show personal data. Tap “Hide data”, or press Check again to send them as they are.', 'Кейбір фотода жеке деректер боялмаған. «Деректерді жасыру» батырмасын басыңыз немесе бар күйінде жіберу үшін «Тексеру» батырмасын қайта басыңыз.')}</p>}
        {error && (
          <p className="error" role="alert">
            {error}
            {errorDetail && <small className="error-detail mono">{errorDetail}</small>}
          </p>
        )}

        <div className="scan-go">
          <button type="button" className="btn btn-ink btn-lg" onClick={submit} disabled={busy || tooLong || preparing || empty} aria-describedby={empty ? 'scan-hint' : undefined}>{t('scan.go')}</button>
          <p>
            {jurisdiction === 'KZ' ? t('scan.law.kz') : t('scan.law.other')}{remember && ` ${t('scan.willSave')}`}{' '}
            <button type="button" className="linkbtn" aria-expanded={settings} aria-controls="scan-settings" onClick={() => setSettings(!settings)}>{t('scan.settings')}</button>
          </p>
        </div>
        {empty && <p className="scan-hint" id="scan-hint">{t('scan.hint')}</p>}

        <div className="scan-settings" id="scan-settings" hidden={!settings}>
          <fieldset>
            <legend>{t('scan.opt.law')}</legend>
            {[['KZ', 'kz'], ['OTHER', 'other']].map(([value, key]) => (
              <label key={value}><input type="radio" name="law" checked={jurisdiction === value} onChange={() => setJurisdiction(value)} />{t(`scan.opt.${key}`)}</label>
            ))}
          </fieldset>
          <label><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />{t('scan.remember')}</label>
        </div>

        {tab === 'text' && jurisdiction === 'KZ' && !tooLong && text.trim() && <RuleChecks text={text} showEmpty />}
      </div>

      <aside className="scan-side">
        <h2>{t('scan.samples')}</h2>
        <ul>
          {SAMPLE_ORDER.map(id => (
            <li key={id}>
              <button type="button" className="linkbtn" onClick={() => onSample(id)}>{t(`sample.${id}`)}</button>
              <p>{whole(t(`sample.${id}.d`))}</p>
            </li>
          ))}
        </ul>
        {history.length > 0 && <>
          <div className="side-row">
            <h2>{t('scan.history')}</h2>
            <button type="button" className="linkbtn" onClick={() => setHistory(clearHistory())}>{t('scan.history.clear')}</button>
          </div>
          <ul className="hist">
            {history.map(h => (
              <li key={h.id}>
                <button type="button" className="linkbtn" onClick={() => onResult({ analysis: h.analysis })}>{whole(h.analysis.summary?.title || h.label)}</button>
                <p>{new Date(h.createdAt).toLocaleDateString('ru-RU')}</p>
                <button type="button" className="iconbtn" disabled={preparing} aria-label={`${t('scan.remove')}: ${h.analysis.summary?.title || h.label}`} onClick={() => setHistory(removeFromHistory(h.id))}>×</button>
              </li>
            ))}
          </ul>
        </>}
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

  const shown = Boolean(state.analysis);
  useEffect(() => { scrollTop(); }, [state.loading, shown, sampleId]);

  const sample = sampleId && SAMPLES[sampleId] ? sampleAnalysis(sampleId, lang) : null;
  const analysis = sample || state.analysis;

  const reset = () => {
    state.cancel?.();
    setState({});
    if (sampleId) navigate('/scan');
  };

  // The form stays mounted, hidden, while the request behind the first findings is running.
  const form = !analysis || Boolean(analysis.pending);
  const showFull = state.full && (() => { setState({ analysis: state.full, attachments: state.attachments, refined: true }); scrollTop(); });

  return (
    <main className="page scan-page">
      <div className="wrap">
        {analysis && <Results key={analysis.pending ? 'first' : 'full'} attachments={sample ? undefined : state.attachments} analysis={analysis} onBack={reset} still={state.refined} onFull={showFull} />}
        {state.loading && <Analyzing files={state.loading.files} jurisdiction={state.loading.jurisdiction} onCancel={state.loading.cancel} />}
        {form && <div hidden={Boolean(state.loading || analysis)}>
        <header className="page-head">
          <h1 className="h1">{t('scan.h1')}</h1>
          <p className="scan-focus">{whole(t('scan.focus'))}</p>
          {STATIC && <p className="note-sample">{t('scan.staticBanner')}</p>}
        </header>
        <Input
          onResult={setState}
          onSample={id => navigate(`/scan?sample=${id}`)}
          history={history}
          setHistory={setHistory}
        />
        </div>}
      </div>
    </main>
  );
}
