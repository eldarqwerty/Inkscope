import { useEffect, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { useLabels } from '../lib/labels.js';
import { configured, signIn, storePerson, storedUser } from '../lib/profile.js';
import { cleanLogin, MIN_PASSWORD } from '../../shared/login.js';

export default function Login() {
  const l = useLabels();
  const { navigate } = useRouter();
  const [create, setCreate] = useState(false);
  const [login, setLogin] = useState('');
  const [person, setPerson] = useState({ first:'', last:'' });
  const [password, setPassword] = useState('');
  const [visible, reveal] = useState(false);
  const [error, setError] = useState('');
  const [busy, wait] = useState(false);
  const away = !configured || Boolean(storedUser());
  useEffect(() => { if (away && !busy) navigate('/account', { replace:true }); }, [away, busy, navigate]);
  if (away && !busy) return <main className="page" />;

  const messages = {
    bad_login: l('', 'Логин: от 3 до 24 латинских букв и цифр, хотя бы одна буква. Например, dana_07.', 'Use 3 to 24 Latin letters and digits with at least one letter, for example dana_07.', 'Логин: 3–24 латын әрпі мен цифр, кемінде бір әріп. Мысалы, dana_07.'),
    weak_password: l('', `Пароль слишком простой. Нужно от ${MIN_PASSWORD} символов, лучше с буквами и цифрами.`, `The password is too weak. Use at least ${MIN_PASSWORD} characters, ideally letters and digits.`, `Құпиясөз тым оңай. Кемінде ${MIN_PASSWORD} таңба, әріп пен цифр болғаны дұрыс.`),
    taken: l('', 'Такой логин уже занят. Придумай другой.', 'This login is taken. Choose another one.', 'Бұл логин бос емес. Басқасын ойлап табыңыз.'),
    wrong: l('', 'Логин или пароль не подходит.', 'Wrong login or password.', 'Логин немесе құпиясөз қате.'),
    busy: l('', 'Слишком много попыток. Подожди несколько минут.', 'Too many attempts. Wait a few minutes.', 'Әрекет тым көп. Бірнеше минут күтіңіз.'),
    unavailable: l('', 'Вход сейчас не отвечает. Проверять договоры можно и без него.', 'Sign-in is not responding. You can check contracts without it.', 'Кіру қазір жауап бермейді. Шарттарды онсыз да тексеруге болады.'),
  };

  async function submit(e) {
    e.preventDefault();
    const blank = [...create ? ['first','last'] : [], 'username','password'].find(field => !e.currentTarget.elements[field].value.trim());
    if (blank) return e.currentTarget.elements[blank].focus();
    const name = cleanLogin(login);
    if (!name) return setError(create ? 'bad_login' : 'wrong');
    if (create && password.length < MIN_PASSWORD) return setError('weak_password');
    setError(''); wait(true);
    try {
      await signIn(name, password, create);
      if (create) storePerson(name, person);
      navigate('/account', { replace:true });
    } catch (problem) {
      setError(messages[problem.code] ? problem.code : 'unavailable');
      wait(false);
    }
  }
  const swap = value => { setCreate(value); setError(''); };
  const about = field => error && (field === 'login') === ['bad_login','taken'].includes(error) ? { 'aria-invalid':true, 'aria-describedby':'login-error' } : {};
  const problem = error && <p className="field-error" id="login-error" role="alert">{messages[error]}</p>;
  const onLogin = ['bad_login','taken'].includes(error);

  return <main className="page"><div className="wrap login">
    <section className="login-form">
      <h1 className="h1">{create ? l('', 'Новый аккаунт', 'New account', 'Жаңа аккаунт') : l('', 'Вход', 'Sign in', 'Кіру')}</h1>
      <div className="seg" role="group" aria-label={l('signin')}>
        {[l('', 'Вход', 'Sign in', 'Кіру'), l('', 'Регистрация', 'Sign up', 'Тіркелу')].map((title, i) =>
          <button key={title} type="button" className={create === Boolean(i) ? 'is-on' : ''} aria-pressed={create === Boolean(i)} onClick={() => swap(Boolean(i))}>{title}</button>)}
      </div>
      <form className="fields" onSubmit={submit} noValidate>
        {create && <>
          <div className="field-pair">
            {[['first', l('', 'Имя', 'First name', 'Аты'), 'given-name'], ['last', l('', 'Фамилия', 'Last name', 'Тегі'), 'family-name']].map(([key, title, auto]) =>
              <label className="field" key={key}>{title}<input name={key} autoComplete={auto} maxLength={60} required value={person[key]} onChange={e => setPerson({ ...person, [key]: e.target.value })} /></label>)}
          </div>
          <p className="field-note is-close">{l('', 'Имя останется в этом браузере. На сервер мы его не отправляем.', 'Your name stays in this browser. We do not send it to the server.', 'Атыңыз осы браузерде қалады. Серверге жіберілмейді.')}</p>
        </>}
        <label className="field">{l('', 'Логин', 'Login', 'Логин')}
          <input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={24} required
            value={login} onChange={e => { setLogin(e.target.value); setError(''); }} {...about('login')} />
        </label>
        {onLogin ? problem : create && <p className="field-note">{l('', 'Ник латиницей, например dana_07. Без телефона и почты.', 'A nickname in Latin letters, for example dana_07. No phone or email.', 'Латынша ник, мысалы dana_07. Телефон мен поштасыз.')}</p>}
        <label className="field">{l('', 'Пароль', 'Password', 'Құпиясөз')}
          <span className="field-row">
            <input name="password" type={visible ? 'text' : 'password'} autoComplete={create ? 'new-password' : 'current-password'} maxLength={72} required
              value={password} onChange={e => { setPassword(e.target.value); setError(''); }} {...about('password')} />
            <button type="button" className="field-side" aria-pressed={visible} onClick={() => reveal(!visible)}>{visible ? l('', 'Скрыть', 'Hide', 'Жасыру') : l('', 'Показать', 'Show', 'Көрсету')}</button>
          </span>
        </label>
        {!onLogin && problem}
        {create && !error && <p className="field-note">{l('', `От ${MIN_PASSWORD} символов. Запиши его: почты у нас нет, поэтому восстановить пароль нельзя.`, `At least ${MIN_PASSWORD} characters. Write it down: we have no email for you, so it cannot be reset.`, `Кемінде ${MIN_PASSWORD} таңба. Жазып алыңыз: бізде поштаңыз жоқ, сондықтан қалпына келтіру мүмкін емес.`)}</p>}
        <button className="btn btn-ink btn-lg" disabled={busy}>{busy ? l('', 'Секунду…', 'One moment…', 'Бір сәт…') : create ? l('', 'Создать аккаунт', 'Create account', 'Аккаунт ашу') : l('', 'Войти', 'Sign in', 'Кіру')}</button>
      </form>
      <p className="login-guest">{l('', 'Аккаунт не обязателен.', 'You do not need an account.', 'Аккаунт міндетті емес.')} <Link to="/scan">{l('', 'Проверить договор без входа', 'Check a contract without one', 'Шартты кірусіз тексеру')}</Link></p>
    </section>
    <aside className="login-side">
      <h2 className="h3">{l('', 'Что лежит в аккаунте', 'What the account holds', 'Аккаунтта не сақталады')}</h2>
      <dl>
        <div><dt>{l('', 'Логин и зашифрованный пароль', 'Login and hashed password', 'Логин мен шифрланған құпиясөз')}</dt><dd className="yes">{l('', 'хранится', 'stored', 'сақталады')}</dd></div>
        <div><dt>{l('', 'Число проверок за месяц', 'Number of checks this month', 'Айдағы тексеру саны')}</dt><dd className="yes">{l('', 'хранится', 'stored', 'сақталады')}</dd></div>
        <div><dt>{l('', 'Почта и телефон', 'Email and phone', 'Пошта мен телефон')}</dt><dd>{l('', 'не спрашиваем', 'not asked', 'сұралмайды')}</dd></div>
        <div><dt>{l('', 'Имя и фамилия', 'First and last name', 'Аты-жөні')}</dt><dd>{l('', 'только в браузере', 'browser only', 'тек браузерде')}</dd></div>
        <div><dt>{l('', 'Тексты и фото договоров', 'Contract texts and photos', 'Шарт мәтіндері мен фотолары')}</dt><dd>{l('', 'не попадают', 'never added', 'түспейді')}</dd></div>
      </dl>
      <p>{l('', 'Черновики и история проверок остаются в этом браузере.', 'Drafts and check history stay in this browser.', 'Жобалар мен тексеру тарихы осы браузерде қалады.')}</p>
    </aside>
  </div></main>;
}
