import { useI18n } from '../i18n.jsx';
import { Link } from '../lib/router.jsx';

// Set VITE_AI_TIER=paid once Gemini billing is enabled: the paid tier's terms differ.
const PAID = import.meta.env.VITE_AI_TIER === 'paid';

const CONTENT = {
  en: [
    ['Lease builder', 'Filling the form from a description sends that description to Google Gemini. Leave personal details out. Other fields and the editable draft are processed in your browser.'],
    ['What we receive', 'The file or text you send to check, plus the explanation language and the law (Kazakhstan or other). We do not ask for your name, phone, email or IIN, and there is no account.'],
    ['What happens to your file', 'Our server processes the content in memory and keeps it temporarily for questions. We do not write it to disk or a database.'],
    ['Who else sees it', PAID
      ? 'To analyse the contract, its content is sent to Google\'s Gemini API. inkscope uses the paid API tier, under which Google does not use your content to train its models; Google may keep request logs for a limited time to detect abuse.'
      : `To analyse the contract, its content is sent to Google's Gemini API. While inkscope is a free prototype it uses Gemini's free tier, under which Google may use submitted content to improve its products, and trained reviewers may read it. Before uploading, cover your IIN, ID and card numbers: inkscope doesn't need them to check the terms.`],
    ['Follow-up questions', 'So you can "ask the contract", its content stays in server memory for up to 20 minutes after the check, then is deleted automatically. It is also deleted when you start a new check.'],
    ['Your history', 'If you opt in, the result and pasted text are saved in this browser. Anyone using this profile can read them. Choose “Clear” on the check page to delete them.'],
    ['Cookies and tracking', 'No advertising, no analytics trackers and no tracking cookies. We store only your language choice and history in your own browser.'],
    ['Not legal advice', 'inkscope gives information to help you understand a contract. It is not a lawyer and can make mistakes. For a dispute or an important decision, consult a lawyer.'],
  ],
  ru: [
    ['Конструктор договора', 'В режиме заполнения по описанию текст запроса отправляется в Google Gemini. Не включай личные данные в запрос. Остальные поля и редактируемый документ обрабатываются в браузере.'],
    ['Что мы получаем', 'Файл или текст, который ты отправляешь на проверку, язык объяснения и выбор закона (Казахстан или другой). Мы не спрашиваем имя, телефон, почту или ИИН, аккаунта нет.'],
    ['Что происходит с файлом', 'Сервер обрабатывает содержимое в памяти и временно оставляет его для вопросов. На диск и в базу данных мы его не записываем.'],
    ['Кто ещё его видит', PAID
      ? 'Для анализа содержимое договора передаётся в Google Gemini API. inkscope использует платный тариф API, по условиям которого Google не обучает модели на твоих данных; Google может хранить журналы запросов ограниченное время для защиты от злоупотреблений.'
      : `Для анализа содержимое договора передаётся в Google Gemini API. Пока inkscope — бесплатный прототип, он использует бесплатный тариф Gemini, по условиям которого Google может использовать отправленные данные для улучшения своих продуктов, а их могут читать специально обученные проверяющие. Перед загрузкой закрой ИИН, номер удостоверения и карты: для проверки условий они не нужны.`],
    ['Уточняющие вопросы', 'Чтобы можно было «спросить договор», его содержимое хранится в памяти сервера до 20 минут после проверки, затем удаляется автоматически. Оно также удаляется, когда ты начинаешь новую проверку.'],
    ['Твоя история', 'Если включишь сохранение, результат и вставленный текст останутся в этом браузере. Их увидит любой, кто откроет этот профиль. Удалить историю можно кнопкой «Очистить» на странице проверки.'],
    ['Cookie и отслеживание', 'Без рекламы, систем аналитики и отслеживающих cookie. В твоём браузере хранится только выбор языка и история.'],
    ['Не юридическая консультация', 'inkscope даёт информацию, чтобы помочь понять договор. Это не юрист, и он может ошибаться. При споре или важном решении обратись к юристу.'],
  ],
  kk: [
    ['Шарт құрастыру', 'Сипаттама бойынша толтырғанда сұрау мәтіні Google Gemini-ге жіберіледі. Жеке деректерді жазбаңыз. Басқа өрістер және құжат жобасы браузерде өңделеді.'],
    ['Біз не аламыз', 'Тексеруге жіберген файлыңызды немесе мәтініңізді, түсіндіру тілін және заң таңдауын (Қазақстан не басқа). Аты-жөніңізді, телефоныңызды, поштаңызды немесе ЖСН-ді сұрамаймыз, аккаунт жоқ.'],
    ['Файлмен не болады', 'Сервер мазмұнды жадта өңдеп, сұрақтар үшін уақытша сақтайды. Дискіге немесе дерекқорға жазбаймыз.'],
    ['Оны тағы кім көреді', PAID
      ? 'Талдау үшін шарттың мазмұны Google Gemini API-ге жіберіледі. inkscope API-дің ақылы тарифін пайдаланады, оның шарттары бойынша Google сіздің деректеріңізбен модельдерін оқытпайды; Google теріс пайдаланудан қорғау үшін сұрау журналдарын шектеулі уақыт сақтауы мүмкін.'
      : `Талдау үшін шарттың мазмұны Google Gemini API-ге жіберіледі. inkscope тегін прототип болып тұрғанда Gemini-дің тегін тарифін пайдаланады, оның шарттары бойынша Google жіберілген деректерді өз өнімдерін жақсарту үшін пайдалана алады, оларды арнайы оқытылған тексерушілер оқуы мүмкін. Жүктеу алдында ЖСН, жеке куәлік және карта нөмірлерін жабыңыз: шарт талаптарын тексеру үшін олар қажет емес.`],
    ['Қосымша сұрақтар', '«Шарттан сұрау» үшін оның мазмұны тексеруден кейін 20 минутқа дейін сервер жадында сақталады, содан кейін автоматты түрде жойылады. Жаңа тексеру бастағанда да жойылады.'],
    ['Тарихыңыз', 'Сақтауды таңдасаңыз, нәтиже мен енгізілген мәтін осы браузерде қалады. Оларды осы профильге кірген адам көре алады. Жою үшін тексеру бетіндегі «Тазалау» батырмасын басыңыз.'],
    ['Cookie және бақылау', 'Жарнама, аналитика жүйелері және бақылайтын cookie жоқ. Браузеріңізде тек тіл таңдауы мен тарих сақталады.'],
    ['Заң кеңесі емес', 'inkscope шартты түсінуге көмектесетін ақпарат береді. Ол заңгер емес және қателесуі мүмкін. Дау немесе маңызды шешім болса, заңгерге жүгініңіз.'],
  ],
};

export default function Privacy() {
  const { t, lang } = useI18n();
  return (
    <main className="page privacy-page">
      <div className="wrap narrow">
        <header className="page-head">
          <p className="kicker">{t('priv.kicker')}</p>
          <h1 className="h1">{t('privacy.h1')}</h1>
          <p className="muted mono small">{t('privacy.updated')}</p>
        </header>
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
