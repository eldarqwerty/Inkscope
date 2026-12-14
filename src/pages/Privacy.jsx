import { useLabels } from '../lib/labels.js';
import { useI18n } from '../i18n.jsx';
import { Link } from '../lib/router.jsx';

// Set VITE_AI_TIER=paid once Gemini billing is enabled: the paid tier's terms differ.
const PAID = import.meta.env.VITE_AI_TIER === 'paid';

const CONTENT = {
  en: [
    ['Lease builder', 'Filling the form from a description sends that description to Google Gemini. Leave personal details out. Other fields and the editable draft are processed in your browser.'],
    ['What we receive', 'We receive your submission, language and jurisdiction. The comparison and calculator run locally.'],
    ['What happens to your file', 'Our server processes the content in memory and keeps it temporarily for questions. We do not write it to disk or a database.'],
    ['Who else sees it', PAID
      ? 'To analyse the contract, its content is sent to Google\'s Gemini API. inkscope uses the paid API tier, under which Google does not use your content to train its models; Google may keep request logs for a limited time to detect abuse.'
      : `To analyse the contract, its content is sent to Google's Gemini API. While inkscope is a free prototype it uses Gemini's free tier, under which Google may use submitted content to improve its products, and trained reviewers may read it. Before uploading, cover your IIN, ID and card numbers: inkscope doesn't need them to check the terms.`],
    ['Follow-up questions', 'So you can "ask the contract", its content stays in server memory for up to 20 minutes after the check, then is deleted automatically. It is also deleted when you start a new check.'],
    ['Your history', 'If you opt in, the result and pasted text are saved in this browser. Anyone using this profile can read them. Choose “Clear” on the check page to delete them.'],
    ['Accounts and local data', 'Guest mode needs no registration. When enabled, Supabase processes sign-in email, account ID, usage counters and optional plan interest. The Account page lets you delete the account. Saved drafts, reports and guest counters are local to this browser and remain after sign-out. Sign-in state is stored here too. Clear local data separately on each device.'],
    ['Not legal advice', 'inkscope gives information to help you understand a contract. It is not a lawyer and can make mistakes. For a dispute or an important decision, consult a lawyer.'],
  ],
  ru: [
    ['Конструктор договора', 'В режиме заполнения по описанию текст запроса отправляется в Google Gemini. Не включай личные данные в запрос. Остальные поля и редактируемый документ обрабатываются в браузере.'],
    ['Что мы получаем', 'Мы получаем отправленный текст или файл, выбор языка и юрисдикции. Сравнение и калькулятор работают в браузере.'],
    ['Что происходит с файлом', 'Сервер обрабатывает содержимое в памяти и временно оставляет его для вопросов. На диск и в базу данных мы его не записываем.'],
    ['Кто ещё его видит', PAID
      ? 'Для анализа содержимое договора передаётся в Google Gemini API. inkscope использует платный тариф API, по условиям которого Google не обучает модели на твоих данных; Google может хранить журналы запросов ограниченное время для защиты от злоупотреблений.'
      : `Для анализа содержимое договора передаётся в Google Gemini API. Пока inkscope — бесплатный прототип, он использует бесплатный тариф Gemini, по условиям которого Google может использовать отправленные данные для улучшения своих продуктов, а их могут читать специально обученные проверяющие. Перед загрузкой закрой ИИН, номер удостоверения и карты: для проверки условий они не нужны.`],
    ['Уточняющие вопросы', 'Чтобы можно было «спросить договор», его содержимое хранится в памяти сервера до 20 минут после проверки, затем удаляется автоматически. Оно также удаляется, когда ты начинаешь новую проверку.'],
    ['Твоя история', 'Если включишь сохранение, результат и вставленный текст останутся в этом браузере. Их увидит любой, кто откроет этот профиль. Удалить историю можно кнопкой «Очистить» на странице проверки.'],
    ['Аккаунт и локальные данные', 'Гостевой режим не требует регистрации. После подключения Supabase будет обрабатывать email, идентификатор, счётчики использования и интерес к выбранному тарифу. Аккаунт можно удалить в кабинете. Черновики, отчёты и гостевые счётчики остаются в браузере после выхода. Здесь же хранится состояние входа. Очисти локальные данные на каждом устройстве отдельно.'],
    ['Не юридическая консультация', 'inkscope даёт информацию, чтобы помочь понять договор. Это не юрист, и он может ошибаться. При споре или важном решении обратись к юристу.'],
  ],
  kk: [
    ['Шарт құрастыру', 'Сипаттама бойынша толтырғанда сұрау мәтіні Google Gemini-ге жіберіледі. Жеке деректерді жазбаңыз. Басқа өрістер және құжат жобасы браузерде өңделеді.'],
    ['Біз не аламыз', 'Жіберілген файл немесе мәтін, тіл мен заң таңдауы алынады. Салыстыру және есептеу браузерде орындалады.'],
    ['Файлмен не болады', 'Сервер мазмұнды жадта өңдеп, сұрақтар үшін уақытша сақтайды. Дискіге немесе дерекқорға жазбаймыз.'],
    ['Оны тағы кім көреді', PAID
      ? 'Талдау үшін шарттың мазмұны Google Gemini API-ге жіберіледі. inkscope API-дің ақылы тарифін пайдаланады, оның шарттары бойынша Google сіздің деректеріңізбен модельдерін оқытпайды; Google теріс пайдаланудан қорғау үшін сұрау журналдарын шектеулі уақыт сақтауы мүмкін.'
      : `Талдау үшін шарттың мазмұны Google Gemini API-ге жіберіледі. inkscope тегін прототип болып тұрғанда Gemini-дің тегін тарифін пайдаланады, оның шарттары бойынша Google жіберілген деректерді өз өнімдерін жақсарту үшін пайдалана алады, оларды арнайы оқытылған тексерушілер оқуы мүмкін. Жүктеу алдында ЖСН, жеке куәлік және карта нөмірлерін жабыңыз: шарт талаптарын тексеру үшін олар қажет емес.`],
    ['Қосымша сұрақтар', '«Шарттан сұрау» үшін оның мазмұны тексеруден кейін 20 минутқа дейін сервер жадында сақталады, содан кейін автоматты түрде жойылады. Жаңа тексеру бастағанда да жойылады.'],
    ['Тарихыңыз', 'Сақтауды таңдасаңыз, нәтиже мен енгізілген мәтін осы браузерде қалады. Оларды осы профильге кірген адам көре алады. Жою үшін тексеру бетіндегі «Тазалау» батырмасын басыңыз.'],
    ['Аккаунт және жергілікті деректер', 'Қонақ режимі тіркелуді қажет етпейді. Қосылған кезде Supabase пошта, идентификатор, сұрау саны және тарифке қызығушылықты өңдейді. Аккаунтты кабинеттен жоюға болады. Жобалар, есептер және қонақ санауыштары браузерде қалады. Кіру күйі де осында сақталады. Әр құрылғыда деректерді бөлек тазалаңыз.'],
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
          <p className="kicker">{t('priv.kicker')}</p>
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
