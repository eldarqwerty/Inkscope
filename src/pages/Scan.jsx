import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useI18n, LANG_NAME } from '../i18n.jsx';
import { useRouter } from '../lib/router.jsx';
import { analyzeContract, warmUp, forgetQa, STATIC, MAX_UPLOAD_BYTES } from '../lib/api.js';
import { loadHistory, saveToHistory, removeFromHistory, clearHistory } from '../lib/history.js';
import { gsap, reducedMotion, scrollTop } from '../lib/motion.js';
import { SAMPLES, SAMPLE_ORDER, sampleAnalysis } from '../samples.js';
import Results from './Results.jsx';

const MAX_FILES = 8;
const MAX_BYTES = 20 * 1024 * 1024;
const OK_EXT = /\.(pdf|txt|jpe?g|png|webp|heic|heif)$/i;

function fmtSize(b) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

function Loading() {
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const ref = useRef(null);
  useEffect(() => {
    const a = setTimeout(() => setStep(2), 2600);
    const b = setTimeout(() => setStep(3), 9000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.ld-scan', { top: '-4%' }, { top: '100%', duration: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true });
      gsap.fromTo('.ld-line', { '--hl': '0%' }, { '--hl': '100%', duration: 0.7, stagger: { each: 0.5, repeat: -1, repeatDelay: 2 }, ease: 'power2.inOut' });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section className="loading" ref={ref} aria-live="polite">
      <div className="ld-paper" aria-hidden="true">
        <div className="ld-scan" />
        {[92, 78, 88, 64, 95, 72, 84, 58, 90, 70].map((w, i) => (
          <span key={i} className={`ld-line ${i % 3 === 1 ? 'is-mark' : ''}`} style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="ld-copy">
        <h2 className="h2">{t('load.h')}</h2>
        <ol className="ld-steps">
          {[1, 2, 3].map(i => (
            <li key={i} className={step === i ? 'is-on' : step > i ? 'is-done' : ''}>
              <span className="ld-dot" />{t(`load.${i}`)}
            </li>
          ))}
        </ol>
        <p className="muted small">{t('load.slow')}</p>
      </div>
    </section>
  );
}

function Input({ onResult, onSample, history, setHistory }) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState('file');
  const [files, setFiles] = useState([]);
  const [text, setText] = useState('');
  const [explainLang, setExplainLang] = useState(lang);
  const [jurisdiction, setJurisdiction] = useState('KZ');
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => { setExplainLang(lang); }, [lang]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const addFiles = list => {
    setError('');
    const incoming = Array.from(list || []);
    const next = [...files];
    for (const f of incoming) {
      if (!OK_EXT.test(f.name) && !/^(image\/|application\/pdf|text\/plain)/.test(f.type)) { setError(t('err.unsupported_file')); continue; }
      if (f.size > (/^image\//.test(f.type) ? MAX_BYTES : MAX_UPLOAD_BYTES)) { setError(t('err.file_too_large')); continue; }
      if (next.length >= MAX_FILES) { setError(t('err.too_many_files')); break; }
      if (!next.some(x => x.name === f.name && x.size === f.size)) next.push(f);
    }
    setFiles(next);
  };

  const submit = async () => {
    setError('');
    const useFiles = tab === 'file' ? files : [];
    const useText = tab === 'text' ? text.trim() : '';
    if (!useFiles.length && useText.length < 40) { setError(t('err.no_input')); return; }
    setBusy(true);
    onResult({ loading: true });
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const data = await analyzeContract({ files: useFiles, text: useText, lang: explainLang, jurisdiction, signal: ctrl.signal });
      const analysis = { ...data, sourceText: useText || '' };
      const label = useFiles.length ? useFiles[0].name + (useFiles.length > 1 ? ` +${useFiles.length - 1}` : '') : (analysis.summary.title || 'Text');
      setHistory(saveToHistory(analysis, label));
      onResult({ analysis });
    } catch (e) {
      if (e.name === 'AbortError') return;
      const key = `err.${e.code}`;
      const msg = t(key) === key ? t('err.generic') : t(key);
      setError(msg);
      onResult({});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="scan-grid">
      <div className="scan-main">
        <div className="card scan-card">
          <div className="seg" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'file'} className={tab === 'file' ? 'is-on' : ''} onClick={() => setTab('file')}>{t('scan.tab.file')}</button>
            <button type="button" role="tab" aria-selected={tab === 'text'} className={tab === 'text' ? 'is-on' : ''} onClick={() => setTab('text')}>{t('scan.tab.text')}</button>
          </div>

          {tab === 'file' ? (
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
              <span className="muted small">{t('scan.drop.p')}</span>
              <span className="btn btn-ink btn-sm">{t('scan.drop.btn')}</span>
              <input ref={fileRef} type="file" hidden multiple accept="image/*,.pdf,.txt,.heic,.heif,application/pdf,text/plain"
                onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
            </div>
          ) : (
            <div className="paste">
              <textarea value={text} onChange={e => setText(e.target.value)} placeholder={t('scan.paste.ph')} rows={12} />
              <span className="paste-count mono">{text.length.toLocaleString()} {t('scan.chars')}</span>
            </div>
          )}

          {tab === 'file' && files.length > 0 && (
            <ul className="files">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`}>
                  <span className="files-n mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="files-name">{f.name}</span>
                  <span className="muted small mono">{fmtSize(f.size)}</span>
                  <button type="button" className="iconbtn" aria-label={t('scan.remove')} onClick={() => setFiles(files.filter((_, j) => j !== i))}>×</button>
                </li>
              ))}
            </ul>
          )}

          <div className="scan-opts">
            <div className="opt">
              <span className="opt-label">{t('scan.opt.lang')}</span>
              <div className="seg seg-sm">
                {['kk', 'ru', 'en'].map(l => (
                  <button key={l} type="button" className={explainLang === l ? 'is-on' : ''} onClick={() => setExplainLang(l)}>{LANG_NAME[l]}</button>
                ))}
              </div>
            </div>
            <div className="opt">
              <span className="opt-label">{t('scan.opt.law')}</span>
              <div className="seg seg-sm">
                <button type="button" className={jurisdiction === 'KZ' ? 'is-on' : ''} onClick={() => setJurisdiction('KZ')}>{t('scan.opt.kz')}</button>
                <button type="button" className={jurisdiction === 'OTHER' ? 'is-on' : ''} onClick={() => setJurisdiction('OTHER')}>{t('scan.opt.other')}</button>
              </div>
            </div>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <div className="scan-go">
            <button type="button" className="btn btn-ink btn-lg" onClick={submit} disabled={busy}>{t('scan.go')}</button>
            <span className="muted small">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              {t('scan.privacy')}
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
                  <button type="button" className="iconbtn" aria-label={t('scan.remove')} onClick={() => setHistory(removeFromHistory(h.id))}>×</button>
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

  useEffect(() => { warmUp(); }, []);
  useEffect(() => { scrollTop(); }, [state.loading, state.analysis, sampleId]);
  useEffect(() => () => forgetQa(state.analysis?.qaToken), [state.analysis]);

  const sample = sampleId && SAMPLES[sampleId] ? sampleAnalysis(sampleId, lang) : null;
  const analysis = sample || state.analysis;

  const reset = () => {
    setState({});
    if (sampleId) navigate('/scan');
  };

  if (analysis) {
    return (
      <main className="page scan-page">
        <div className="wrap"><Results analysis={analysis} onBack={reset} /></div>
      </main>
    );
  }

  return (
    <main className="page scan-page">
      <div className="wrap">
        {state.loading && <Loading />}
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
