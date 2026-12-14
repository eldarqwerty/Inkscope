import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n.jsx';
import { extractLease, STATIC } from '../lib/api.js';
import { leaseDocument, leaseReady, leaseLaws } from '../../shared/lease.js';
import LeasePreview from '../components/LeasePreview.jsx';
import LawChip from '../components/LawChip.jsx';
import '../styles/create.css';

const copy = {
  ru: {
    preview: 'Предпросмотр', completed: 'Заполнено', close: 'Закрыть',
    title: 'Договор найма жилья', intro: 'Квартира в Казахстане · Документ на русском языке',
    request: 'Опиши условия аренды', example: 'Заполнить пример', extract: 'Перенести в форму',
    hint: 'Аренда 230 000 ₸ в месяц, без залога, с 01.02.2027 по 31.12.2027. Оплата до 5 числа. Коммунальные включены, можно с кошкой.',
    privacy: 'По кнопке «Перенести в форму» описание получит Google Gemini. Не указывай здесь личные данные. Можно сразу заполнить форму без ИИ.',
    terms: 'Условия договора', rent: 'В месяц, ₸', deposit: 'Депозит, ₸ (0 — без него)', day: 'День оплаты (1–28)', start: 'Начало', end: 'Окончание',
    utilities: 'Коммунальные услуги', included: 'Включены', separate: 'Отдельно по счетам',
    pets: 'Домашние животные', yes: 'Разрешены', no: 'Запрещены', skip: 'Не упоминать',
    details: 'Данные сторон и особые условия', local: 'Эти поля остаются в браузере. Имена и адрес можно вписать от руки после печати.',
    owner: 'Наймодатель', tenant: 'Наниматель', address: 'Полный адрес квартиры', extra: 'Дополнительные условия (дословно)',
    error: 'Не удалось разобрать запрос. Заполни поля вручную.', review: 'Сверь поля с запросом. Остальные пожелания внеси в дополнительные условия.',
    invalid: 'Окончание должно быть позже начала.', law: 'Статьи ГК РК в основе шаблона', build: 'Составить договор',
    notice: 'Это проект договора. Проверь условия шаблона, включая порядок оплаты и возврат депозита за 7 дней. Дополнения не проверяются автоматически. Перед подписанием уточни требования к регистрации и обратись к юристу.',
    draft: 'Редактируемый проект', edit: 'Вернуться к форме', warn: 'При повторном составлении правки в тексте заменятся. Продолжить?', print: 'Печать / PDF', save: 'Скачать TXT',
  },
  en: {
    preview: 'Live preview', completed: 'Completed', close: 'Close',
    title: 'Residential lease', intro: 'Apartment in Kazakhstan · Document in Russian',
    request: 'Describe your lease', example: 'Fill example', extract: 'Fill from description',
    hint: '230,000 KZT monthly, no deposit, 1 February to 31 December 2027. Pay by day 5. Utilities included, cats allowed.',
    privacy: 'Filling from a description sends it to Google Gemini. Omit personal data or fill out the form manually.',
    terms: 'Lease terms', rent: 'Monthly rent, ₸', deposit: 'Deposit, ₸ (0 for none)', day: 'Payment day (1–28)', start: 'Start', end: 'End',
    utilities: 'Utilities', included: 'Included', separate: 'Billed separately', pets: 'Pets', yes: 'Allowed', no: 'Prohibited', skip: 'Omit',
    details: 'Parties and custom terms', local: 'These fields stay in the browser. You can add names and address by hand after printing.',
    owner: 'Landlord', tenant: 'Tenant', address: 'Full apartment address', extra: 'Additional terms (verbatim)',
    error: 'Could not extract terms. Fill in the fields manually.', review: 'Check the extracted fields. Enter any other requests under additional terms.',
    invalid: 'End must be later than start.', law: 'Civil Code provisions used in this template', build: 'Create lease',
    notice: 'Draft only. Review payment terms and the proposed seven-day deposit return. Custom terms are not checked. Confirm registration requirements and consult a lawyer before signing.',
    draft: 'Editable draft', edit: 'Back to form', warn: 'Regenerating replaces your text edits. Continue?', print: 'Print / PDF', save: 'Download TXT',
  },
  kk: {
    preview: 'Алдын ала қарау', completed: 'Толтырылды', close: 'Жабу',
    title: 'Тұрғын үйді жалдау шарты', intro: 'Қазақстандағы пәтер · Құжат орыс тілінде',
    request: 'Жалдау шарттарын сипаттаңыз', example: 'Мысалды толтыру', extract: 'Нысанға енгізу',
    hint: 'Айына 230 000 ₸, депозитсіз, 01.02.2027 бастап 31.12.2027 дейін. Төлем айдың 5-іне дейін. Коммуналдық қызметтер кіреді, мысыққа рұқсат.',
    privacy: 'Нысанға енгізу үшін сипаттама Google Gemini-ге жіберіледі. Жеке деректерді жазбаңыз. Нысанды қолмен де толтыруға болады.',
    terms: 'Шарт талаптары', rent: 'Айына, ₸', deposit: 'Депозит, ₸ (жоқ болса 0)', day: 'Төлем күні (1–28)', start: 'Басталуы', end: 'Аяқталуы',
    utilities: 'Коммуналдық қызметтер', included: 'Ақыға кіреді', separate: 'Бөлек төленеді', pets: 'Үй жануарлары', yes: 'Рұқсат', no: 'Тыйым салынады', skip: 'Көрсетпеу',
    details: 'Тараптар және қосымша талаптар', local: 'Бұл өрістер браузерде қалады. Аты-жөн мен мекенжайды басып шығарған соң қолмен толтыруға болады.',
    owner: 'Жалға беруші', tenant: 'Жалға алушы', address: 'Пәтердің толық мекенжайы', extra: 'Қосымша талаптар (өзгеріссіз)',
    error: 'Сұрау өңделмеді. Өрістерді қолмен толтырыңыз.', review: 'Өрістерді тексеріңіз. Басқа тілектерді қосымша талаптарға енгізіңіз.',
    invalid: 'Аяқталу күні басталу күнінен кейін болуы керек.', law: 'Үлгіге негіз болған ҚР АК баптары', build: 'Шарт жасау',
    notice: 'Бұл шарт жобасы. Төлем тәртібін және депозитті 7 күнде қайтару талабын тексеріңіз. Қосымшалар автоматты түрде тексерілмейді. Қол қоймас бұрын тіркеу талаптарын нақтылап, заңгермен кеңесіңіз.',
    draft: 'Өңделетін жоба', edit: 'Нысанға оралу', warn: 'Қайта жасау мәтіндегі түзетулерді ауыстырады. Жалғастыру керек пе?', print: 'Басып шығару / PDF', save: 'TXT жүктеу',
  },
};

const demo = { rent: '230000', deposit: '0', start: '2027-02-01', end: '2027-12-31', day: '5', utilities: 'included', pets: 'yes' };

function save(text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }));
  a.download = 'inkscope-lease.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export default function Create() {
  const { lang } = useI18n();
  const c = copy[lang];
  const [description, describe] = useState('');
  const [terms, change] = useState({});
  const [personal, update] = useState({});
  const [status, setStatus] = useState('');
  const [active, setActive] = useState('');
  const [draft, edit] = useState(null);
  const original = useRef('');
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const busy = status === 'busy';
  const invalid = terms.end && terms.start && terms.end <= terms.start;
  const bind = (key, local = false) => ({
    onFocus: () => setActive(key),
    name: key, value: (local ? personal : terms)[key] || '',
    onChange: e => (local ? update : change)({ ...(local ? personal : terms), [key]: e.target.value }),
  });

  async function parse() {
    controller.current = new AbortController();
    setActive('');
    setStatus('busy');
    try {
      const data = await extractLease(description, controller.current.signal);
      if (!Object.keys(data).length) throw new Error();
      change(data);
      setStatus('review');
    } catch { setStatus('error'); }
  }

  function generate(e) {
    e.preventDefault();
    if (!leaseReady(terms)) return;
    original.current = leaseDocument({ ...terms, ...personal });
    edit(original.current);
    window.scrollTo(0, 0);
  }

  return <main className="page creator">
    <div className="wrap">
      <header className="page-head">
        <p className="kicker">Inkscope Pro · Beta</p>
        <h1 className="h1">{c.title}</h1>
        <p className="lead">{c.intro}</p>
      </header>
      {draft === null ? <form className="lease-grid" onSubmit={generate} autoComplete="off">
        <fieldset disabled={busy} className="lease-form card">
          <div className="lease-row"><h2 className="h3">{STATIC ? c.terms : c.request}</h2>
            <button className="textbtn" type="button" onClick={() => { setActive(''); change(demo); describe(c.hint); setStatus('review'); }}>{c.example} ↗</button>
          </div>
          {!STATIC && <>
            <textarea aria-label={c.request} placeholder={c.hint} rows={4} maxLength={1500} value={description} onChange={e => {describe(e.target.value); setStatus('');}} />
            <p className="small muted">{c.privacy}</p>
            <button className="btn btn-ink" type="button" disabled={!description.trim()} onClick={parse}>{busy ? '…' : c.extract}</button>
            <h2 className="h3">{c.terms}</h2>
          </>}
          {status && !busy && <p role="status" className="small">{c[status]}</p>}
          <div className="lease-fields">
            {['rent','deposit','start','end','day'].map(k => <label key={k}>{c[k]}
              {['start','end'].includes(k) ? <input required type="date" {...bind(k)} /> :
                <input required inputMode="numeric" pattern={k === 'day' ? '([1-9]|1[0-9]|2[0-8])' : k === 'rent' ? '[1-9][0-9]{0,9}' : '(0|[1-9][0-9]{0,9})'} {...bind(k)} />}
            </label>)}
            {['utilities','pets'].map(k => <label key={k}>{c[k]}
              <select required={k === 'utilities'} {...bind(k)}>
                <option value="">{k === 'pets' ? c.skip : '—'}</option>
                {(k === 'pets' ? ['yes','no'] : ['included','separate']).map(v => <option key={v} value={v}>{c[v]}</option>)}
              </select>
            </label>)}
          </div>
          {invalid && <p className="error" role="alert">{c.invalid}</p>}
          <h2 className="h3">{c.details}</h2>
          <p className="small muted">{c.local}</p>
          <div className="lease-fields">{['owner','tenant'].map(k => <label key={k}>{c[k]}<input {...bind(k,true)} /></label>)}</div>
          <label>{c.address}<input {...bind('address',true)} /></label>
          <label>{c.extra}<textarea rows={3} {...bind('extra',true)} /></label>
          <details className="lease-law">
            <summary>{c.law}</summary>
            {leaseLaws.map(id => <LawChip key={id} id={id} showRule />)}
          </details>
          <p className="small muted">{c.notice}</p>
          <button type="submit" className="btn btn-ink btn-lg">{c.build} →</button>
        </fieldset>
        <LeasePreview values={{ ...terms, ...personal }} active={active} labels={c} />
      </form> : <section className="lease-editor">
        <div className="lease-row">
          <button className="textbtn" onClick={() => { if (original.current === draft || window.confirm(c.warn)) edit(null); }}>← {c.edit}</button>
          <button className="btn btn-ghost" disabled={!draft.trim()} onClick={() => save(draft)}>{c.save} ↓</button>
          <button className="btn btn-ink" disabled={!draft.trim()} onClick={() => window.print()}>{c.print}</button>
        </div>
        <p className="small">{c.notice}</p>
        <textarea lang="ru" aria-label={c.draft} value={draft} onChange={e => edit(e.target.value)} />
        <div className="lease-print" lang="ru">{draft}</div>
      </section>}
    </div>
  </main>;
}
