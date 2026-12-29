import Review from '../components/Review.jsx';
import { Costs, RuleChecks } from './Tools.jsx';
import { useLabels } from '../lib/labels.js';
import { matchQuotes } from '../../shared/evidence.js';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useI18n } from '../i18n.jsx';
import LawChip from '../components/LawChip.jsx';
import { askContract, STATIC } from '../lib/api.js';
import { downloadIcs } from '../lib/ics.js';
import { downloadRiskCard } from '../lib/riskCard.js';
import { gsap, reducedMotion, scrollToTarget } from '../lib/motion.js';
import { lawLabel } from '../../shared/kzLaw.js';

function useCopy() {
  const [copied, setCopied] = useState('');
  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
    }
    setCopied(key);
    setTimeout(() => setCopied(''), 1600);
  };
  return [copied, copy];
}

// Split source text into plain and highlighted segments by flag quotes.
function segmentText(text, flags) {
  const matches = matchQuotes(text, flags);
  const hits = matches.flatMap((hit, i) => hit ? [{ ...hit, i, risk: flags[i].risk }] : []);
  hits.sort((a, b) => a.start - b.start);
  const segs = [];
  let pos = 0;
  for (const h of hits) {
    if (h.start < pos) continue;
    if (h.start > pos) segs.push({ text: text.slice(pos, h.start) });
    segs.push({ text: text.slice(h.start, h.end), i: h.i, risk: h.risk });
    pos = h.end;
  }
  if (pos < text.length) segs.push({ text: text.slice(pos) });
  return { segs, matches, found: new Set(segs.map(h => h.i)) };
}

function Verdict({ a }) {
  const { lang, t } = useI18n();
  // 1 пункт, 2 пункта, 5 пунктов.
  const form = { one: '1', few: 'Few' };
  const count = (key, n) => t(key + (form[new Intl.PluralRules(lang).select(n)] || ''));
  const counts = { high: 0, medium: 0, low: 0 };
  a.flags.forEach(f => { counts[f.risk] += 1; });
  const viol = a.flags.filter(f => f.lawStatus === 'violates').length;
  const issues = a.flags.length;
  const gaps = a.missing?.length || 0;
  const level = counts.high ? 'high' : issues || gaps ? 'medium' : 'low';
  const total = a.flags.length || 1;
  return (
    <section className={`verdict is-${level}`}>
      <div className="verdict-main">
        <span className="tag">{t(`res.type.${a.summary.contractType || 'other'}`)}</span>
        <h1 className="verdict-h">{t(`res.verdict.${level}`)}</h1>
        <p className="verdict-title">{a.summary.title}</p>
        <p className="verdict-overview">{a.summary.overview}</p>
      </div>
      <div className="verdict-score">
        {viol > 0 ? (
          <>
            <span className="verdict-num">{viol}</span>
            <span className="verdict-numlabel">{count('res.violations', viol)}</span>
          </>
        ) : (
          <>
            <span className="verdict-num">{issues}</span>
            <span className="verdict-numlabel">{issues ? count('res.issues', issues) : t('res.noIssues')}</span>
          </>
        )}
        <div className="meter" aria-hidden="true">
          {['high', 'medium', 'low'].map(r => counts[r] > 0 && (
            <span key={r} className={`meter-${r}`} style={{ flexGrow: counts[r] / total }} />
          ))}
        </div>
        <div className="meter-legend mono">
          {['high', 'medium', 'low'].map(r => (
            <span key={r}><i className={`dot dot-${r}`} />{counts[r]} {t(`res.${r}`).toLowerCase()}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Ledger({ a }) {
  const { t } = useI18n();
  const rows = [['parties', a.summary.parties], ['money', a.summary.money], ['dates', a.summary.dates], ['term', a.summary.term]];
  return (
    <dl className="ledger">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k}><dt>{t(`res.${k}`)}</dt><dd>{v}</dd></div>
      ))}
      {a.summary.deadlineISO && (
        <div className="ledger-deadline">
          <dt>{t('res.deadline')}</dt>
          <dd>
            <span className="mono">{a.summary.deadlineISO}</span> · {a.summary.deadlineLabel}
            {!STATIC && <button type="button" className="textbtn" onClick={() => downloadIcs(a.summary.deadlineISO, `inkscope: ${a.summary.deadlineLabel || a.summary.title}`)}>
              + {t('res.cal')}
            </button>}
          </dd>
        </div>
      )}
    </dl>
  );
}

function FlagCard({ f, i, open, onToggle, selected, matched, found, onJump, copied, copy }) {
  const { t } = useI18n();
  return (
    <article tabIndex={-1} className={`flag is-${f.risk}${selected ? " is-selected" : ""}`} id={`flag-${i}`} data-reveal>
      <h3 className="flag-title">
        <button type="button" className="flag-toggle" aria-expanded={open} aria-controls={`flag-body-${i}`} onClick={() => onToggle(i)}>
          <span className="flag-n mono">{String(i + 1).padStart(2, '0')}</span>
          <span className="flag-name">{f.title}</span>
          <span className={`pill pill-${f.risk}`}>{t(`res.${f.risk}`)}</span>
          <span className="flag-arrow" aria-hidden="true" />
        </button>
      </h3>
      <div className="flag-body" id={`flag-body-${i}`} hidden={!open}>
        <p className="flag-expl">{f.explanation}</p>
        {matched === false && <p className="unmatched">{t('res.unmatched')}</p>}
        {f.quote && matched !== false && (
          <figure className="quote">
            <figcaption className="quote-cap">
              {matched ? t('res.quote') : t('res.fileQuote')}
              {found && (
                <button type="button" className="textbtn quote-jump" onClick={() => onJump(i)}>{t('res.show')} ↘</button>
              )}
            </figcaption>
            <blockquote><mark className={`hl hl-${f.risk}`}>{f.quote}</mark></blockquote>
          </figure>
        )}
        {f.lawRefId && (
          <div className="flag-law">
            <span className="flag-sublabel">{t('res.law')}</span>
            <LawChip id={f.lawRefId} law={f.law} status={f.lawStatus} showRule />
          </div>
        )}
        {f.whatToSay && (
          <div className="say">
            <span className="flag-sublabel">{t('res.say')}</span>
            <p>{f.whatToSay}</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(`say-${i}`, f.whatToSay)}>
              {copied === `say-${i}` ? t('res.copied') : t('res.copyMsg')}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function Missing({ a }) {
  const { t } = useI18n();
  if (!a.missing?.length) return null;
  return (
    <section className="block missing">
      <h2 className="h3 block-h">{t('res.missing')}</h2>
      <p className="muted small">{t('res.missing.sub')}</p>
      <div className="missing-list">
        {a.missing.map((m, i) => (
          <div className="missing-item" key={i} data-reveal>
            <span className="missing-plus" aria-hidden="true">+</span>
            <div>
              <h3 className="missing-title">{m.title}</h3>
              <p>{m.why}</p>
              {m.suggestedClause && (
                <p className="missing-clause"><span className="flag-sublabel">{t('res.suggest')}</span>«{m.suggestedClause}»</p>
              )}
              {m.lawRefId && <LawChip id={m.lawRefId} law={m.law} />}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Ask({ a, attachments }) {
  const labels = useLabels();
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const send = async question => {
    const text = (question || q).trim();
    if (text.length < 3 || busy) return;
    setQ('');
    setMsgs(m => [...m, { role: 'user', text }]);
    setBusy(true);
    try {
      const res = await askContract({ question: text, lang: a.lang || 'en', contractText: a.sourceText, files: attachments, jurisdiction: a.jurisdiction });
      setMsgs(m => [...m, { role: 'bot', text: res.answer, quote: res.quote, lawId: res.lawRefId, law: res.law }]);
    } catch (e) {
      const offline = ['network', 'ai_not_configured', 'ai_key_invalid', 'static'].includes(e.code);
      const key = `err.${e.code}`;
      setMsgs(m => [...m, { role: 'bot', error: true, text: e.code === 'static' ? t('err.static') : offline ? t('res.ask.offline') : (t(key) === key ? t('err.generic') : t(key)) }]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="block ask">
      <h2 className="h3 block-h">{t('res.ask')}</h2>
      {attachments?.length > 0 && <p className="small muted">{labels('', 'С каждым вопросом файлы повторно отправляются в Gemini. Они доступны только в этом открытом отчёте.', 'Each question resends the files to Gemini. Attachments are available only in this open report.', 'Әр сұрақпен бірге файлдар Gemini сервисіне қайта жіберіледі. Олар тек осы ашық есепте қолжетімді.')}</p>}
      <div className="ask-chips">
        {[1, 2, 3].map(i => (
          <button key={i} type="button" className="chip" onClick={() => send(t(`res.ask.q${i}`))} disabled={busy}>{t(`res.ask.q${i}`)}</button>
        ))}
      </div>
      {msgs.length > 0 && (
        <div className="ask-msgs">
          {msgs.map((m, i) => (
            <div key={i} className={`msg msg-${m.role} ${m.error ? 'is-error' : ''}`}>
              <p>{m.text}</p>
              {m.quote && <blockquote><mark className="hl hl-low">{m.quote}</mark></blockquote>}
              {m.lawId && <LawChip id={m.lawId} law={m.law} />}
            </div>
          ))}
          {busy && <div className="msg msg-bot is-typing"><span /><span /><span /></div>}
        </div>
      )}
      <form className="ask-form" onSubmit={e => { e.preventDefault(); send(); }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('res.ask.ph')} maxLength={500} />
        <button type="submit" className="btn btn-ink" disabled={busy || q.trim().length < 3}>{t('res.ask.btn')}</button>
      </form>
    </section>
  );
}

export default function Results({ analysis: a, onBack, attachments }) {
  const { t, lang } = useI18n();
  const [copied, copy] = useCopy();
  const labels = useLabels();
  const [selected, select] = useState(null);
  // The first risk is open, so it is clear that the others open too.
  const [open, setOpen] = useState(() => new Set([0]));
  const allOpen = open.size === a.flags.length;
  const toggle = i => setOpen(prev => { const next = new Set(prev); if (!next.delete(i)) next.add(i); return next; });
  const docRef = useRef(null);
  const root = useRef(null);
  const { segs, found, matches } = useMemo(() => (a.sourceText ? segmentText(a.sourceText, a.flags) : { segs: [], found: new Set() }), [a]);
  const labelLang = a.lang || lang;

  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.verdict > *', { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.1 });
      gsap.from('.meter > span', { scaleX: 0, transformOrigin: 'left', duration: 1, ease: 'expo.out', delay: 0.3, stagger: 0.1 });
      gsap.from('.flag, .missing-item', { autoAlpha: 0, y: 14, duration: .42, ease: 'power3.out', stagger: { amount: .32 }, delay: .12 });
      gsap.fromTo('.doc .hl', { '--hl': '0%' }, { '--hl': '100%', duration: 0.6, ease: 'power2.inOut', stagger: { amount: .36 }, delay: .2 });
    }, root);
    return () => ctx.revert();
  }, [a]);

  const jump = i => {
    const doc = docRef.current;
    const el = doc?.querySelector(`[data-flag="${i}"]`);
    if (!doc || !el) return;
    select(i);
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'instant' : 'smooth' });
  };

  const showFlag = i => {
    select(i);
    flushSync(() => setOpen(prev => new Set(prev).add(i)));
    root.current.querySelector(`#flag-${i}`)?.focus({ preventScroll: true });
    scrollToTarget(`#flag-${i}`, -110);
  };

  const summaryText = () => {
    const lines = [`${a.summary.title}`, a.summary.overview, ''];
    a.flags.forEach((f, i) => {
      lines.push(`${i + 1}. [${t(`res.${f.risk}`)}] ${f.title}${f.lawRefId ? ` (${lawLabel(f.lawRefId, labelLang)})` : ''}`);
      lines.push(`   ${f.explanation}`);
    });
    if (a.missing?.length) {
      lines.push('', `${t('res.missing')}:`);
      a.missing.forEach(m => lines.push(`+ ${m.title}`));
    }
    lines.push('', `— inkscope · ${t('footer.tag')}`);
    return lines.join('\n');
  };

  return (
    <div className="results" ref={root}>
      <div className="res-bar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>← {t('res.back')}</button>
        <div className="res-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy('sum', summaryText())}>{copied === 'sum' ? t('res.copied') : t('res.copy')}</button>
          {!STATIC && <button type="button" className="btn btn-ink btn-sm" onClick={() => downloadRiskCard(a, t, labelLang)}>{t('res.card')} ↓</button>}
        </div>
      </div>

      {a.sampleId && <p className="note-sample">{t('res.sampleNote')}</p>}

      {a.engine === 'search' && <p className="note-sample">{labels('', 'ИИ не ответил. Показываем то, что нашли правила и поиск по законам.', 'The AI did not answer. These are the results of fixed rules and a law search.', 'ЖИ жауап бермеді. Ережелер мен заң іздеуінің нәтижесі көрсетілген.')}</p>}

      {a.local && <p className="note-sample">{labels('', 'Отвечала модель на этом компьютере. Она слабее онлайн-версии, поэтому перечитай договор сам.', 'A model on this computer answered. It is weaker than the online one, so read the contract yourself too.', 'Осы компьютердегі модель жауап берді. Ол онлайн нұсқадан әлсіз, сондықтан шартты өзіңіз де оқып шығыңыз.')}</p>}

      {a.local && a.fromPhoto && <p className="error" role="alert">{labels('', 'Локальная модель часто неверно читает фото, даже чёткие. Сравни каждый пункт с бумагой или вставь текст договора.', 'The local model often misreads photos, even sharp ones. Compare every clause with the paper or paste the contract text.', 'Жергілікті модель фотоны, тіпті анық болса да, жиі қате оқиды. Әр тармақты қағазбен салыстырыңыз немесе шарт мәтінін қойыңыз.')}</p>}

      {a.fromPhoto && <p className="note-sample">{labels('', 'Текст прочитан с фото. Сверь суммы и даты с оригиналом.', 'The text was read from your photo. Check the sums and dates against the original.', 'Мәтін фотодан оқылды. Сомалар мен күндерді түпнұсқамен салыстырыңыз.')}{a.sourceText.includes('[?]') && labels('', ' Знак [?] стоит там, где прочитать не удалось.', ' [?] marks what could not be read.', ' [?] белгісі оқылмаған жерді көрсетеді.')}</p>}

      <Verdict a={a} />
      <div className={`res-body ${segs.length ? 'has-doc' : ''}`}>
        <div className="res-col">
          {a.flags.length > 0 && <h2 className="h3 block-h">{t('res.flags')}</h2>}
          <div className="flags">
            {a.flags.map((f, i) => (
              <FlagCard key={i} open={open.has(i)} onToggle={toggle} selected={selected === i} f={f} i={i} matched={matches && Boolean(matches[i])} found={found.has(i)} onJump={jump} copied={copied} copy={copy} />
            ))}
          </div>
          {a.flags.length > 0 && (
            <div className="flags-foot">
              {matches && <p className="small muted"><strong className="mono">{matches.filter(Boolean).length} / {matches.length}</strong> {t('res.evidence')}</p>}
              {a.flags.length > 1 && <button type="button" className="textbtn" onClick={() => setOpen(new Set(allOpen ? [] : a.flags.keys()))}>
                {allOpen ? labels('', 'Свернуть все', 'Close all', 'Бәрін жабу') : labels('', 'Раскрыть все', 'Open all', 'Бәрін ашу')}
              </button>}
            </div>
          )}
        </div>

        {segs.length > 0 && (
          <aside className="res-doc">
            <div className="doc-head">
              <h2 className="h3">{t('res.doc')}</h2>
              <p className="muted small">{t('res.doc.sub')}</p>
            </div>
            <div className="doc" ref={docRef}>
              {segs.map((s, k) => (s.i === undefined ? (
                <span key={k}>{s.text}</span>
              ) : (
                <mark
                  key={k}
                  role="button"
                  tabIndex={0}
                  aria-controls={`flag-${s.i}`}
                  className={`hl hl-${s.risk}${selected === s.i ? ' is-selected' : ''}`}
                  data-flag={s.i}
                  onClick={() => showFlag(s.i)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      showFlag(s.i);
                    }
                  }}
                >
                  <sup className="mono">{String(s.i + 1).padStart(2, '0')}</sup>{s.text}
                </mark>
              )))}
            </div>
          </aside>
        )}
      </div>

      <Review key={a.sampleId ? a.sampleId + a.lang : "report"} analysis={a} />
      <Missing a={a} />
      {a.jurisdiction === 'KZ' && a.sourceText && <RuleChecks text={a.sourceText} />}
      <Ledger a={a} />
      <details className="cost-details"><summary>{labels('costs')} · ₸</summary><Costs /></details>
      {a.sourceText?.length >= 40 || attachments?.length ? <Ask a={a} attachments={attachments} /> : <p className="muted small">{labels('', 'Чтобы задать вопрос, начни новую проверку и вставь текст договора.', 'To ask a follow-up question, start a new check and paste the contract text.', 'Сұрақ қою үшін жаңа тексеруді бастап, шарт мәтінін енгізіңіз.')}</p>}
      <p className="disclaimer">{t('res.disclaimer')}</p>
    </div>
  );
}
