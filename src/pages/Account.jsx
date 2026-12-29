import { prices } from '../../shared/plans.js';
import { useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';
import { useLabels } from '../lib/labels.js';
import { loadHistory, clearHistory, removeFromHistory } from '../lib/history.js';
import { configured, authClient, accountRequest, useAccount, localUsage, savedDrafts, storeDrafts, fullName, savedPerson, storePerson } from '../lib/profile.js';
import { loginName } from '../../shared/login.js';
import { Arrow } from './Tools.jsx';
import Results from './Results.jsx';
import { DocumentEditor } from '../components/DocumentEditor.jsx';

const metrics = ['scans','drafts','questions'];

function FounderBadge() {
  const l = useLabels();
  return <div className="founder">
    <strong>Founder · ∞</strong>
    <span>{l('', 'Безлимитные проверки, вопросы и заполнение с ИИ', 'Unlimited checks, questions and AI form fills', 'Шектеусіз тексерулер, сұрақтар және ЖИ арқылы толтыру')}</span>
  </div>;
}

export function Pricing() {
  const l = useLabels();
  const { lang, t } = useI18n();
  const { profile, set, notify, message } = useAccount();
  const dialog = useRef(null);
  const [selected, select] = useState(null);
  const [teams, setTeams] = useState(false);
  const [volume, setVolume] = useState(1);
  const copy = (en, ru, kk) => ({ en, ru, kk })[lang];
  const money = n => n.toLocaleString('ru-RU') + ' ₸';
  const checks = copy('checks', 'проверок', 'тексеру');
  const cards = teams ? [
    {
      id: 'business', title: 'Business', price: money(prices.business), unit: l('month'),
      buyer: copy('For rental agencies reviewing leases across a portfolio.', 'Агентствам, которые регулярно проверяют договоры найма.', 'Бірнеше пәтердің жалдау шарттарын тексеретін агенттіктерге.'),
      features: [`300 ${checks}`, copy('100 AI form fills', '100 заполнений с ИИ', 'ЖИ көмегімен 100 рет толтыру'), copy('500 follow-up questions', '500 вопросов по договорам', 'Шарттар бойынша 500 сұрақ')],
    },
    {
      id: 'campus', title: copy('University pilot', 'Пилот для вузов', 'ЖОО-ға арналған пилот'), price: copy('By agreement', 'По запросу', 'Келісім бойынша'), unit: copy('per cohort', 'за группу', 'бір топқа'),
      buyer: copy('For career centres teaching students to review their first job offer.', 'Карьерным центрам, которые учат студентов проверять первый трудовой договор.', 'Студенттерге алғашқы еңбек шартын тексеруді үйрететін мансап орталықтарына.'),
      features: [copy('One workshop for 20 students', 'Занятие для 20 студентов', '20 студентке арналған сабақ'), copy('Two fictional contracts per student', 'Два учебных договора на студента', 'Әр студентке екі оқу шарты'), copy('Compare accuracy and time with and without the tool', 'Сравнение точности и времени с сервисом и без него', 'Сервиспен және өз бетінше тексеру дәлдігі мен уақытын салыстыру')],
      link: '/scan?sample=job', action: copy('Try the exercise', 'Открыть задание', 'Тапсырманы ашу'),
    },
  ] : [
    {
      id: 'free', title: copy('Free beta', 'Бесплатная бета', 'Тегін бета'), price: money(0), unit: copy('today', 'сейчас', 'қазір'),
      buyer: copy('Need one contract? Fill out a template and download it for free.', 'Нужен один договор? Заполни шаблон и скачай его бесплатно.', 'Бір шарт керек пе? Үлгіні толтырып, тегін жүктеп алыңыз.'),
      features: [copy('Six editable templates', 'Шесть шаблонов для редактирования', 'Өңдеуге болатын алты үлгі'), copy('Word, PDF and TXT export', 'Скачивание в Word, PDF и TXT', 'Word, PDF және TXT форматтары'), copy('No subscription required', 'Без подписки', 'Жазылым қажет емес')],
      link: '/templates', action: copy('Create for free', 'Создать бесплатно', 'Тегін жасау'),
    },
    {
      id: 'single', title: copy('One-time AI', 'Разово с ИИ', 'ЖИ-ді бір рет қолдану'), price: money(prices.single), unit: copy('per use', 'за раз', 'бір ретке'),
      buyer: copy('Choose one AI service for a single contract.', 'Выбери одну услугу для одного договора.', 'Бір шарт үшін бір қызметті таңдаңыз.'),
      features: [copy('One contract review', 'Одна проверка договора', 'Бір шартты тексеру'), copy('Or one AI-assisted lease draft', 'Или одно заполнение договора найма с ИИ', 'Немесе ЖИ арқылы бір жалдау шартын толтыру'), copy('No renewal', 'Без автопродления', 'Автоматты ұзартусыз')],
    },
    {
      id: 'pro', title: 'Pro', price: money(prices.pro), unit: l('month'),
      buyer: copy('For independent rental agents handling several leases each week.', 'Частным риелторам, которые проверяют несколько договоров в неделю.', 'Апта сайын бірнеше жалдау шартын тексеретін жеке риелторларға.'),
      features: [`50 ${checks}`, copy('20 AI form fills', '20 заполнений с ИИ', 'ЖИ көмегімен 20 рет толтыру'), copy('100 follow-up questions', '100 вопросов по договорам', 'Шарттар бойынша 100 сұрақ')],
    },
  ];
  const singleCost = volume * prices.single;
  const monthly = volume <= 50 ? 'pro' : 'business';
  const savings = singleCost - prices[monthly];

  function interest(plan) {
    if (!profile || profile.role === 'founder' || plan === 'free' || plan === 'campus') return null;
    const chosen = profile.interest === plan;
    return <button className="textbtn" onClick={async () => {
      try { set(await accountRequest('interest', chosen ? null : plan)); notify(''); }
      catch { notify('error'); }
    }}>{l(chosen ? 'cancelInterest' : 'interest')}</button>;
  }

  return <main className="page"><div className="wrap suite pricing">
    <header className="page-head"><h1 className="h1">{l('pricing')}</h1><p className="lead">{l('beta')}</p></header>
    {profile?.role === 'founder' && <FounderBadge />}
    <div className="seg audience" role="group" aria-label={l('pricing')}>
      {[copy('Individuals', 'Для себя', 'Жеке тұлғаларға'), copy('Organizations', 'Организациям', 'Ұйымдарға')].map((title, i) =>
        <button type="button" key={title} aria-pressed={teams === Boolean(i)} className={teams === Boolean(i) ? 'is-on' : ''} onClick={() => setTeams(Boolean(i))}>{title}</button>)}
    </div>
    <div className={`offers${teams ? ' is-two' : ''}`}>
      {cards.map(card => <section key={card.id} className={`offer is-${card.id}`}>
        <h2 className="h3">{card.title}</h2>
        <p>{card.buyer}</p>
        <div><strong className="price">{card.price}</strong> <span className="small">{card.unit}</span></div>
        <ul>{card.features.map(feature => <li key={feature}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="m3.5 9.5 3.6 3.6 7.4-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{feature}</li>)}</ul>
        <div className="offer-actions">
          {card.link ? <Link className="btn btn-ghost" to={card.link}>{card.action}</Link> :
            <button type="button" className={`btn ${card.id === 'pro' ? 'btn-ghost' : 'btn-marker'}`} aria-haspopup="dialog"
              onClick={() => { select(card); dialog.current.showModal(); }}>
              {copy('Try for free', 'Попробовать бесплатно', 'Тегін көру')}
            </button>}
          {interest(card.id)}
        </div>
      </section>)}
    </div>
    {message && <p role="alert">{l(message)}</p>}
    <dialog className="plan-preview" ref={dialog} aria-labelledby="plan-heading">
      <div className="panel">
        <div className="pair">
          <h2 className="h3" id="plan-heading">{selected?.title}</h2>
          <button type="button" className="iconbtn" aria-label={l('close')} onClick={() => dialog.current.close()}>×</button>
        </div>
        <div className="pair"><span>{copy('Proposed price after beta', 'Планируемая цена после беты', 'Бетадан кейінгі болжамды баға')}</span>
          <strong>{selected?.price} {selected?.unit}</strong></div>
        <div className="pair"><strong>{copy('Due today', 'К оплате сейчас', 'Қазір төленетін сома')}</strong><strong className="price">{money(0)}</strong></div>
        <p>{copy('Payments are disabled during beta. Try either service for free without starting a subscription.', 'В бете оплата отключена. Обе услуги доступны бесплатно без оформления подписки.', 'Бета кезінде төлем өшірілген. Екі қызметті де жазылымсыз тегін қолданып көріңіз.')}</p>
        <Link className="btn btn-marker" to="/create">{copy('Draft a lease with AI', 'Создать договор найма с ИИ', 'ЖИ арқылы жалдау шартын жасау')}</Link>
        <Link className="btn btn-ink" to="/scan">{t('nav.cta')}</Link>
      </div>
    </dialog>
    <section className="estimate-volume">
      <label className="field" htmlFor="volume">{copy('AI reviews per month', 'Проверок с ИИ в месяц', 'Айына ЖИ арқылы тексеру саны')}
        <input id="volume" type="number" min="1" max="300" value={volume} onChange={e => setVolume(e.target.value === '' ? '' : Math.min(300, Math.max(1, Math.round(Number(e.target.value)))))} />
      </label>
      <div aria-live="polite">{volume !== '' && <>
        <strong>{copy('Single checks', 'По одному', 'Жеке тексерулер')} · {money(singleCost)} &nbsp; / &nbsp; {monthly === 'pro' ? 'Pro' : 'Business'} · {money(prices[monthly])}</strong>
        <p>{savings > 0 ? copy('Monthly plan saves ', 'Экономия с подпиской — ', 'Жазылыммен үнемдеу — ') : copy('Single checks save ', 'Экономия без подписки — ', 'Жазылымсыз үнемдеу — ')}{money(Math.abs(savings))}</p>
      </>}</div>
      <p className="small muted">{copy('Estimate for 1–300 checks after beta. Pro covers up to 50 checks. Business covers up to 300.', 'Расчёт на 1–300 проверок после беты. Pro включает до 50 проверок, Business — до 300.', 'Бетадан кейінгі 1–300 тексеру есебі. Pro айына 50, Business 300 тексеруге дейін қамтиды.')}</p>
    </section>
  </div></main>;
}

export default function Account() {
  const { t, lang } = useI18n();
  const l = useLabels();
  const { navigate } = useRouter();
  const { user, profile, message, notify } = useAccount();
  const [drafts, update] = useState(savedDrafts);
  const [stats, setStats] = useState(localUsage);
  const [history, refresh] = useState(loadHistory);
  const [open, show] = useState(null);
  const [pending, wait] = useState(false);
  const login = user && loginName(user);
  const [editing, setEditing] = useState(null);
  const name = user && fullName(login);
  const usage = user ? profile?.usage || {} : stats;
  function clear() {
    refresh(clearHistory());
    localStorage.removeItem('inkscope.drafts');
    localStorage.removeItem('inkscope.usage');
    setStats(localUsage());
    update([]);
  }
  async function act(action) {
    if (action === 'delete' && !window.confirm(l('confirmDelete'))) return;
    notify(''); wait(true);
    try {
      if (action === 'delete') { await accountRequest('delete'); clear(); storePerson(login); }
      const { error } = await (await authClient()).signOut({scope:'local'});
      if (error) throw error;
      navigate('/login');
    } catch { notify('error'); wait(false); }
  }
  if (open) return <main className="page creator"><div className="wrap">{open.analysis
    ? <Results analysis={open.analysis} onBack={() => show(null)} />
    : <DocumentEditor initial={open.text} id={open.id} onBack={() => { update(savedDrafts()); show(null); }} />}</div></main>;
  const date = new Intl.DateTimeFormat({ ru:'ru-RU', en:'en-GB', kk:'kk-KZ' }[lang], { day:'numeric', month:'long' });
  const lists = [
    { title: l('files'), rows: drafts, to: '/create', action: t('nav.create'), empty: l('', 'Здесь появятся договоры, которые ты составишь и сохранишь.', 'Contracts you create and save will appear here.', 'Мұнда сіз жасап, сақтаған шарттар шығады.') },
    { title: t('scan.history'), rows: history, to: '/scan', action: t('nav.cta'), empty: l('', 'Здесь появятся отчёты, если включить сохранение на странице проверки.', 'Reports will appear here if you turn on saving on the check page.', 'Тексеру бетінде сақтауды қоссаңыз, есептер осында шығады.') },
  ];
  return <main className="page"><div className="wrap suite account">
    <header className="account-head">
      <div>
        <h1 className="h1">{user ? name || login : l('account')}</h1>
        {user && !editing && <p className="account-who">{name && <span>{login}</span>}
          <button type="button" className="quiet" onClick={() => setEditing(savedPerson(login))}>{name ? l('', 'Изменить имя', 'Change name', 'Атын өзгерту') : l('', 'Добавить имя и фамилию', 'Add your name', 'Аты-жөнін қосу')}</button></p>}
        {editing && <form className="account-name" onSubmit={e => { e.preventDefault(); storePerson(login, editing); setEditing(null); }}>
          {[['first', l('', 'Имя', 'First name', 'Аты'), 'given-name'], ['last', l('', 'Фамилия', 'Last name', 'Тегі'), 'family-name']].map(([key, title, auto], i) =>
            <label className="field" key={key}>{title}<input autoFocus={!i} autoComplete={auto} maxLength={60} value={editing[key]} onChange={e => setEditing({ ...editing, [key]: e.target.value })} /></label>)}
          <button className="btn btn-ink">{l('save')}</button>
        </form>}
        {!user && <p className="lead">{l('guestInfo')}</p>}
      </div>
      {user ? <button disabled={pending} className="btn btn-ghost" onClick={() => act('logout')}>{l('logout')}</button>
        : configured && <Link className="btn btn-ink btn-lg" to="/login">{l('signin')} <Arrow /></Link>}
    </header>
    {message && <p role="status" className="field-error">{l(message)}</p>}
    {profile?.role === 'founder' && <FounderBadge />}
    <section aria-label={l('stats')}>
      <dl className="counts">{metrics.map(k => <div key={k}><dt>{l(k)}</dt><dd>{usage[k] ?? (user && !profile ? '—' : 0)}{profile?.role === 'founder' && <small> / ∞</small>}</dd></div>)}</dl>
      <p className="field-note">{l('stats')}. {l('', 'Сейчас всё бесплатно.', 'Everything is free for now.', 'Қазір бәрі тегін.')} <Link to="/pricing">{l('pricing')}</Link></p>
    </section>
    {lists.map(({ title, rows, to, action, empty }, i) => <section key={i} className="archive">
      <div className="archive-head"><h2 className="h2-tool">{title}</h2><Link className="textbtn" to={to}>{action}</Link></div>
      {!rows.length ? <p className="muted">{empty}</p> : <ul>{rows.map(row => <li key={row.id}>
        <button type="button" className="archive-row" onClick={() => {show(row);window.scrollTo(0,0);}}>
          <span>{row.analysis?.summary.title || row.text?.split('\n')[0] || l('edit')}</span><time dateTime={row.createdAt}>{date.format(new Date(row.createdAt))}</time>
        </button>
        <button type="button" className="iconbtn" aria-label={l('remove')} onClick={() => {
          if (i) refresh(removeFromHistory(row.id));
          else {storeDrafts(rows.filter(d => d.id !== row.id)); update(savedDrafts());}
        }}>×</button>
      </li>)}</ul>}
    </section>)}
    <footer className="account-foot">
      <p className="field-note">{l('storeNote')}</p>
      <div className="actions">
        <button type="button" className="quiet" onClick={() => window.confirm(l('confirm')) && clear()}>{l('clear')}</button>
        {user && <button type="button" disabled={pending} className="quiet danger" onClick={() => act('delete')}>{l('deleteAccount')}</button>}
      </div>
    </footer>
  </div></main>;
}
