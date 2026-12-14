import { useLabels } from '../lib/labels.js';
import { Link } from '../lib/router.jsx';
import { useI18n } from '../i18n.jsx';

export default function Terms() {
  const l=useLabels();
  const { t }=useI18n();
  return <main className="page"><div className="wrap narrow suite">
    <p className="kicker">{l('free')}</p><h1 className="h1">{l('terms')}</h1>
    <p>{l('beta')}</p>
    <p>{l('', 'Используй только документы, которые вправе обрабатывать. До отправки обезличь их. Не отправляй чужие персональные данные и конфиденциальные сведения.',
      'Only process documents you have permission to use. Remove personal and confidential information before sending.',
      'Тек өңдеуге рұқсатыңыз бар құжаттарды пайдаланыңыз. Жібермес бұрын жеке және құпия деректерді өшіріңіз.')}</p>
    <p>{l('', 'ИИ может ошибаться и пропускать риски. Шаблоны и расчёты служат для предварительной оценки. Они не заменяют индивидуальную юридическую консультацию. Сверь выводы с действующей редакцией закона.',
      'AI can make mistakes and overlook risks. Templates and estimates are for preliminary review. Check current law and seek individual legal advice before signing.',
      'ЖИ қателесіп, тәуекелдерді өткізіп алуы мүмкін. Үлгілер мен есептер алдын ала бағалауға арналған. Заңды тексеріп, заңгерге жүгініңіз.')}</p>
    <p>{l('', 'В бете возможны перерывы и изменение функций. Скачай важные документы до закрытия страницы. Локальные копии доступны в кабинете только на этом устройстве.',
      'Beta features may change or be interrupted. Download important files before leaving. Local copies are available only in this browser.',
      'Бета мүмкіндіктері өзгеруі немесе тоқтауы мүмкін. Маңызды құжаттарды жүктеп алыңыз. Жергілікті көшірмелер осы браузерде ғана қалады.')}</p>
    <Link to="/privacy">{t('nav.privacy')} →</Link>
  </div></main>;
}
