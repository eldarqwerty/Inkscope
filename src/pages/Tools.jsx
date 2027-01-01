import { useEffect, useRef, useState } from 'react';
import { MAX_PAGES, preparePdf, unwrap } from '../lib/prepare.js';
import { closeReader, readPhoto } from '../lib/readPhoto.js';
import { useStack } from '../lib/useStack.js';
import { reducedMotion } from '../lib/motion.js';
import { diffText } from '../lib/text.js';
import { Link, useRouter } from '../lib/router.jsx';
import { useLabels } from '../lib/labels.js';
import { useI18n } from '../i18n.jsx';
import { englishDrafts, templates } from '../lib/templates.js';
import { DocumentEditor } from '../components/DocumentEditor.jsx';
import LawChip from '../components/LawChip.jsx';
import { leaseBlocks } from '../../shared/lease.js';
import { TEXT_LIMIT } from '../../shared/evidence.js';
import { checkTerms, costTotal, changedAmounts } from '../../shared/rules.js';

const ARTICLES = { work:'28, 33, 68, 88, 113', services:'683, 685, 686', freelance:'616, 620, 623', sale:'406, 407', receipt:'715, 716, 722' };

export function Arrow() {
  return <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const clean = title => title.replace(/\s*[№]?\s*(No\.)?\s*\[[^\]]+\]/, '');

/** The document with its gaps. What has been typed is marked, what is missing stays an empty line. */
function Sheet({ source, fields = {}, active, lang }) {
  const [title, ...rest] = source.split('\n');
  const parts = rest.join('\n').trim().split(/\[([^\]]+)\]/);
  return <div className="sheet" lang={lang}>
    <b className="sheet-title">{clean(title)}</b>
    <div>{parts.map((part, i) => i % 2 === 0 ? part
      : fields[part]?.trim() ? <mark key={i} className={active === part ? 'is-now' : undefined}>{fields[part]}</mark>
        : <span key={i} className={`gap${active === part ? ' is-now' : ''}`}>{part}</span>)}</div>
  </div>;
}

const wide = window.matchMedia('(min-width: 841px)');

/** The stack of paper from the home page, with the chosen template on top. */
function Pile({ rows, seen, sourceOf, onOpen }) {
  const l = useLabels();
  const { lang } = useI18n();
  const ref = useRef(null);
  const index = rows.findIndex(([k]) => k === seen);
  const view = useStack(ref, index);
  return <div className="pile" aria-hidden="true">
    <div className="hd-stack" ref={ref} data-view={view}>
      {rows.map(([k, name], i) => {
        const [title, , ...body] = sourceOf(k).split('\n').filter(line => line.trim());
        const parts = body.join('\n').split(/\[([^\]]+)\]/);
        const fields = (sourceOf(k).match(/\[[^\]]+\]/g) || []).length;
        return <div className="hd-sheet" key={k} aria-hidden={i !== index}>
          <article className="hd-paper" lang={lang === 'en' ? 'en' : 'ru'}>
            <h2>{clean(title)}</h2>
            <div className="hd-bars"><i /><i /></div>
            <p className="hd-excerpt">{parts.map((part, j) => j % 2 ? <mark key={j}>{part}</mark> : part)}</p>
            <div className="hd-bars"><i /><i /></div>
          </article>
          <button type="button" tabIndex={-1} className="hd-note" onClick={() => onOpen(k)}>
            <span className="hd-risk">{name}</span>
            <span className="hd-bottom"><span>{fields ? `${l('', 'Полей', 'Fields', 'Өріс')}: ${fields}` : l('', 'Можно заполнить с ИИ', 'AI can fill it in', 'ЖИ толтыра алады')}</span>
              <span>{l('', 'Заполнить', 'Fill in', 'Толтыру')} <Arrow /></span></span>
          </button>
        </div>;
      })}
    </div>
  </div>;
}

export function Templates() {
  const l = useLabels();
  const { lang, t } = useI18n();
  const [type, choose] = useState('');
  const [fields, fill] = useState({});
  const [draft, edit] = useState(null);
  const [active, setActive] = useState('');
  const [seen, look] = useState('rent');
  const { navigate } = useRouter();
  const [large, setLarge] = useState(wide.matches);
  useEffect(() => {
    const change = () => setLarge(wide.matches);
    wide.addEventListener('change', change);
    return () => wide.removeEventListener('change', change);
  }, []);
  const open = k => {
    if (k === 'rent') return navigate('/create');
    choose(k); fill({}); setActive(''); window.scrollTo(0,0);
  };
  const label = k => templates[k][{ru:0,en:1,kk:2}[lang]];
  const sourceOf = k => (lang === 'en' ? englishDrafts[k] : templates[k]?.[3]) || '';
  const source = sourceOf(type);
  const keys = [...source.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]);
  const text = source.replace(/\[([^\]]+)\]/g, (m,k) => fields[k]?.trim() || m);
  const about = {
    rent: l('', 'Снять или сдать квартиру. Можно заполнить с ИИ', 'Rent or let an apartment. AI can fill it in', 'Пәтер жалға алу немесе беру. ЖИ толтыра алады'),
    work: l('', 'Выйти на работу официально', 'Start a job officially', 'Жұмысқа ресми шығу'),
    services: l('', 'Ремонт, репетитор, съёмка', 'Repairs, tutoring, photography', 'Жөндеу, репетитор, түсірілім'),
    sale: l('', 'Телефон, ноутбук, мебель с рук', 'A used phone, laptop or furniture', 'Қолдан телефон, ноутбук, жиһаз'),
    freelance: l('', 'Сайт, дизайн или видео на заказ', 'A website, design or video to order', 'Тапсырыспен сайт, дизайн немесе видео'),
    receipt: l('', 'Дать или взять деньги в долг', 'Lend or borrow money', 'Қарызға ақша беру немесе алу'),
  };
  const lease = leaseBlocks({}, lang).map(block => block.text).filter(Boolean).join('\n\n').replace(/_{5,}/g, '__________');
  const rows = [['rent', l('', 'Наём квартиры','Apartment lease','Пәтер жалдау')], ...Object.keys(templates).map(k => [k, label(k)])];
  const inside = (k, title) => <>
    <span className="shelf-name">{title}<small>{about[k]}</small></span><Arrow />
  </>;
  const watch = k => ({ onPointerEnter: () => look(k), onFocus: () => look(k), className: `shelf-row${seen === k ? ' is-seen' : ''}` });

  if (draft) return <main className="page creator"><div className="wrap suite"><DocumentEditor initial={draft} onBack={() => edit(null)} /></div></main>;
  if (!type) return <main className="page"><div className="wrap suite">
    <header className="page-head"><h1 className="h1">{l('templates')}</h1><p className="lead">{l('draft')}</p></header>
    <div className="shelf">
      <ul className="shelf-list">{rows.map(([k, title]) => <li key={k}>
        {k === 'rent' ? <Link to="/create" {...watch(k)}>{inside(k, title)}</Link>
          : <button type="button" {...watch(k)} onClick={() => open(k)}>{inside(k, title)}</button>}
      </li>)}</ul>
      {large && <Pile rows={rows} seen={seen} sourceOf={k => k === 'rent' ? lease : sourceOf(k)} onOpen={open} />}
    </div>
  </div></main>;

  const filled = keys.filter(k => fields[k]?.trim()).length;
  return <main className="page"><div className="wrap suite">
    <header className="page-head">
      <button type="button" className="backlink" onClick={() => choose('')}>← {l('templates')}</button>
      <h1 className="h1">{label(type)}</h1>
      <p className="lead">{l('draft')}</p>
    </header>
    <div className="workspace">
      <form className="fields" autoComplete="off" onSubmit={e => { e.preventDefault(); edit(text); window.scrollTo(0,0); }}>
        {keys.map(k => <label className="field" key={k}>{k}
          <input value={fields[k] || ''} onFocus={() => setActive(k)} onBlur={() => setActive('')} onChange={e => fill({...fields,[k]:e.target.value})} />
        </label>)}
        <button className="btn btn-ink btn-lg">{t('nav.create')} <Arrow /></button>
        <p className="field-note">{l('', 'Пустые поля останутся в тексте, их можно вписать позже. Для самостоятельной сверки:', 'Empty fields stay in the text and can be filled in later. Suggested reading:', 'Бос өрістер мәтінде қалады, кейін толтыруға болады. Өзіңіз тексеру үшін:')} <a target="_blank" rel="noreferrer" href={`https://adilet.zan.kz/${lang === 'kk' ? 'kaz' : 'rus'}/docs/${type === 'work' ? 'K1500000414' : 'K990000409_'}`}>{type === 'work' ? l('', 'ТК РК','Labour Code','ҚР ЕК') : l('','ГК РК','Civil Code','ҚР АК')}, {l('', 'ст.', 'art.', 'бап')} {ARTICLES[type]} ↗</a></p>
      </form>
      <aside className="workspace-view">
        <p className="workspace-count">{l('', 'Заполнено', 'Filled in', 'Толтырылды')} {filled} / {keys.length}</p>
        <Sheet source={source} fields={fields} active={active} lang={lang === 'en' ? 'en' : 'ru'} />
      </aside>
    </div>
  </div></main>;
}

export function RuleChecks({ text, showEmpty = false }) {
  const matches = checkTerms(text);
  const l = useLabels();
  if (!matches.length && !showEmpty) return null;
  return <section className="rules">
    <h2 className="h3">{l('', 'Проверка по правилам РК','Kazakhstan rules','ҚР ережелері бойынша тексеру')}</h2>
    <p className="field-note">{l('', 'Сверь контекст и исключения.', 'Verify context and exceptions.', 'Мәнмәтін мен ерекшеліктерді тексеріңіз.')} {l('', 'Три локальных правила для трудовых договоров на русском и английском: рабочая неделя, отпуск и испытательный срок. Текст для этой проверки остаётся в браузере.', 'Three rules for English and Russian employment contracts check workweek, leave and probation. This check runs in your browser.', 'Үш ереже орыс және ағылшын тілдеріндегі еңбек шарттарында жұмыс аптасын, демалыс пен сынақ мерзімін тексереді. Тексеру браузерде орындалады.')}</p>
    {!matches.length && <p className="small">{l('', 'Совпадений с правилами нет. Нужна полная проверка договора.', 'No rule matched. The contract still needs a full review.', 'Ережелерге сәйкестік табылмады. Шартты толық тексеру қажет.')}</p>}
    {matches.map(({id,quote}) => <div key={id}><q>{quote}</q><LawChip id={id} showRule /></div>)}
  </section>;
}

export function Costs() {
  const l = useLabels();
  const [values, set] = useState(['','','','','']);
  const labels = [
    l('', 'Разовые комиссии','One-time fees','Бір реттік комиссия'),
    l('', 'Невозвратная часть депозита','Deposit withheld','Қайтарылмайтын депозит'),
    l('', 'Сумма просрочки','Overdue balance','Мерзімі өткен сома'),
    l('', 'Пеня за день','Daily penalty','Күндік өсімпұл'),
    l('', 'Дни просрочки','Days late','Кешіккен күндер'),
  ];
  const valid = values.every((v,i) => !v || (i === 3 ? /^\d{1,3}([.,]\d{1,6})?$/.test(v) : /^\d{1,10}$/.test(v)) && Number(v.replace(',','.')) <= [1e10,1e10,1e10,100,3650][i]);
  const numbers = values.map(v => Number(v.replace(',','.')));
  const {penalty,total} = costTotal(...numbers);
  const money = n => n.toLocaleString('ru-RU')+' ₸';
  const units = ['₸','₸','₸','%', l('', 'дн.', 'days', 'күн')];
  return <section className="calc">
    <div className="calc-head">
      <h2 className="h2-tool">{l('costs')}</h2>
      <button type="button" className="textbtn" onClick={() => set(['12500','100000','300000','0.5','10'])}>{l('','Показать на примере','Show an example','Мысал көрсету')}</button>
    </div>
    <div className="calc-body">
      <div className="calc-rows">{labels.map((label,i) => <label key={label}><span>{label}</span>
        <span className="calc-input"><input inputMode={i===3?'decimal':'numeric'} placeholder="0" value={values[i]} onChange={e=>set(values.map((v,j)=>j===i?e.target.value:v))} /><i>{units[i]}</i></span>
      </label>)}</div>
      <div className="calc-sum" aria-live="polite">
        {valid ? <>
          <dl>
            <div><dt>{l('', 'Комиссии', 'Fees', 'Комиссия')}</dt><dd>{money(numbers[0])}</dd></div>
            <div><dt>{l('', 'Депозит', 'Deposit', 'Депозит')}</dt><dd>{money(numbers[1])}</dd></div>
            <div><dt>{l('', 'Пеня', 'Penalty', 'Өсімпұл')}{penalty > 0 && <small>{money(numbers[2])} × {numbers[3].toLocaleString('ru-RU')}% × {numbers[4]}</small>}</dt><dd>{money(penalty)}</dd></div>
          </dl>
          <p className="calc-total"><span>{l('', 'Всего потеряешь', 'You lose in total', 'Жалпы шығын')}</span><strong>{money(total)}</strong></p>
        </> : <p role="alert">{l('','Проверь суммы, ставку (0–100%) и дни (0–3650).','Check whole amounts, rate (0–100%) and days (0–3650).','Соманы, мөлшерлемені (0–100%) және күндерді (0–3650) тексеріңіз.')}</p>}
      </div>
    </div>
    <p className="field-note">{l('', 'Введи суммы из договора. Это сценарий без учёта законных ограничений, не прогноз и не сумма долга.','Enter amounts from your document. This scenario ignores legal caps and is not a debt estimate.','Шарттағы сомаларды енгізіңіз. Бұл есеп заңды шектерді ескермейді және қарызды көрсетпейді.')}</p>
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

const SAMPLE = {
  ru: ['Оклад 150 000 тенге. Рабочая неделя 40 часов. Отпуск 24 календарных дня.', 'Оклад 155 000 тенге. Рабочая неделя 45 часов. Отпуск 24 календарных дня.'],
  en: ['The salary is 150,000 KZT. The working week is 40 hours. Annual leave is 24 calendar days.', 'The salary is 155,000 KZT. The working week is 45 hours. Annual leave is 24 calendar days.'],
  kk: ['Жалақы 150 000 теңге. Жұмыс аптасы 40 сағат. Демалыс 24 күнтізбелік күн.', 'Жалақы 155 000 теңге. Жұмыс аптасы 45 сағат. Демалыс 24 күнтізбелік күн.'],
};

/** The text of a PDF, photos or a TXT file. Everything is read here and goes nowhere. */
async function readFiles(files, lang, onPage) {
  const as = text => text;
  const pages = [];
  let photo = false;
  let lost = 0;
  const see = async image => {
    onPage(pages.length + lost + 1);
    const { text, ok } = await readPhoto(image, lang, as);
    if (ok) { pages.push(unwrap(text).replace(/^(\d{1,2}), /gm, '$1. ')); photo = true; } else lost++;
  };
  try {
    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) throw Error('size');
      if (/^text\//.test(file.type) || /\.txt$/i.test(file.name)) pages.push(await file.text());
      else if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        const out = await preparePdf(file, MAX_PAGES, as);
        if (out.text) pages.push(unwrap(out.text));
        else {
          if (out.pages > MAX_PAGES) throw Error('pages');
          for (const image of out.images) await see(image);
        }
      } else await see(file);
    }
  } finally { closeReader(); }
  return { text: pages.join('\n\n').trim(), photo, lost };
}

export function Compare() {
  const l = useLabels();
  const { lang } = useI18n();
  const [v,set] = useState(['','']);
  const [diff, show] = useState(null);
  const result = useRef(null);
  const [reading, setReading] = useState(null);
  const [notes, setNotes] = useState([{}, {}]);
  const [drag, setDrag] = useState(-1);
  const note = (i, value) => setNotes(old => old.map((x, j) => j === i ? value : x));
  async function load(i, list) {
    const files = [...list || []].slice(0, MAX_PAGES);
    if (!files.length || reading) return;
    setReading({ i, page: 0 });
    show(null);
    try {
      const { text, photo, lost } = await readFiles(files, lang, page => setReading({ i, page }));
      // Pages photographed one by one add up, anything else replaces the text.
      if (text) set(old => old.map((x, j) => j !== i ? x : photo && notes[i].photo && x ? `${x}\n\n${text}` : text));
      note(i, { photo: photo || Boolean(lost && notes[i].photo), lost, empty: !text && !lost });
    } catch { note(i, { failed: true }); }
    setReading(null);
  }
  const names = [l('','Было','Before','Бұрын'),l('','Стало','After','Кейін')];
  const change = (i,value) => {set(v.map((t,k)=>k===i?value:t));show(null);};
  const compare = texts => {
    show(texts.some(x=>x.length>TEXT_LIMIT) ? false : diffText(...texts,{maxEditLength:4000,timeout:1500}) || false);
    requestAnimationFrame(() => result.current?.scrollIntoView({ block:'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' }));
  };
  const empty = v.every(x => !x);
  return <main className="page"><div className="wrap suite">
    <header className="page-head"><h1 className="h1">{l('compare')}</h1>
      <p className="lead">{l('', 'Прислали новую версию договора? Загрузи обе и увидишь, что поменяли. Файлы и тексты остаются на этом устройстве.','Got a new version of a contract? Add both and see what changed. Files and texts stay on this device.','Шарттың жаңа нұсқасы келді ме? Екеуін де жүктеп, не өзгергенін көріңіз. Файлдар мен мәтіндер осы құрылғыда қалады.')}</p>
    </header>
    <section>
      <div className="versus">{names.map((name,i) => <div key={i} className={drag === i ? 'is-drag' : undefined}
        onDragOver={e => { e.preventDefault(); setDrag(i); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(-1); }}
        onDrop={e => { e.preventDefault(); setDrag(-1); load(i, e.dataTransfer.files); }}>
        <div className="versus-head"><label htmlFor={`version-${i}`}>{name}</label>
          <label className="filelink"><input type="file" className="sr" multiple disabled={Boolean(reading)} accept="image/*,.pdf,.txt,.heic,.heif,application/pdf,text/plain"
            onChange={e => { load(i, e.target.files); e.target.value = ''; }} />
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 11.5V2.8M5.5 6 9 2.5 12.5 6M2.8 11.5v2.2c0 .8.7 1.5 1.5 1.5h9.4c.8 0 1.5-.7 1.5-1.5v-2.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {l('', 'PDF или фото', 'PDF or photo', 'PDF немесе фото')}<span className="sr"> {name}</span></label>
        </div>
        <textarea id={`version-${i}`} value={v[i]} rows={10} readOnly={reading?.i === i} onChange={e => { change(i, e.target.value); if (!e.target.value) note(i, {}); }}
          placeholder={i ? l('', 'Вставь новую версию или перетащи сюда файл', 'Paste the new version or drop a file here', 'Жаңа нұсқаны қойыңыз немесе файлды осында сүйреңіз') : l('', 'Вставь старую версию или перетащи сюда файл', 'Paste the old version or drop a file here', 'Ескі нұсқаны қойыңыз немесе файлды осында сүйреңіз')} />
        <p className={`versus-note${notes[i].failed || notes[i].lost || notes[i].empty ? ' is-bad' : ''}`} role="status">{reading?.i === i
          ? reading.page ? `${l('', 'Читаем фото на этом устройстве, страница', 'Reading the photo on this device, page', 'Фотоны осы құрылғыда оқып жатырмыз, бет')} ${reading.page}…` : l('', 'Открываем файл…', 'Opening the file…', 'Файл ашылуда…')
          : notes[i].failed ? l('', 'Файл не открылся. Подойдут PDF, фото или TXT: до 20 МБ и 30 страниц.', 'The file did not open. Use a PDF, photos or TXT: up to 20 MB and 30 pages.', 'Файл ашылмады. PDF, фото немесе TXT: 20 МБ пен 30 бетке дейін.')
          : notes[i].lost ? `${l('', 'Не прочитались страницы', 'Pages that could not be read', 'Оқылмаған беттер')}: ${notes[i].lost}. ${l('', 'Сними их ещё раз: ровно и при ярком свете.', 'Take them again: straight and in bright light.', 'Оларды қайта түсіріңіз: түзу және жарық жерде.')}`
          : notes[i].empty ? l('', 'В файле нет текста.', 'There is no text in the file.', 'Файлда мәтін жоқ.')
          : notes[i].photo ? l('', 'Прочитано с фото. Буквы могли распознаться неверно, сверь с оригиналом.', 'Read from a photo. Some letters may be wrong, check the original.', 'Фотодан оқылды. Кейбір әріп қате болуы мүмкін, түпнұсқамен салыстырыңыз.') : ''}</p>
      </div>)}</div>
      <div className="actions versus-go">
        <button className="btn btn-ink btn-lg" disabled={Boolean(reading)} onClick={() => {
          const gap = v.findIndex(x => !x.trim());
          if (gap < 0) compare(v); else document.getElementById(`version-${gap}`).focus();
        }}>{l('','Сравнить','Compare','Салыстыру')}</button>
        {empty ? <button type="button" className="textbtn" onClick={() => { set(SAMPLE[lang]); setNotes([{}, {}]); compare(SAMPLE[lang]); }}>{l('','Показать на примере','Show an example','Мысал көрсету')}</button>
          : <button type="button" className="textbtn" onClick={()=>{set(['','']);setNotes([{}, {}]);show(null);}}>{l('','Очистить','Clear','Тазалау')}</button>}
      </div>
    </section>
    <div ref={result} className="versus-result">
      {diff===false && <p role="alert" className="field-error">{l('', 'Слишком много различий или больше 90 000 символов. Сравни по разделам.','Too many edits or over 90,000 characters. Compare smaller sections.','Өзгерістер тым көп немесе 90 000 таңбадан асты. Бөліктермен салыстырыңыз.')}</p>}
      {diff && (v[0]===v[1] ? <p className="versus-same">{l('','Тексты совпадают','Texts match','Мәтіндер бірдей')}</p> : <>
        <div className="calc-head"><h2 className="h2-tool">{l('', 'Что поменяли', 'What changed', 'Не өзгерді')}</h2>
          <p className="legend"><del>{l('', 'убрали', 'removed', 'алынды')}</del> <ins>{l('', 'добавили', 'added', 'қосылды')}</ins></p></div>
        <div className="sheet diff">{diff.map((part,i)=>part.added?<ins key={i}>{part.value}</ins>:part.removed?<del key={i}>{part.value}</del>:part.value)}</div>
        <Amounts versions={v} names={names} />
      </>)}
      {diff && <RuleChecks text={v[1]} />}
    </div>
    <Costs />
  </div></main>;
}
