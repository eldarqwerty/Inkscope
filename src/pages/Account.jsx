import { prices } from '../../shared/plans.js';
import { useEffect, useState } from 'react';
import { Link } from '../lib/router.jsx';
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

const plans = [
  ['Pro',50,20,100], ['Business',300,100,500],
];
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
  const { t } = useI18n();
  const { profile, set, notify, message } = useAccount();
  function interest(plan) {
    if (profile?.role === 'founder') return <span className="tag">Founder · ∞</span>;
    if (!profile) return <span className="tag">{l('later')}</span>;
    const chosen = profile.interest === plan;
    return <button className="textbtn" onClick={async () => {
      try { set(await accountRequest('interest', chosen ? null : plan)); notify(''); }
      catch { notify('error'); }
    }}>{l(chosen ? 'cancelInterest' : 'interest')}</button>;
  }
  return <main className="page"><div className="wrap suite">
    <header className="page-head"><p className="kicker">{l('free')}</p><h1 className="h1">{l('pricing')}</h1><p className="lead">{l('beta')}</p></header>
    {profile?.role === 'founder' && <FounderBadge />}
    <div className="plans">
      <section className="panel card plan active-plan">
        <h2 className="h3">{l('', 'Бесплатная бета', 'Free beta', 'Тегін бета')}</h2>
        <Link className="btn btn-marker" to="/scan">{t('nav.cta')} →</Link>
      </section>
      <section className="panel card plan">
        <h2 className="h3">{l('single')}</h2>
        <div><strong className="price">{prices.single} ₸</strong></div>
        <p className="muted">{l('', 'Предварительная цена одной проверки после беты.', 'Proposed price for one check after beta.', 'Бетадан кейінгі бір тексерудің болжамды бағасы.')}</p>
        {interest('single')}
      </section>
      <section className="panel card plan">
        <h2 className="h3">{l('', 'Пилот для вузов', 'University pilot', 'ЖОО пилоты')}</h2>
        <p>{l('', 'Занятие по финансовой грамотности с учебными договорами и замером результатов до и после использования Inkscope.', 'A financial literacy pilot using practice contracts to measure how students spot risks with and without Inkscope.', 'Оқу шарттары арқылы студенттердің тәуекелдерді Inkscope көмегімен және өздігінен анықтауын салыстыратын қаржылық сауаттылық пилоты.')}</p>
        <p className="muted">{l('', 'Программа и цена обсуждаются с вузом.', 'Scope and pricing are agreed with each university.', 'Бағдарлама мен баға ЖОО-мен келісіледі.')}</p>
      </section>
    </div>
    <details className="panel card">
      <summary>{l('', 'Планируемые подписки', 'Planned subscriptions', 'Жоспарланған жазылымдар')}</summary>
      <div className="plans">{plans.map(([name,...limits]) => <section className="panel card plan" key={name}>
        <h2 className="h3">{name}</h2>
        <div><strong className="price">{prices[name.toLowerCase()].toLocaleString('ru-RU')} ₸</strong> / {l('month')}</div>
        <dl>{metrics.map((key,j) => <div className="pair" key={key}><dt>{l(key)}</dt><dd className="mono">{limits[j]}</dd></div>)}</dl>
        {interest(name.toLowerCase())}
      </section>)}</div>
    </details>
    {message && <p role="alert">{l(message)}</p>}
    <p className="muted">{l('', 'В бете действуют технические ограничения на частоту запросов. Ручное создание, сравнение и экспорт доступны без ИИ.','Beta requests are rate limited. Manual drafting, comparison and export work without AI.','Бетада сұрау жиілігі шектелген. Қолмен жасау, салыстыру және экспорт ЖИ-сіз жұмыс істейді.')}</p>
    <Link to="/account">{l('account')} →</Link>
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
