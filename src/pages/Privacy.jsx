import { useLabels } from '../lib/labels.js';
import { useI18n } from '../i18n.jsx';
import { Link } from '../lib/router.jsx';

const CONTENT = {
  en: [
    ['Lease builder', 'Filling the form from a description sends that description to the same AI (see below). Leave personal details out. Other fields and the editable draft are processed in your browser.'],
    ['What we receive', 'We receive the text of the contract, language and jurisdiction. The comparison and calculator run locally.'],
    ['What happens to your file', 'Photos and PDFs are read in your browser. The file itself is not sent to us or to the AI. The browser hides names, IINs, phones and addresses in the text and shows you the result before you send it. It can miss something, so look through the text. Our server processes the text for the current request and does not save it to disk or a database.'],
    ['Who else sees it', 'The text of the contract goes to Gemma 4, an open AI model that runs at Cloudflare, a company in the USA. Cloudflare states that it does not train AI on this text and does not keep it after the answer, apart from rare exceptions such as investigating abuse or a legal request. Our server (Vercel, USA) only passes the text on. So the text is processed outside Kazakhstan, but the photo and the hidden personal data stay with you. If you are under 18, ask a parent before you send a document.'],
    ['Follow-up questions', 'Each question sends the text with hidden personal data to the AI again.'],
    ['Your history', 'If you opt in, the result and pasted text are saved in this browser. Anyone using this profile can read them. Choose “Clear” on the check page to delete them.'],
    ['Accounts and local data', 'You can use everything without an account. An account needs a login and a password: we do not ask for an email or phone. Your name and surname stay in this browser and are not sent. Supabase stores the login, a hashed password, usage counters and optional plan interest on servers in the EU, outside Kazakhstan. Contracts are not saved there. You can delete the account on the Account page. Saved drafts, reports and guest counters are local to this browser and remain after sign-out. Sign-in state is stored here too. Clear local data separately on each device.'],
    ['Not legal advice', 'inkscope gives information to help you understand a contract. It is not a lawyer and can make mistakes. For a dispute or an important decision, consult a lawyer.'],
  ],
  ru: [
    ['Конструктор договора', 'В режиме заполнения по описанию текст запроса отправляется тому же ИИ (о нём ниже). Не включай личные данные в запрос. Остальные поля и редактируемый документ обрабатываются в браузере.'],
    ['Что мы получаем', 'Мы получаем текст договора, выбор языка и юрисдикции. Сравнение и калькулятор работают в браузере.'],
    ['Что происходит с файлом', 'Фото и PDF читаются в твоём браузере. Сам файл не отправляется ни нам, ни ИИ. Браузер скрывает в тексте имена, ИИН, телефоны и адреса и показывает результат до отправки. Что-то он может пропустить, поэтому просмотри текст. Сервер обрабатывает текст в рамках текущего запроса и не записывает его на диск и в базу данных.'],
    ['Кто ещё его видит', 'Текст договора получает Gemma 4. Это открытая модель ИИ, которая работает на серверах Cloudflare, компании из США. Cloudflare заявляет, что не обучает ИИ на этом тексте и не хранит его после ответа, кроме редких случаев вроде расследования злоупотреблений или требования закона. Наш сервер (Vercel, США) только передаёт текст. То есть текст обрабатывается за пределами Казахстана, но фото и скрытые личные данные остаются у тебя. Если тебе нет 18, перед отправкой документа спроси разрешение у родителей.'],
    ['Уточняющие вопросы', 'С каждым вопросом текст со скрытыми личными данными снова отправляется ИИ.'],
    ['Твоя история', 'Если включишь сохранение, результат и вставленный текст останутся в этом браузере. Их увидит любой, кто откроет этот профиль. Удалить историю можно кнопкой «Очистить» на странице проверки.'],
    ['Аккаунт и локальные данные', 'Всё работает и без аккаунта. Для аккаунта нужны логин и пароль: почту и телефон мы не спрашиваем. Имя и фамилия остаются в этом браузере и на сервер не уходят. Supabase хранит логин, зашифрованный пароль, счётчики использования и интерес к тарифу на серверах в ЕС, то есть за пределами Казахстана. Договоры туда не попадают. Аккаунт можно удалить в кабинете. Черновики, отчёты и гостевые счётчики остаются в браузере после выхода. Здесь же хранится состояние входа. Очисти локальные данные на каждом устройстве отдельно.'],
    ['Не юридическая консультация', 'inkscope даёт информацию, чтобы помочь понять договор. Это не юрист, и он может ошибаться. При споре или важном решении обратись к юристу.'],
  ],
  kk: [
    ['Шарт құрастыру', 'Сипаттама бойынша толтырғанда сұрау мәтіні сол ЖИ-ге жіберіледі (төменде). Жеке деректерді жазбаңыз. Басқа өрістер және құжат жобасы браузерде өңделеді.'],
    ['Біз не аламыз', 'Шарттың мәтіні, тіл мен заң таңдауы алынады. Салыстыру және есептеу браузерде орындалады.'],
    ['Файлмен не болады', 'Фото мен PDF браузеріңізде оқылады. Файлдың өзі бізге де, ЖИ-ге де жіберілмейді. Браузер мәтіндегі аты-жөнді, ЖСН-ді, телефон мен мекенжайды жасырып, нәтижесін жібермес бұрын көрсетеді. Ол бірдеңені өткізіп алуы мүмкін, сондықтан мәтінді қарап шығыңыз. Сервер мәтінді ағымдағы сұрау кезінде өңдейді, дискіге немесе дерекқорға жазбайды.'],
    ['Оны тағы кім көреді', 'Шарт мәтінін Gemma 4 алады. Бұл АҚШ-тағы Cloudflare компаниясының серверлерінде жұмыс істейтін ашық ЖИ моделі. Cloudflare бұл мәтінмен ЖИ оқытпайтынын және жауаптан кейін оны сақтамайтынын мәлімдейді. Теріс пайдалануды тексеру немесе заң талабы сияқты сирек жағдайлар ғана ерекшелік. Серверіміз (Vercel, АҚШ) мәтінді тек жеткізеді. Яғни мәтін Қазақстаннан тыс өңделеді, ал фото мен жасырылған жеке деректер сізде қалады. 18 жасқа толмасаңыз, құжатты жібермес бұрын ата-анаңыздан рұқсат сұраңыз.'],
    ['Қосымша сұрақтар', 'Әр сұрақпен бірге жеке деректері жасырылған мәтін ЖИ-ге қайта жіберіледі.'],
    ['Тарихыңыз', 'Сақтауды таңдасаңыз, нәтиже мен енгізілген мәтін осы браузерде қалады. Оларды осы профильге кірген адам көре алады. Жою үшін тексеру бетіндегі «Тазалау» батырмасын басыңыз.'],
    ['Аккаунт және жергілікті деректер', 'Бәрі аккаунтсыз да жұмыс істейді. Аккаунтқа логин мен құпиясөз керек: пошта мен телефон сұралмайды. Аты-жөніңіз осы браузерде қалады, серверге жіберілмейді. Supabase логинді, шифрланған құпиясөзді, қолдану санауыштарын және тарифке қызығушылықты ЕО серверлерінде, яғни Қазақстаннан тыс жерде сақтайды. Шарттар ол жаққа түспейді. Аккаунтты кабинеттен жоюға болады. Жобалар, есептер және қонақ санауыштары шыққаннан кейін де браузерде қалады. Кіру күйі де осында сақталады. Әр құрылғыда деректерді бөлек тазалаңыз.'],
    ['Заң кеңесі емес', 'inkscope шартты түсінуге көмектесетін ақпарат береді. Ол заңгер емес және қателесуі мүмкін. Дау немесе маңызды шешім болса, заңгерге жүгініңіз.'],
  ],
};

export default function Privacy() {
  const l = useLabels();
  const { t, lang } = useI18n();
  return (
    <main className="page privacy-page">
      <div className="wrap narrow">
        <header className="page-head">
          <h1 className="h1">{t('privacy.h1')}</h1>
          <p className="muted mono small">{t('privacy.updated')}</p>
        </header>
        <p>{l('mask')} {l('fileWarn')}</p>
        {import.meta.env.VITE_PLAUSIBLE_DOMAIN && <p>{l('', 'Plausible получает адрес раздела без текста и параметров запроса, IP и сведения о браузере.', 'Plausible receives the section path without content or query parameters, IP and browser details.', 'Plausible бөлім жолын мәтін мен сұрау параметрлерінсіз, IP және браузер мәліметтерін алады.')}</p>}
        <ol className="privacy-doc">
          {(CONTENT[lang] || CONTENT.en).map(([h, p], i) => (
            <li key={i}>
              <span className="mono privacy-n">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h2 className="h3">{h}</h2>
                <p>{p}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link to="/scan" className="btn btn-ink btn-lg">{t('nav.cta')}</Link>
      </div>
    </main>
  );
}
