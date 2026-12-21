import { useEffect, useMemo, useRef, useState } from 'react';
import { diffWordsWithSpace } from 'diff';
import { useLabels } from '../lib/labels.js';
import { useI18n } from '../i18n.jsx';
import { analyzeContract, STATIC } from '../lib/api.js';
import { scenarios } from '../../shared/impact.js';
import { proposals, compareEdits, applyEdit } from '../../shared/revision.js';
import { redact } from '../../shared/privacy.js';
import { Amounts, RuleChecks } from '../pages/Tools.jsx';
import { TEXT_LIMIT } from '../../shared/evidence.js';
import '../styles/review.css';

const names = {
  moveIn: ['Первый месяц и депозит', 'First month and deposit', 'Бірінші ай мен депозит'],
  received: ['На руки после сбора', 'Cash after the fee', 'Алымнан кейінгі сома'],
  repayment: ['Основной долг и проценты за весь срок', 'Principal and full-term interest', 'Негізгі қарыз және бүкіл мерзімнің сыйақысы'],
  rentLate: ['Пеня за просрочку аренды', 'Late rent penalty', 'Жалдау ақысын кешіктіру өсімпұлы'],
  loanLate: ['Пеня за просрочку платежа', 'Late payment penalty', 'Төлемді кешіктіру өсімпұлы'],
  accrual: ['Проценты за период пользования', 'Interest for days borrowed', 'Пайдалану мерзімінің сыйақысы'],
  earnings: ['Оклад до удержаний', 'Salary before deductions', 'Ұсталымға дейінгі жалақы'],
  retained: ['Исходная цитата осталась', 'Original wording remains', 'Бастапқы мәтін қалды'],
  changed: ['Изменено или удалено · сверить', 'Changed or removed · review', 'Өзгерді не жойылды · тексеріңіз'],
  present: ['Предложенный текст найден', 'Proposed wording found', 'Ұсынылған мәтін табылды'],
  absent: ['Предложенный текст не найден', 'Proposal not found', 'Ұсынылған мәтін табылмады'],
  unknown: ['Нет исходной цитаты', 'No source quote', 'Бастапқы үзінді жоқ'],
};

function Impact({ terms }) {
  const l = useLabels();
  const { lang } = useI18n();
  const fmt = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU', { maximumFractionDigits: 6 });
  const money = n => fmt.format(n) + ' ₸';
  const [period, setPeriod] = useState(terms.salary ? 3 : Math.min(10, terms.term?.value ?? 10));
  const rows = scenarios(terms, period);
  const fixed = rows.filter(r => !r.variable);
  const changing = rows.filter(r => r.variable);
  const [selection, select] = useState(changing[0]?.key);
  const row = changing.find(r => r.key === selection) || changing[0];
  const months = row?.key === 'earnings';
  const interest = row?.key === 'accrual';
  const max = months ? 12 : interest ? Math.min(60, terms.term?.value ?? 60) : 60;
  const length = Math.min(period, max);
  const units = months ? l('', 'Месяцев работы', 'Months worked', 'Жұмыс айлары')
    : interest ? l('', 'Дней пользования', 'Days borrowed', 'Пайдалану күндері')
    : l('', 'Дней просрочки', 'Days late', 'Кешіктірілген күндер');
  const amount = ({ key, amount, inputs }) => {
    const [x,y,z] = inputs.map(k => terms[k].value);
    const formula = {
      moveIn: () => money(x) + ' + ' + money(y),
      received: () => money(x) + ' − ' + money(y),
      repayment: () => money(x) + ' × (1 + ' + fmt.format(y) + '% × ' + z + ')',
      earnings: () => money(x) + ' × ' + length,
    };
    return <div className="impact-value" key={key}>
      <strong>{l('', ...names[key])}</strong>
      <output>{money(amount)}</output>
      <span className="mono">{formula[key] ? formula[key]() : money(x) + ' × ' + fmt.format(y) + '% × ' + length}</span>
      <details>
        <summary>{l('', 'Пункты договора', 'View clauses', 'Шарт тармақтары')}</summary>
        {inputs.map(k => <blockquote key={k}>{terms[k].quote}</blockquote>)}
      </details>
    </div>;
  };
  return <>
    <div className="impact-grid">
      {!!fixed.length && <div className="impact-fixed">{fixed.map(amount)}</div>}
      {row && <div className="impact-variable">
        <div className="review-actions">
          <strong>{l('', 'Что если…', 'What if…', 'Егер…')}</strong>
          {terms.lateLoan && terms.interest && <select value={row.key} aria-label={l('', 'Сценарий','Scenario','Сценарий')} onChange={e => {
            select(e.target.value);
            if (e.target.value === 'accrual') setPeriod(Math.min(period, terms.term?.value ?? 60));
          }}>
            {['loanLate','accrual'].map(k => <option value={k} key={k}>{l('', ...names[k])}</option>)}
          </select>}
        </div>
        <label><span>{units} <b>{length}</b></span>
          <input type="range" min={months ? 1 : 0} max={max} value={length} onChange={e => setPeriod(+e.target.value)} />
        </label>
        {amount(row)}
      </div>}
    </div>
    <p className="review-note">
      {Object.values(terms).some(v => !v.matched) && l('', 'Сверь распознанные цифры с оригиналом. ', 'Check extracted numbers against the original. ', 'Сандарды түпнұсқамен салыстырыңыз. ')}
      {l('', 'Оценка по указанным пунктам без учёта ограничений закона и других условий. Сверь формулу перед использованием.',
        'Estimate from the quoted terms only. Legal caps and other clauses may change the result. Check the formula before relying on it.',
        'Есеп тек көрсетілген тармақтарға негізделген. Заңдағы шектеулер мен өзге талаптар нәтижені өзгертуі мүмкін. Формуланы тексеріңіз.')}
    </p>
  </>;
}

function downloadEdits(text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }));
  a.download = 'inkscope-edits.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Revision({ analysis }) {
  const l = useLabels();
  const { t, lang } = useI18n();
  const source = analysis.sourceText || '';
  const [edits, setEdits] = useState(() => proposals(analysis));
  const [draft, setDraft] = useState(source);
  const [previous, setPrevious] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const masked = useMemo(() => redact(draft.trim()), [draft]);
  const proposal = l('', 'Предложение', 'Proposal', 'Ұсыныс');
  const original = l('', 'Было', 'Original', 'Бастапқы нұсқа');
  const newVersion = l('', 'Новая версия', 'Revised version', 'Жаңа нұсқа');
  const reset = () => { setComparison(null); setReport(null); setError(''); };
  const change = (text, applied = false) => { setPrevious(applied ? draft : null); setDraft(text); reset(); };
  const check = () => {
    setComparison({
      status: compareEdits(draft, edits),
      diff: source ? diffWordsWithSpace(source, draft, { maxEditLength: 1200, timeout: 500 }) : null,
    });
  };
  const analyze = async () => {
    if (busy) return;
    setBusy(true); setError(''); setReport(null);
    const ctrl = new AbortController();
    controller.current = ctrl;
    try {
      const data = await analyzeContract({ text: masked, lang, jurisdiction: analysis.jurisdiction, signal: ctrl.signal });
      setReport(data);
    } catch (e) {
      if (!ctrl.signal.aborted) {
        const key = 'err.' + e.code;
        setError(t(key) === key ? t('err.generic') : t(key));
      }
    } finally { setBusy(false); }
  };
  const list = edits.map(({title, quote, wording, note}, i) => [
    (i + 1) + '. ' + title, quote && original + ' — ' + quote, proposal + ' — ' + (wording || note || '…'),
  ].filter(Boolean).join('\n')).join('\n\n');

  return <fieldset className="revision" disabled={busy}>
    <p>{l('', 'Выбери пункт, отредактируй предложение и примени его к копии. Можно вставить ответную версию целиком.',
      'Open a clause, edit the proposal and apply it to a copy. Or paste the version you got back.',
      'Тармақты ашып, ұсынысты өңдеп, көшірмеге қолданыңыз. Немесе жауап ретінде келген нұсқаны енгізіңіз.')}</p>
    {!source && <p className="review-note">{l('', 'Нет исходного текста. Вставь новую версию для поиска цитат вручную.', 'No source text. Paste the revised version to look for the quoted wording.', 'Түпнұсқа мәтін жоқ. Үзінділерді іздеу үшін жаңа нұсқаны енгізіңіз.')}</p>}
    {edits.map((edit, i) => {
      const next = applyEdit(source, draft, edit);
      const applied = edit.wording.trim() && draft.includes(edit.wording.trim());
      return <details className="revision-edit" key={i}>
        <summary>{i+1}. {edit.title} {applied && <span> · {l('', 'Текст найден', 'Wording found', 'Мәтін табылды')}</span>}</summary>
        {edit.quote && <blockquote>{edit.quote}</blockquote>}
        {edit.note && !edit.wording && <p>{edit.note}</p>}
        <label>{proposal}
          <textarea rows={3} maxLength={2000} value={edit.wording} onChange={e => {
            setEdits(edits.map((v, j) => j === i ? { ...v, wording: e.target.value } : v)); reset();
          }} />
        </label>
        {next !== null ? <button className="btn btn-ink btn-sm" onClick={() => change(next, true)}>
          {l('', 'Применить к копии', 'Apply to copy', 'Көшірмеге қолдану')}</button>
          : !applied && <p className="review-note">{l('', 'Внеси правку вручную в текст ниже.', 'Edit the draft manually below.', 'Төмендегі мәтінді қолмен өңдеңіз.')}</p>}
      </details>;
    })}
    {!!edits.length && <button className="btn btn-ghost btn-sm" onClick={() => downloadEdits(list)}>
      {l('', 'Скачать предложения', 'Download proposals', 'Ұсыныстарды жүктеу')} ↓ TXT</button>}
    {previous !== null && <button className="btn btn-ghost btn-sm" onClick={() => change(previous)}>
      ↶ {l('', 'Отменить последнюю правку', 'Undo last edit', 'Соңғы өзгерісті болдырмау')}</button>}
    <label>{newVersion}
      <textarea rows={6} value={draft} onChange={e => change(e.target.value)} />
    </label>
    {draft.length > TEXT_LIMIT && <p role="alert">{t('err.text_too_long')}</p>}
    <div className="review-actions">
      <button className="btn btn-ink btn-sm" disabled={!draft.trim() || draft.length > TEXT_LIMIT} onClick={check}>
        {l('', 'Сверить правки', 'Recheck wording', 'Өзгерістерді тексеру')}</button>
      <small>{l('', 'В этом браузере', 'In this browser', 'Осы браузерде')}</small>
    </div>
    {comparison && <section className="review-check">
      <h3>{l('', 'Сверка формулировок', 'Wording check', 'Мәтінді салыстыру')}</h3>
      <p className="review-note">{l('', 'Изменение текста не гарантирует устранения риска. Проверь новые условия отдельно.',
        'Changed wording can still carry risk. Review new terms separately.',
        'Мәтін өзгерсе де, тәуекел сақталуы мүмкін. Жаңа шарттарды бөлек тексеріңіз.')}</p>
      <ul>{comparison.status.map((s,i) => <li key={i}>{edits[i].title} <strong data-state={s}>{l('', ...names[s])}</strong></li>)}</ul>
      {source && <Amounts versions={[source, draft]} names={[original, newVersion]} />}
      {analysis.jurisdiction === 'KZ' && <RuleChecks text={draft} />}
      {source && <details open>
        <summary>{l('', 'Изменения в тексте', 'Text changes', 'Мәтіндегі өзгерістер')}</summary>
        {comparison.diff ? <div className="review-diff">{comparison.diff.map(({value,added,removed},i) =>
          added ? <ins key={i}>{value}</ins> : removed ? <del key={i}>{value}</del> : value)}</div>
          : <p>{l('', 'Слишком много изменений. Сверь вручную.', 'Too many changes. Compare manually.', 'Өзгерістер тым көп. Қолмен тексеріңіз.')}</p>}
      </details>}
      {!STATIC && <details>
        <summary>{l('', 'Проверить новые риски с Gemini', 'Check for new risks with Gemini', 'Gemini арқылы жаңа тәуекелдерді тексеру')}</summary>
        <p className="review-note">{l('', 'Это ещё одна проверка. Удали оставшиеся личные данные в редакторе выше. Будет отправлен только этот текст.',
          'This uses another check. Remove any remaining personal details in the editor above. Only this text will be sent.',
          'Бұл қосымша тексеру. Жоғарыдағы редакторда қалған жеке деректерді алып тастаңыз. Тек осы мәтін жіберіледі.')}</p>
        <pre className="review-diff">{masked}</pre>
        <button className="btn btn-ink btn-sm" disabled={masked.length < 40 || masked.length > TEXT_LIMIT} onClick={analyze}>
          {busy ? '…' : l('', 'Отправить в Gemini', 'Send to Gemini', 'Gemini-ге жіберу')}</button>
        {error && <p role="alert">{error}</p>}
        {report && <div role="status">
          <h3>{newVersion}</h3><p>{report.summary.overview}</p>
          {scenarios(report.financialTerms || {}, 1).length > 0 && <Impact terms={report.financialTerms} />}
          {report.flags.map((f,i) => <article key={i}><strong>{f.title}</strong>
            {f.quote && <blockquote>{f.quote}</blockquote>}<p>{f.explanation}</p></article>)}
          {report.missing.map((m,i) => <p key={i}><strong>{m.title}</strong> {m.why}</p>)}
        </div>}
      </details>}
    </section>}
  </fieldset>;
}

export default function Review({ analysis }) {
  const l = useLabels();
  const terms = analysis.financialTerms || {};
  const available = scenarios(terms, 1).length > 0;
  const [edit, setEdit] = useState(false);
  return <section className="contract-review">
    <div className="seg">
      {available && <button aria-pressed={!edit} className={edit ? '' : 'is-on'} onClick={() => setEdit(false)}>
        {l('', 'Суммы и риски', 'Financial impact', 'Сома мен тәуекел')}</button>}
      <button aria-pressed={edit} className={edit ? 'is-on' : ''} onClick={() => setEdit(available || !edit)}>
        {l('', 'Правки и сверка', 'Fix & recheck', 'Өңдеу және тексеру')} {!available && (edit ? '−' : '+')}</button>
    </div>
    {available && <div hidden={edit}><Impact terms={terms}/></div>}
    <div hidden={!edit}><Revision analysis={analysis}/></div>
  </section>;
}
