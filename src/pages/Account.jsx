import { prices } from '../../shared/plans.js';
import { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { openCheckout, paymentsEnabled } from '../lib/api.js';
import { useI18n } from '../i18n.jsx';
import { useLabels } from '../lib/labels.js';
import { loadHistory, clearHistory, removeFromHistory } from '../lib/history.js';
import { configured, authClient, accountRequest, localUsage, savedDrafts, storeDrafts } from '../lib/profile.js';
import Results from './Results.jsx';
import { DocumentEditor } from '../components/DocumentEditor.jsx';

function useAccount() {
  const [user, setUser] = useState(null);
  const [profile, set] = useState(null);
  const [message, notify] = useState('');
  useEffect(() => {
    if (!configured) return;
    let subscription, active = true;
    authClient().then(auth => {
      if (!active) return;
      subscription = auth.onAuthStateChange((_event, session) => {
        setUser(session?.user || null);
        set(null);
      }).data.subscription;
    }).catch(() => notify('error'));
    return () => { active = false; subscription?.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!user) return;
    let active = true;
    accountRequest('profile').then(p => { if (active) set(p); }).catch(() => notify('error'));
    return () => { active = false; };
  }, [user]);
  return { user, profile, set, message, notify };
}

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
  const [payOn, setPayOn] = useState(false);
  const [paying, setPaying] = useState(false);
  const outcome = new URLSearchParams(useRouter().search).get('pay');
  useEffect(() => { paymentsEnabled().then(setPayOn); }, []);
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
    {outcome === 'ok' && <p className="note-sample" role="status">{copy('Test payment finished. No money was charged.', 'Тестовая оплата завершена. Деньги не списаны.', 'Сынақ төлемі аяқталды. Ақша алынған жоқ.')}</p>}
    {outcome === 'fail' && <p className="note-sample" role="status">{copy('The test payment did not go through. No money was charged.', 'Тестовая оплата не прошла. Деньги не списаны.', 'Сынақ төлемі өтпеді. Ақша алынған жоқ.')}</p>}
    {profile?.role === 'founder' && <FounderBadge />}
    <div className="seg audience" role="group" aria-label={l('pricing')}>
      {[copy('Individuals', 'Для себя', 'Жеке тұлғаларға'), copy('Organizations', 'Организациям', 'Ұйымдарға')].map((title, i) =>
        <button type="button" key={title} aria-pressed={teams === Boolean(i)} className={teams === Boolean(i) ? 'is-on' : ''} onClick={() => setTeams(Boolean(i))}>{title}</button>)}
    </div>
    <div className={teams ? 'duo offers' : 'plans offers'}>
      {cards.map(card => <section key={card.id} className={'panel card offer ' + (card.id === 'single' || card.id === 'business' ? 'active-plan' : '')}>
        <h2 className="h3">{card.title}</h2>
        <p>{card.buyer}</p>
        <div><strong className="price">{card.price}</strong> <span className="small">{card.unit}</span></div>
        <ul>{card.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
        <div className="offer-actions">
          {card.link ? <Link className="btn btn-marker" to={card.link}>{card.action} →</Link> :
            <button type="button" className="btn btn-marker" aria-haspopup="dialog"
              onClick={() => { select(card); dialog.current.showModal(); }}>
              {copy('Buy', 'Купить', 'Сатып алу')} · {card.price}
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
        {payOn && <>
          <p>{copy('This is a test payment through Freedom Pay. No money is charged.', 'Это тестовая оплата через Freedom Pay. Деньги не списываются.', 'Бұл Freedom Pay арқылы сынақ төлемі. Ақша алынбайды.')}</p>
          <button type="button" className="btn btn-marker" disabled={paying} onClick={async () => {
            setPaying(true);
            try { await openCheckout(selected.id, lang === 'kk' ? 'kz' : lang); }
            catch { notify('error'); dialog.current.close(); setPaying(false); }
          }}>{copy('Pay (test)', 'Оплатить (тест)', 'Төлеу (сынақ)')} →</button>
        </>}
        <p>{payOn ? copy('All features stay free during beta.', 'В бете все функции остаются бесплатными.', 'Бета кезінде барлық функция тегін.') : copy('Payments are disabled during beta. Try either service for free without starting a subscription.', 'В бете оплата отключена. Обе услуги доступны бесплатно без оформления подписки.', 'Бета кезінде төлем өшірілген. Екі қызметті де жазылымсыз тегін қолданып көріңіз.')}</p>
        <Link className="btn btn-marker" to="/create">{copy('Draft a lease with AI', 'Создать договор найма с ИИ', 'ЖИ арқылы жалдау шартын жасау')} →</Link>
        <Link className="btn btn-ink" to="/scan">{t('nav.cta')} →</Link>
      </div>
    </dialog>
    <section className="card panel estimate">
      <label htmlFor="volume">{copy('AI reviews per month', 'Проверок с ИИ в месяц', 'Айына ЖИ арқылы тексеру саны')}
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
  const { t } = useI18n();
  const l = useLabels();
  const { user, profile, message, notify } = useAccount();
  const [drafts, update] = useState(savedDrafts);
  const [stats, setStats] = useState(localUsage);
  const [history, refresh] = useState(loadHistory);
  const [open, show] = useState(null);
  const [pending, wait] = useState(false);
  const usage = user ? profile?.usage || {} : stats;
  function clear() {
    refresh(clearHistory());
    localStorage.removeItem('inkscope.drafts');
    localStorage.removeItem('inkscope.usage');
    setStats(localUsage());
    update([]);
  }
  async function act(action,email) {
    notify(''); wait(true);
    try {
      const auth = await authClient();
      const redirectTo = location.origin + location.pathname;
      if (action === 'delete') {
        if (!window.confirm(l('confirmDelete'))) return;
        await accountRequest('delete');
        clear();
        await auth.signOut({scope:'local'});
        location.reload();
        return;
      }
      const { error } = action === 'google'
        ? await auth.signInWithOAuth({ provider:'google', options:{ redirectTo } })
        : action === 'logout' ? await auth.signOut({scope:'local'})
        : await auth.signInWithOtp({ email, options:{ emailRedirectTo:redirectTo } });
      if (error) throw error;
      if (action === 'email') notify('sent');
    } catch { notify('error'); } finally { wait(false); }
  }
  if (open) return <main className="page creator"><div className="wrap">{open.analysis
    ? <Results analysis={open.analysis} onBack={() => show(null)} />
    : <DocumentEditor initial={open.text} id={open.id} onBack={() => { update(savedDrafts()); show(null); }} />}</div></main>;
  return <main className="page"><div className="wrap suite">
    <header className="page-head"><p className="kicker">{l('free')}</p><h1 className="h1">{l('account')}</h1></header>
    {profile?.role === 'founder' && <FounderBadge />}
    <div className="duo">
      <section className="panel card">
        <h2 className="h3">{user?.email || l('guest')}</h2>
        {!configured ? <p>{l('guestInfo')}</p> : user ? <div className="actions">
          <button disabled={pending} className="btn btn-ghost" onClick={() => act('logout')}>{l('logout')}</button>
          <button disabled={pending} className="textbtn danger" onClick={() => act('delete')}>{l('deleteAccount')}</button>
        </div> : <>
          <button className="btn btn-ink" disabled={pending} onClick={() => act('google')}>{l('google')}</button>
          <form onSubmit={e => {e.preventDefault(); act('email',e.currentTarget.elements.email.value.trim());}}>
            <input name="email" required aria-label="Email" placeholder="name@example.com" type="email" autoComplete="email" />
            <button className="btn btn-ghost" disabled={pending}>{l('email')}</button>
          </form>
        </>}
        {message && <p role="status">{l(message)}</p>}
        <div className="actions"><Link to="/privacy">{t('nav.privacy')}</Link><Link to="/terms">{l('terms')}</Link></div>
      </section>
      <section className="panel card"><h2 className="h3">{l('stats')}</h2>
        <dl>{metrics.map(k => <div className="pair" key={k}><dt>{l(k)}</dt><dd className="mono">{usage[k] ?? (user && !profile ? '—' : 0)}{profile?.role === 'founder' && ' / ∞'}</dd></div>)}</dl>
        <Link to="/pricing">{l('pricing')} →</Link>
      </section>
    </div>
    <div className="pair"><strong>{l('local')}</strong><button className="textbtn" onClick={() => window.confirm(l('confirm')) && clear()}>{l('clear')}</button></div>
    <p className="small muted">{l('storeNote')}</p>
    <div className="duo">{[drafts,history].map((list,i) => <section key={i} className="panel card">
      <h2 className="h3">{i ? t('scan.history') : l('files')}</h2>
      {!list.length && <p className="muted">{l('empty')}</p>}
      {list.map(row => <div key={row.id} className="pair">
        <button className="textbtn" onClick={() => {show(row);window.scrollTo(0,0);}}>{row.analysis?.summary.title || row.text?.split('\n')[0] || l('edit')} · {new Date(row.createdAt).toLocaleDateString()}</button>
        <button className="iconbtn" aria-label={l('remove')} onClick={() => {
          if (i) refresh(removeFromHistory(row.id));
          else {storeDrafts(list.filter(d => d.id !== row.id)); update(savedDrafts());}
        }}>×</button>
      </div>)}
      <Link to={i ? '/scan' : '/create'}>{t(i ? 'nav.cta' : 'nav.create')} →</Link>
    </section>)}</div>
  </div></main>;
}
