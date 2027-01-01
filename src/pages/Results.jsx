import Revision from '../components/Review.jsx';
import Receipt from '../components/Receipt.jsx';
import { scenarios } from '../../shared/impact.js';
import '../styles/report.css';
import { Costs, RuleChecks } from './Tools.jsx';
import { useLabels } from '../lib/labels.js';
import { matchQuotes } from '../../shared/evidence.js';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useI18n } from '../i18n.jsx';
import LawChip from '../components/LawChip.jsx';
import { askContract, STATIC } from '../lib/api.js';
import { duration, tidy, whole } from '../lib/text.js';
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

/** What was found, in one or two lines under the title. */
function Verdict({ a }) {
  const { lang, t } = useI18n();
  const l = useLabels();
  // 1 пункт, 2 пункта, 5 пунктов.
  const form = { one: '1', few: 'Few' };
  const count = (key, n) => `${n} ${t(key + (form[new Intl.PluralRules(lang).select(n)] || ''))}`;
  const viol = a.flags.filter(f => f.lawStatus === 'violates').length;
  const rest = a.flags.length - viol;
  const level = a.flags.some(f => f.risk === 'high') ? 'high' : a.flags.length || a.missing?.length ? 'medium' : 'low';
  return (
    <div className={`verdict is-${level}`}>
      <p className="verdict-main">{viol ? count('res.violations', viol) : t(`res.verdict.${level}`)}</p>
      {rest > 0 && <p>{viol > 0 && l('', 'И ещё', 'Plus', 'Тағы')} {count('res.issues', rest)}</p>}
    </div>
  );
}

function Ledger({ a }) {
  const { t, lang } = useI18n();
  const day = iso => iso.split('-').reverse().join(lang === 'en' ? '/' : '.');
  const rows = [['parties', a.summary.parties], ['money', a.summary.money], ['dates', a.summary.dates], ['term', a.summary.term]];
  return (
    <dl className="ledger">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k}><dt>{t(`res.${k}`)}</dt><dd>{whole(v)}</dd></div>
      ))}
      {a.summary.deadlineISO && (
        <div className="ledger-deadline">
          <dt>{t('res.deadline')}</dt>
          <dd>
            <span>{day(a.summary.deadlineISO)}. {a.summary.deadlineLabel}</span>
            {!STATIC && <button type="button" className="linkbtn" onClick={() => downloadIcs(a.summary.deadlineISO, `inkscope: ${a.summary.deadlineLabel || a.summary.title}`)}>
              {t('res.cal')}
            </button>}
          </dd>
        </div>
      )}
    </dl>
  );
}

function Flag({ f, i, open, onToggle, selected, matched, found, onJump, copied, copy }) {
  const { t } = useI18n();
  const l = useLabels();
  const broken = f.lawStatus === 'violates';
  const level = {
    high: l('', 'Высокий риск', 'High risk', 'Жоғары тәуекел'),
    medium: l('', 'Средний риск', 'Medium risk', 'Орташа тәуекел'),
    low: l('', 'Низкий риск', 'Low risk', 'Төмен тәуекел'),
  }[f.risk];
  return (
    <article tabIndex={-1} className={`flag${selected ? ' is-selected' : ''}`} id={`flag-${i}`}>
      <h3>
        <button type="button" className="flag-toggle" aria-expanded={open} aria-controls={`flag-body-${i}`} onClick={() => onToggle(i)}>
          <span className="flag-name">{f.title}</span>
          <span className={`flag-status is-${broken ? 'high' : f.risk}`}>{broken ? t('res.status.violates') : level}</span>
          <span className="flag-arrow" aria-hidden="true" />
        </button>
      </h3>
      <div className="flag-body" id={`flag-body-${i}`} hidden={!open}>
        <p className="flag-why">{whole(f.explanation)}</p>
        <dl className="proof">
          {(matched === false || f.quote) && <div>
            <dt>{l('', 'В договоре', 'In the contract', 'Шартта')}</dt>
            <dd>
              {matched === false ? <p className="unmatched">{t('res.unmatched')}</p> : <>
                <blockquote><mark className="marked">{f.quote}</mark></blockquote>
                {found
                  ? <button type="button" className="linkbtn quote-jump" onClick={() => onJump(i)}>{t('res.show')}</button>
                  : !matched && <p className="muted">{t('res.fileQuote')}</p>}
              </>}
            </dd>
          </div>}
          {f.lawRefId && <div>
            <dt>{l('', 'По закону', 'By law', 'Заң бойынша')}</dt>
            <dd><LawChip id={f.lawRefId} law={f.law} status={broken ? undefined : f.lawStatus} showRule /></dd>
          </div>}
          {f.whatToSay && <div className="say">
            <dt>{t('res.say')}</dt>
            <dd>
              <p>{tidy(f.whatToSay)}</p>
              <button type="button" className="copybtn" onClick={() => copy(`say-${i}`, f.whatToSay)}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  {copied === `say-${i}` ? <path d="m3.5 9.5 3.6 3.6 7.4-8" /> : <><rect x="6" y="6" width="9" height="9" rx="2" /><path d="M12 3.6A1.6 1.6 0 0 0 10.4 3H4.6A1.6 1.6 0 0 0 3 4.6v5.8c0 .7.3 1.2.8 1.5" /></>}
                </svg>
                {copied === `say-${i}` ? t('res.copied') : l('', 'Скопировать', 'Copy', 'Көшіру')}
              </button>
            </dd>
          </div>}
        </dl>
      </div>
    </article>
  );
}

function Missing({ a }) {
  const { t } = useI18n();
  if (!a.missing?.length) return null;
  return (
    <section className="missing">
      <h2 className="rep-h">{t('res.missing')}</h2>
      <p className="muted">{t('res.missing.sub')}</p>
      {a.missing.map((m, i) => (
        <article className="missing-item" key={i}>
          <h3>{m.title}</h3>
          <div>
            <p>{m.why}</p>
            {m.suggestedClause && <p>{t('res.suggest')}: <q className="missing-clause">{m.suggestedClause}</q></p>}
            {m.lawRefId && <LawChip id={m.lawRefId} law={m.law} />}
          </div>
        </article>
      ))}
    </section>
  );
}

function Ask({ a }) {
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
      const res = await askContract({ question: text, lang: a.lang || 'en', contractText: a.sourceText });
      setMsgs(m => [...m, { role: 'bot', text: res.answer, quote: res.quote, lawId: res.lawRefId, law: res.law }]);
    } catch (e) {
      const offline = ['network', 'ai_not_configured', 'ai_key_invalid', 'static'].includes(e.code);
      const key = `err.${e.code}`;
      setMsgs(m => [...m, { role: 'bot', error: true, text: e.code === 'static' ? t('err.static') : offline ? t('res.ask.offline') : (t(key) === key ? t('err.generic') : t(key)) }]);
    } finally {
      setBusy(false);
    }
  };
  const last = useRef(null);
  const input = useRef(null);
  useLayoutEffect(() => {
    if (msgs.length) last.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
  }, [msgs.length]);
  return (
    <section className="ask" aria-labelledby="ask-title">
      <div className="ask-head">
        <h2 className="rep-h" id="ask-title">{t('res.ask')}</h2>
        <p className="muted">{labels('', 'ИИ отвечает по тексту этого договора и может ошибиться. Сверяй ответ с пунктом.', 'The AI answers from the text of this contract and can be wrong. Check the answer against the clause.', 'ЖИ осы шарт мәтіні бойынша жауап береді және қателесуі мүмкін. Жауапты тармақпен салыстырыңыз.')}</p>
      </div>
      <div className="ask-main">
        {(msgs.length > 0 || busy) && (
          <div className="talk" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} ref={i === msgs.length - 1 ? last : undefined} className={`talk-${m.role}${m.error ? ' is-error' : ''}`}>
                <p>{m.role === 'bot' ? whole(m.text) : m.text}</p>
                {m.quote && <blockquote><mark className="marked">{m.quote}</mark></blockquote>}
                {m.lawId && <LawChip id={m.lawId} law={m.law} />}
              </div>
            ))}
            {busy && <p className="talk-wait">{labels('', 'Читаю договор', 'Reading the contract', 'Шартты оқып жатырмын')}<span /><span /><span /></p>}
          </div>
        )}
        <form className="ask-form" onSubmit={e => { e.preventDefault(); if (q.trim().length < 3) input.current.focus(); else send(); }}>
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} aria-label={t('res.ask')} placeholder={t('res.ask.ph')} maxLength={500} enterKeyHint="send" />
          <button type="submit" disabled={busy}>{t('res.ask.btn')}
            <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </form>
        <ul className="ask-ideas">
          {[1, 2, 3].filter(i => !msgs.some(m => m.text === t(`res.ask.q${i}`))).map(i => (
            <li key={i}><button type="button" onClick={() => send(t(`res.ask.q${i}`))} disabled={busy}>{t(`res.ask.q${i}`)}</button></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Results({ analysis: a, onBack, still, onFull }) {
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
  const terms = a.financialTerms || {};
  const sums = scenarios(terms, 1).length > 0;

  useLayoutEffect(() => {
    if (still || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.rep-top > *', { autoAlpha: 0, y: 18, duration: 0.7, ease: 'power3.out', stagger: 0.08 });
      gsap.fromTo('.doc .hl', { '--hl': '0%' }, { '--hl': '100%', duration: 0.6, ease: 'power2.inOut', stagger: { amount: .36 }, delay: .2 });
    }, root);
    return () => ctx.revert();
  }, [a, still]);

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
      <button type="button" className="linkbtn rep-back" onClick={onBack}>{t('res.back')}</button>

      {a.sampleId && <p className="muted rep-sample">{t('res.sampleNote')}</p>}

      <div className={a.pending ? 'rep-pending' : 'sr-only'} role="status">{a.pending && (onFull ? <>
        <span>{labels('', 'ИИ закончил проверку.', 'The AI has finished.', 'ЖИ тексеруді аяқтады.')}</span>
        <button type="button" className="btn btn-ink" onClick={onFull}>{labels('', 'Показать полный отчёт', 'Show the full report', 'Толық есепті көрсету')}</button>
      </> : <span>{labels('', 'Это первые находки наших правил. ИИ ещё читает договор и скоро дополнит отчёт.', 'These are the first findings of our rules. The AI is still reading and will complete the report soon.', 'Бұл ережелеріміздің алғашқы тапқандары. ЖИ шартты әлі оқып жатыр, есепті жақында толықтырады.')}</span>)}
        {!a.pending && still && labels('', 'Полный отчёт готов.', 'The full report is ready.', 'Толық есеп дайын.')}</div>

      {!a.pending && a.engine === 'search' && <p className="note-sample">{labels('', 'ИИ не ответил. Показываем то, что нашли правила и поиск по законам.', 'The AI did not answer. These are the results of fixed rules and a law search.', 'ЖИ жауап бермеді. Ережелер мен заң іздеуінің нәтижесі көрсетілген.')}</p>}

      {a.partial && <p className="note-sample">{labels('', 'ИИ не успел закончить ответ. Самые важные пункты показаны, но часть могла не войти. Проверь договор ещё раз позже.', 'The AI ran out of time. The most important clauses are shown, but some may be missing. Check the contract again later.', 'ЖИ жауабын аяқтап үлгермеді. Ең маңызды тармақтар көрсетілді, бірақ кейбірі кірмей қалуы мүмкін. Шартты кейінірек қайта тексеріңіз.')}</p>}

      {a.local && <p className="note-sample">{labels('', 'Отвечала модель на этом компьютере. Она слабее онлайн-версии, поэтому перечитай договор сам.', 'A model on this computer answered. It is weaker than the online one, so read the contract yourself too.', 'Осы компьютердегі модель жауап берді. Ол онлайн нұсқадан әлсіз, сондықтан шартты өзіңіз де оқып шығыңыз.')}</p>}


      {a.fromPhoto && <p className="note-sample">{labels('', 'Текст прочитан с фото. Сверь суммы и даты с оригиналом.', 'The text was read from your photo. Check the sums and dates against the original.', 'Мәтін фотодан оқылды. Сомалар мен күндерді түпнұсқамен салыстырыңыз.')}{a.sourceText.includes('[?]') && labels('', ' Знак [?] стоит там, где прочитать не удалось.', ' [?] marks what could not be read.', ' [?] белгісі оқылмаған жерді көрсетеді.')}</p>}

      <header className={`rep-top${sums ? ' has-sums' : ''}`}>
        <div className="rep-title">
          <h1 className="verdict-h">{whole(a.summary.title) || t(`res.type.${a.summary.contractType || 'other'}`)}</h1>
          <div>
            <Verdict a={a} />
            {a.seconds > 0 && a.engine !== 'search' && <p className="rep-time">{labels('', 'Время проверки', 'Time taken', 'Тексеру уақыты')}: {duration(a.seconds, lang)}</p>}
          </div>
        </div>
        {sums && <Receipt key={labelLang + a.sampleId} terms={terms} />}
        <div className="rep-about">
          <p>{whole(a.summary.overview)}</p>
          {!a.pending && <div className="res-actions">
            {!STATIC && <button type="button" className="btn btn-ink" onClick={() => downloadRiskCard(a, t, labelLang)}>{labels('', 'Сохранить карточку рисков', 'Save the risk card', 'Тәуекел картасын сақтау')}</button>}
            <button type="button" className="linkbtn" onClick={() => copy('sum', summaryText())}>{copied === 'sum' ? t('res.copied') : t('res.copy')}</button>
          </div>}
        </div>
      </header>
      <div className={`res-body ${segs.length ? 'has-doc' : ''}`}>
        <div className="res-col">
          {a.flags.length > 0 && <h2 className="rep-h">{t('res.flags')}</h2>}
          <div className="flags">
            {a.flags.map((f, i) => (
              <Flag key={i} open={open.has(i)} onToggle={toggle} selected={selected === i} f={f} i={i} matched={matches && Boolean(matches[i])} found={found.has(i)} onJump={jump} copied={copied} copy={copy} />
            ))}
          </div>
          {a.flags.length > 0 && (
            <div className="flags-foot">
              {matches && <p className="muted">{labels('', 'Цитаты нашлись в тексте', 'Quotes found in the text', 'Мәтіннен табылған дәйексөз')}: {matches.filter(Boolean).length} {labels('', 'из', 'of', '/')} {matches.length}. {t('res.evidence')}</p>}
              {a.flags.length > 1 && <button type="button" className="linkbtn" onClick={() => setOpen(new Set(allOpen ? [] : a.flags.keys()))}>
                {allOpen ? labels('', 'Свернуть все', 'Close all', 'Бәрін жабу') : labels('', 'Раскрыть все', 'Open all', 'Бәрін ашу')}
              </button>}
            </div>
          )}
        </div>

        {segs.length > 0 && (
          <aside className="res-doc">
            <h2 className="rep-h">{t('res.doc')}</h2>
            <div className="doc" ref={docRef}>
              {segs.map((s, k) => (s.i === undefined ? (
                <span key={k}>{s.text}</span>
              ) : (
                <mark
                  key={k}
                  role="button"
                  tabIndex={0}
                  aria-controls={`flag-${s.i}`}
                  className={`hl${selected === s.i ? ' is-selected' : ''}`}
                  data-flag={s.i}
                  onClick={() => showFlag(s.i)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      showFlag(s.i);
                    }
                  }}
                >
                  {s.text}
                </mark>
              )))}
            </div>
            <p className="muted">{t('res.doc.sub')}</p>
          </aside>
        )}
      </div>

      {!a.pending && <>
      <Missing a={a} />
      {a.sourceText && <RuleChecks text={a.sourceText} />}
      <Ledger a={a} />
      <div className="rep-tools">
        <details>
          <summary>{labels('', 'Внести правки в договор', 'Edit the contract', 'Шартқа түзету енгізу')}</summary>
          <Revision key={a.sampleId ? a.sampleId + a.lang : 'report'} analysis={a} />
        </details>
        <details><summary>{labels('', 'Посчитать расходы вручную', 'Count the costs by hand', 'Шығынды қолмен есептеу')}</summary><Costs /></details>
      </div>
      {a.sourceText?.length >= 40 ? <Ask a={a} /> : <p className="muted">{labels('', 'Чтобы задать вопрос, начни новую проверку и вставь текст договора.', 'To ask a follow-up question, start a new check and paste the contract text.', 'Сұрақ қою үшін жаңа тексеруді бастап, шарт мәтінін енгізіңіз.')}</p>}
      </>}
      <p className="disclaimer">{t('res.disclaimer')}</p>
    </div>
  );
}
