import { useState } from 'react';
import { diffWordsWithSpace } from 'diff';
import { Link } from '../lib/router.jsx';
import { useLabels } from '../lib/labels.js';
import { useI18n } from '../i18n.jsx';
import { englishDrafts, templates } from '../lib/templates.js';
import { DocumentEditor } from '../components/DocumentEditor.jsx';
import LawChip from '../components/LawChip.jsx';
import { checkTerms, costTotal, changedAmounts } from '../../shared/rules.js';

export function Templates() {
  const l = useLabels();
  const { lang, t } = useI18n();
  const [type, choose] = useState('');
  const [fields, fill] = useState({});
  const [draft, edit] = useState(null);
  const label = k => templates[k][{ru:0,en:1,kk:2}[lang]];
  const articles = { work:'28, 33, 68, 88, 113', services:'683, 685, 686', freelance:'616, 620, 623', sale:'406, 407', receipt:'715, 716, 722' };
  const source = (lang === 'en' ? englishDrafts[type] : templates[type]?.[3]) || '';
  const keys = [...source.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]);
  const text = source.replace(/\[([^\]]+)\]/g, (m,k) => fields[k]?.trim() || m);
  return <main className="page creator"><div className="wrap suite">
    <header className="page-head"><p className="kicker">{l('local')}</p><h1 className="h1">{type ? label(type) : l('templates')}</h1><p className="lead">{l('draft')}</p></header>
    {draft ? <DocumentEditor initial={draft} onBack={() => edit(null)} /> : !type ?
      <div className="plans">
        <Link className="card panel tile active-plan" to="/create">01<h2 className="h3">{l('', 'Наём квартиры','Apartment lease','Пәтер жалдау')} ↗</h2></Link>
        {Object.keys(templates).map((k,i) => <button className="card panel tile" key={k} onClick={() => {choose(k);fill({});window.scrollTo(0,0);}}>0{i+2}<span className="h3">{label(k)} ↗</span></button>)}
      </div> :
      <>
        <button className="textbtn" onClick={() => choose('')}>← {l('templates')}</button>
        <p className="small muted">{l('', 'Для самостоятельной сверки в «Әділет»', 'Suggested reading on Adilet', '«Әділет» сайтында тексеру үшін')} · <a target="_blank" rel="noreferrer" href={`https://adilet.zan.kz/${lang === 'kk' ? 'kaz' : 'rus'}/docs/${type === 'work' ? 'K1500000414' : 'K990000409_'}`}>{type === 'work' ? l('', 'ТК РК','Labour Code','ҚР ЕК') : l('','ГК РК','Civil Code','ҚР АК')} · {articles[type]} ↗</a></p>
        <div className="duo">
          <section className="panel card">{keys.map(k => <label key={k}>{k}<input value={fields[k] || ''} onChange={e => fill({...fields,[k]:e.target.value})} /></label>)}
            <button className="btn btn-ink" onClick={() => { edit(text);window.scrollTo(0,0); }}>{t('nav.create')} →</button>
          </section>
          <aside className="card panel paper-text" lang={lang}>{text}</aside>
        </div>
      </>}
  </div></main>;
}

export function RuleChecks({ text, showEmpty = false }) {
  const matches = checkTerms(text);
  const l = useLabels();
  if (!matches.length && !showEmpty) return null;
  return <section className="panel card">
    <strong>{l('', 'Проверка по правилам РК · сверь контекст и исключения','KZ rules · verify context and exceptions','ҚР ережелері · мәнмәтін мен ерекшеліктерді тексеріңіз')}</strong>
    <p className="small muted">{l('', 'Три локальных правила для трудовых договоров на русском и английском: рабочая неделя, отпуск и испытательный срок. Текст для этой проверки остаётся в браузере.', 'Three rules for English and Russian employment contracts check workweek, leave and probation. This check runs in your browser.', 'Үш ереже орыс және ағылшын тілдеріндегі еңбек шарттарында жұмыс аптасын, демалыс пен сынақ мерзімін тексереді. Тексеру браузерде орындалады.')}</p>
    {!matches.length && <p className="small">{l('', 'Совпадений с правилами нет. Нужна полная проверка договора.', 'No rule matched. The contract still needs a full review.', 'Ережелерге сәйкестік табылмады. Шартты толық тексеру қажет.')}</p>}
    {matches.map(({id,quote}) => <div key={id}><q>{quote}</q><LawChip id={id} showRule /></div>)}
  </section>;
}

export function Costs() {
  const l = useLabels();
  const [values, set] = useState(['','','','','']);
  const labels = [
    l('', 'Разовые комиссии, ₸','One-time fees, ₸','Бір реттік комиссия, ₸'),
    l('', 'Невозвратная часть депозита, ₸','Deposit withheld, ₸','Қайтарылмайтын депозит, ₸'),
    l('', 'Сумма просрочки, ₸','Overdue balance, ₸','Мерзімі өткен сома, ₸'),
    l('', 'Пеня за день, %','Daily penalty, %','Күндік өсімпұл, %'),
    l('', 'Дни просрочки','Days late','Кешіккен күндер'),
  ];
  const valid = values.every((v,i) => !v || (i === 3 ? /^\d{1,3}([.,]\d{1,6})?$/.test(v) : /^\d{1,10}$/.test(v)) && Number(v.replace(',','.')) <= [1e10,1e10,1e10,100,3650][i]);
  const numbers = values.map(v => Number(v.replace(',','.')));
  const {penalty,total} = costTotal(...numbers);
  const money = n => n.toLocaleString('ru-RU')+' ₸';
  return <section className="card panel">
    <div className="pair"><h2 className="h3">{l('costs')}</h2>
      <button className="textbtn" onClick={() => set(['12500','100000','300000','0.5','10'])}>{l('','Пример','Example','Мысал')}</button></div>
    <p className="muted small">{l('', 'Введи суммы из договора. Это сценарий без учёта законных ограничений, не прогноз и не сумма долга. Пустое поле равно нулю.','Enter amounts from your document. This scenario ignores legal caps and is not a debt estimate. Blank fields equal zero.','Шарттағы сомаларды енгізіңіз. Бұл есеп заңды шектерді ескермейді және қарызды көрсетпейді. Бос өріс нөлге тең.')}</p>
    <div className="money-grid">{labels.map((label,i) => <label key={label}>{label}<input inputMode={i===3?'decimal':'numeric'} placeholder="0" value={values[i]} onChange={e=>set(values.map((v,j)=>j===i?e.target.value:v))} /></label>)}</div>
    {valid ? <div className="estimate" aria-live="polite"><strong className="price">{money(total)}</strong>
      <p>{money(numbers[2])} × {numbers[3]}% × {numbers[4]} = {money(penalty)}</p>
      <p>{money(numbers[0])} + {money(numbers[1])} + {money(penalty)}</p></div>
      : <p role="alert">{l('','Проверь суммы, ставку (0–100%) и дни (0–3650).','Check whole amounts, rate (0–100%) and days (0–3650).','Соманы, мөлшерлемені (0–100%) және күндерді (0–3650) тексеріңіз.')}</p>}
  </section>;
}

export function Amounts({ versions, names }) {
  const l = useLabels();
  const amounts = changedAmounts(...versions);
  if (!amounts.some(list => list.length)) return null;
  return <div className="estimate">
    <strong>{l('', 'Суммы, которые встречаются только в одной версии', 'Amounts unique to each version', 'Тек бір нұсқада бар сомалар')}</strong>
    {amounts.map((list,i) => <p key={i}>{names[i]} · {list.map(n=>n.toLocaleString('ru-RU')+' ₸').join(' · ') || '—'}</p>)}
  </div>;
}

export function Compare() {
  const l = useLabels();
  const [v,set] = useState(['','']);
  const [diff, show] = useState(null);
  const names = [l('','Было','Before','Бұрын'),l('','Стало','After','Кейін')];
  const change = (i,value) => {set(v.map((t,k)=>k===i?value:t));show(null);};
  return <main className="page"><div className="wrap suite">
    <header className="page-head"><p className="kicker">{l('local')}</p><h1 className="h1">{l('compare')}</h1>
      <p className="lead">{l('', 'Вставь текст двух версий или выбери TXT. Удаления зачёркнуты, добавления подчёркнуты. Сравнивается текст, правовые последствия оценивай отдельно.','Paste two versions or choose TXT files. Deletions are crossed out and additions underlined. Review legal consequences separately.','Екі мәтін енгізіңіз немесе TXT таңдаңыз. Жойылған мәтін сызылады, қосылған мәтіннің асты сызылады. Құқықтық салдарын бөлек бағалаңыз.')}</p>
    </header>
    <div className="duo">{names.map((name,i) => <section key={name} className="panel card">
      <label>{name}<textarea value={v[i]} rows={9} onChange={e=>change(i,e.target.value)} /></label>
      <input type="file" aria-label={name+' TXT'} accept=".txt,text/plain" onChange={async e=>{
        const file = e.target.files[0];
        if (!file) return;
        e.target.value='';
        if(file.size>240000) return show(false);
        const text=await file.text();
        set(old=>old.map((t,j)=>j===i?text:t)); show(null);
      }} />
    </section>)}</div>
    <div className="actions"><button className="btn btn-ink" disabled={v.some(x=>!x.trim())} onClick={()=>show(v.some(x=>x.length>60000) ? false : diffWordsWithSpace(...v,{maxEditLength:1200,timeout:500}) || false)}>{l('compare')}</button>
      <button className="textbtn" onClick={()=>{set(['','']);show(null);}}>{l('','Очистить','Clear','Тазалау')}</button></div>
    {diff===false && <p role="alert">{l('', 'Слишком много различий или больше 60 000 символов. Сравни по разделам.','Too many edits or over 60,000 characters. Compare smaller sections.','Өзгерістер тым көп немесе 60 000 таңбадан асты. Бөліктермен салыстырыңыз.')}</p>}
    {diff && <section className="panel card">
      <Amounts versions={v} names={names} />
      {v[0]===v[1] ? <strong>{l('','Тексты совпадают','Texts match','Мәтіндер бірдей')}</strong> :
      <div className="paper-text">{diff.map((part,i)=>part.added?<ins key={i}>{part.value}</ins>:part.removed?<del key={i}>{part.value}</del>:part.value)}</div>}
      <RuleChecks text={v[1]} />
    </section>}
    <Costs />
  </div></main>;
}
