// Retrieval step of the RAG pipeline: finds the law articles that fit each clause of a
// contract. Plain BM25 over the verified base in kzLaw.js, no AI and no network, so the
// same contract always gets the same articles. Texts are in Russian, Kazakh and English.
import { LAW_REFS } from './kzLaw.js';

// Everyday contract wording that the official titles and rules do not use.
const KEYWORDS = {
  'LC-28': 'должность обязанности место работы job title duties workplace лауазым міндеттер',
  'LC-29': 'не вправе работать конкурент конкурирующих после увольнения аналогичные компании non-compete competitor not work for companies after leaving бәсекелес жұмыстан шыққаннан кейін компанияларда жұмыс істеуге',
  'LC-33': 'экземпляр подписание допуск стажировка без договора copies signed start work before signing дана қол қою',
  'LC-36': 'испытание испытательный probation probationary trial сынақ мерзімі',
  'LC-56': 'увольнение уволиться уведомить работодателя заявление отработка resign resignation notice employee quits жұмыстан шығу жұмыс берушіні хабардар ету',
  'LC-68': 'режим работы рабочая неделя график часов смена working hours week schedule жұмыс аптасы сағат кесте',
  'LC-77': 'сверхурочно выходные праздничные переработка overtime weekends holidays unpaid extra hours үстеме демалыс күндері мереке',
  'LC-88': 'отпуск календарных дней vacation leave paid holiday days демалыс күнтізбелік еңбек демалысы',
  'LC-113': 'заработная плата оклад выплачивается до числа месяца задержка зарплаты salary wage paid by day of month payday жалақы айлықақы төленеді',
  'LC-115': 'удерживать удержание штраф ущерб вычет из зарплаты deduct deduction damage from salary fine employee ұстап қалу шегеру залал жалақыдан',
  'CCG-297': 'пеня неустойка штраф просрочка опоздание оплаты penalty late payment fee per day delay өсімпұл айыппұл кешіктіру төлемді',
  'CCG-401': 'в одностороннем порядке расторгнуть изменить договор отказаться unilateral unilaterally terminate change agreement біржақты бұзу өзгерту',
  'CCS-545': 'неопределённый срок бессрочный indefinite term open-ended мерзімсіз белгісіз мерзім',
  'CCS-546': 'повысить повышать поднять поднимать увеличить изменить размер платы аренды индексация raise increase change the rent any time ақы мөлшерін өзгерту көтеру қымбаттату',
  'CCS-552': 'капитальный ремонт сантехника трубы бытовая техника замена авария major repairs plumbing appliances replacement күрделі жөндеу сантехника техника ауыстыру',
  'CCS-553': 'текущий ремонт содержание чистота порядок current maintenance keep clean ағымдағы жөндеу күтіп ұстау',
  'CCS-556': 'выселение освободить квартиру расторгнуть за дней наймодатель арендодатель вправе расторгнуть evict landlord may terminate vacate days notice жалға беруші бұзуға құқылы шығару босату',
  'CCS-558': 'продление пролонгация автоматически продлевается renewal automatically renewed extended ұзартылады автоматты',
  'CCS-561': 'депозит залог не возвращается ущерб мебель износ возврат квартиры deposit not refunded damage furniture wear and tear return қайтарылмайды кепіл тозу жиһаз депозит',
  'CCS-601': 'устная договорённость письменная форма найм жилища oral written lease housing ауызша жазбаша тұрғынжай',
  'MF-4': 'изменять условия ставку в одностороннем порядке уведомив sms раскрыть условия lender may change terms unilaterally notify біржақты өзгерту хабарлау',
  'MF-5': 'гэсв годовая эффективная ставка процент вознаграждения в день effective annual rate apr interest per day тиімді мөлшерлеме сыйақы күніне',
  'MF-6': 'пеня неустойка просрочка платежа за каждый день penalty late overdue per day өсімпұл тұрақсыздық кешіктіру әр күн',
  'MF-7': 'комиссия сбор за рассмотрение обслуживание заявки страховка удерживается при выдаче service fee commission application charge withheld insurance алым комиссия қарау қызмет көрсету ұсталады',
  'MF-9': 'досрочное погашение досрочно вернуть early repayment prepay repay early мерзімінен бұрын өтеу',
};

const STOP = new Set(('и в во на по с со за от до для при или а но не что как это его ее их быть если только также один два при том без может могут можно свой свою своей своего своему своим '
  + 'the and for of to in on by or an is are be with if as at from this that not it '
  + 'және мен бен пен үшін немесе бойынша болып егер осы').split(' '));

// Endings differ a lot in Russian and Kazakh, so words are compared by their first letters.
// Short Russian words also lose the last one: "плата", "плату" and "платы" are the same word.
export function tokens(text) {
  return (text.toLowerCase().replaceAll('ё', 'е').match(/\p{L}{3,}/gu) || [])
    .filter(word => !STOP.has(word))
    .map(word => word.slice(0, /^[а-я]{4,5}$/.test(word) ? word.length - 1 : 5));
}

const docs = Object.entries(LAW_REFS).map(([id, ref]) => {
  const terms = tokens([...Object.values(ref.title), ...Object.values(ref.rule), KEYWORDS[id] || ''].join(' '));
  const count = new Map();
  for (const term of terms) count.set(term, (count.get(term) || 0) + 1);
  return { id, topic: ref.topic, count, length: terms.length };
});
const average = docs.reduce((sum, doc) => sum + doc.length, 0) / docs.length;
const weight = new Map();
for (const doc of docs) for (const term of doc.count.keys()) weight.set(term, (weight.get(term) || 0) + 1);
for (const [term, n] of weight) weight.set(term, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)));

const K1 = 1.2, B = 0.5;
export function searchLaw(query, { topic, limit = 3 } = {}) {
  const words = [...new Set(tokens(query))];
  return docs.filter(doc => !topic || doc.topic === topic || doc.topic === 'any').map(doc => {
    let score = 0;
    for (const word of words) {
      const n = doc.count.get(word);
      if (n) score += weight.get(word) * n * (K1 + 1) / (n + K1 * (1 - B + B * doc.length / average));
    }
    return { id: doc.id, score };
  }).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}

// "Вознаграждение" is not a sign of a loan: service contracts use the same word for pay.
const TYPES = {
  rent: /наймодател|арендодател|нанимател|арендатор|(?:договор|плата за) (?:на[её]м|аренд)|landlord|tenant|(?<!\p{L})lease|жалға (?:беруші|алушы)|жалдау/giu,
  job: /работодател|работник|трудов\S* договор|должностн|employer|employee|employment|жұмыс беруші|қызметкер|еңбек шарт/giu,
  loan: /микрокредит|за[её]мщик|(?<!\p{L})мфо(?!\p{L})|микроза[её]м|microloan|borrower|lender|қарыз алушы|(?<!\p{L})мқұ/giu,
};
export function contractType(text) {
  const [first, second] = Object.entries(TYPES)
    .map(([type, words]) => [type, (text.match(words) || []).length]).sort((a, b) => b[1] - a[1]);
  return first[1] > 0 && first[1] > second[1] ? first[0] : 'other';
}

// One clause per numbered item, line or long sentence. Offsets are not needed: every clause
// is an exact excerpt of the contract.
export function clauses(text) {
  return text.split(/\n\s*\n|\n(?=\s*(?:\d+(?:\.\d+)*[.)]\s|[•–-]\s))/)
    .flatMap(part => part.length > 600 ? part.split(/(?<=[.;!?])\s+(?=[\p{Lu}\d])/u) : [part])
    .map(part => part.trim().replace(/^\d+(?:\.\d+)*[.)]\s+/, ''))
    .filter(part => part.length >= 25 && part.length <= 1200 && /\p{Ll}/u.test(part)).slice(0, 150);
}

// Articles for the whole contract: the best matches of every clause.
export function retrieve(text) {
  const type = contractType(text);
  const topic = type === 'other' ? undefined : type;
  const matches = clauses(text).map(clause => ({ clause, hits: searchLaw(clause, { topic }) })).filter(m => m.hits.length);
  const best = new Map();
  for (const { hits } of matches) for (const { id, score } of hits) best.set(id, Math.max(best.get(id) || 0, score));
  return { type, matches, ids: [...best].sort((a, b) => b[1] - a[1]).map(([id]) => id) };
}

// ---------- Report without AI ----------
// Used when the model does not answer. It never claims a violation: it only puts the
// clause next to the article that covers the same subject.
const COPY = {
  ru: {
    title: { rent: 'Договор найма', job: 'Трудовой договор', loan: 'Договор микрокредита' },
    overview: 'ИИ сейчас не ответил, поэтому это подборка из базы законов: пункты договора и статьи на ту же тему. Нарушения она не определяет.',
    explain: rule => `Сравни этот пункт с законом. ${rule}`,
    say: title => `Здравствуйте! Давайте уточним этот пункт договора, чтобы он соответствовал закону (${title}).`,
  },
  en: {
    title: { rent: 'Lease agreement', job: 'Employment agreement', loan: 'Microloan agreement' },
    overview: 'The AI did not answer, so this is a selection from the law base: contract clauses next to articles on the same subject. It does not detect violations.',
    explain: rule => `Compare this clause with the law. ${rule}`,
    say: title => `Hello! Could we clarify this clause so that it matches the law (${title})?`,
  },
  kk: {
    title: { rent: 'Жалдау шарты', job: 'Еңбек шарты', loan: 'Микрокредит шарты' },
    overview: 'ЖИ қазір жауап бермеді, сондықтан бұл заң базасынан алынған іріктеме: шарт тармақтары мен сол тақырыптағы баптар. Ол бұзушылықты анықтамайды.',
    explain: rule => `Бұл тармақты заңмен салыстырыңыз. ${rule}`,
    say: title => `Сәлеметсіз бе! Осы тармақты заңға сәйкес болуы үшін нақтылайық (${title}).`,
  },
};
const MIN_SCORE = 7;

export function searchReport(text, lang = 'ru') {
  const { type, matches } = retrieve(text);
  if (type === 'other') return null;
  const copy = COPY[lang] || COPY.en;
  const best = new Map();
  for (const { clause, hits: [top] } of matches) {
    if (top.score >= MIN_SCORE && top.score > (best.get(top.id)?.score || 0)) best.set(top.id, { clause, score: top.score });
  }
  if (!best.size) return null;
  const flags = [...best].sort((a, b) => b[1].score - a[1].score).slice(0, 8).map(([id, { clause }]) => {
    const ref = LAW_REFS[id];
    const local = value => value[lang] || value.en;
    return {
      // Not graded: "low" would call a bad clause safe.
      risk: 'medium', title: local(ref.title), explanation: copy.explain(local(ref.rule)), quote: clause,
      lawRefId: id, lawStatus: 'unclear', whatToSay: copy.say(local(ref.title)), replacement: '',
    };
  });
  return {
    summary: { contractType: type, title: copy.title[type], overview: copy.overview, parties: '', money: '', dates: '', term: '', deadlineISO: '', deadlineLabel: '' },
    flags, missing: [],
  };
}
