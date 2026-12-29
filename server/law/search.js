// Retrieval step of the RAG pipeline. Searches the full official texts of eight acts
// (laws.json, built by scripts/build-law-base.mjs) for every clause of a contract.
// Plain BM25: no AI, no network, the same contract always gets the same articles.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ACTS, LAW_REFS } from '../../shared/kzLaw.js';
import { clauses, contractType } from '../../shared/lawSearch.js';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'laws.json');

// Contracts and people do not use the words of the law. Each line adds the legal wording
// to a query that contains the everyday one. The second value has half the weight.
const LEGAL = [
  [/хозя[ий]|собственник|арендодател|наймодател/iu, 'наймодатель'],
  [/жил(?:ец|ьц)|квартирант|арендатор|нанимател/iu, 'наниматель'],
  [/аренд|снима(?:ю|ть|ем)|сда[её]т(?!ся в срок)/iu, 'имущественный наем'],
  [/депозит|залог\S* .{0,20}(?:жил|квартир|хозя)|пот[её]рт|царапин|износ/iu, 'возврат имущества наймодателю нормальный износ состояние в котором получил'],
  [/съехать|съезжа|высел|выгна|освобо(?:дит|жд)\S* (?:квартир|комнат|жиль|помещ)/iu, 'досрочное расторжение договора имущественного найма по требованию наймодателя'],
  [/(?:повы[шс]|поднима|поднят|увелич|измен|вырас)\S*.{0,40}(?:плат|цен|аренд|стоимост)|(?:плат|цен|аренд|стоимост)\S*.{0,40}(?:повы[шс]|поднима|поднят|увелич|измен|вырас)/iu, 'изменение размера платы цены не чаще одного раза в год увеличивать цену'],
  [/ремонт|почин|чин(?:ит|ить)|слома|поломк|сантехник|труб/iu, 'капитальный ремонт текущий ремонт сданного внаем имущества содержание'],
  [/подсел|новых жильц|сосед/iu, 'временные жильцы вселять проживающих в нанятое жилище'],
  [/пен[яюи]|неустойк|штраф|опоздани|просроч/iu, 'неустойка штраф пеня уменьшение размера'],
  [/односторонн|без (?:моего |его |е[её] )?согласи|по своему усмотрению/iu, 'в одностороннем порядке изменять условия договора'],
  [/зарплат|оклад|жалован/iu, 'заработная плата'],
  [/вы(?:чит|чет|чест)|удерж|недостач|разбит/iu, 'удержания из заработной платы'],
  [/испытательн|стажир\S* без оплат|пробн\S* период/iu, 'испытательный срок допуск к работе после заключения трудового договора'],
  [/переработ|сверхуроч|выходн|задерживаться/iu, 'сверхурочная работа письменное согласие выходные дни'],
  [/на словах|устн|без (?:бумаг|договора)/iu, 'договор заключен в письменной форме несоблюдение письменной формы'],
  [/жив[уе]т? дальше|после (?:окончания|истечения) срока|срок\S* .{0,20}(?:закончил|ист[её]к|вышел)|автоматическ\S* продл|продлева/iu, 'продолжает пользоваться имуществом после истечения срока договора возобновленным на неопределенный срок'],
  [/начать работать|выйти на работу|приступ\S* к работе|договор .{0,15}потом/iu, 'допуск к работе лица осуществляется только после заключения трудового договора'],
  [/график|часов|смен(?:а|ы|у)|рабоч\S* недел/iu, 'нормальная продолжительность рабочего времени часов в неделю'],
  [/перевести|перевод|друг\S* (?:филиал|город|точк)/iu, 'перевод работника на другую работу допускается с согласия работника'],
  [/отпуск/iu, 'продолжительность основного оплачиваемого ежегодного трудового отпуска двадцать четыре календарных дня'],
  [/уволи|уволь/iu, 'расторжение трудового договора по инициативе'],
  [/конкурент|аналогичн\S* компани/iu, 'договор о неконкуренции'],
  [/(?:сбор|комисси|плат[ау])\S* за (?:рассмотр|выдач|обслуж|заявк|оформл)|сервисн\S* сбор|комисси/iu, 'взимать с заемщика любые платежи за исключением вознаграждения и неустойки'],
  [/мфо|микро(?:кредит|за[её]м)/iu, 'микрофинансовая организация микрокредит'],
  [/процент|переплат/iu, 'вознаграждение ставка'],
  [/досрочн\S* (?:погаш|возвр|верн|выпл)|раньше/iu, 'досрочно возвратить начислять вознаграждение только за фактическое количество дней пользования'],
  [/(?:дал|взял|брать|дать|занял)\S* .{0,12}в долг|долг|за[её]м|займ/iu, 'предмет займа возвратить займодатель заемщик требование о возврате'],
  [/коллектор|прода\S* долг|переда\S* долг/iu, 'уступка права требования третьему лицу коллекторскому агентству'],
  [/годов\S* ставк|гэсв/iu, 'годовая эффективная ставка вознаграждения указывать в договоре'],
  [/курс|обучен|урок|заняти|репетитор|школ/iu, 'возмездное оказание услуг по обучению'],
  [/абонемент|фитнес|тренаж|спортзал|клуб|подписк/iu, 'возмездное оказание услуг'],
  [/(?:деньги|оплат|предоплат|стоимост|плат)\S*.{0,40}не (?:возвра|верн|отда)|не (?:возвра|верн|отда)\S*.{0,40}(?:деньг|оплат|предоплат|стоимост|плат)|вернуть деньги|отказ\S* от/iu, 'не возвращать уплаченную денежную сумму отказ заказчика от исполнения договора оплата фактически понесенных расходов'],
  [/не отвечает|не нес[её]т ответственност|травм|вред/iu, 'освобождение ограничение ответственности причинение вреда жизни здоровью имуществу потребителя'],
  [/навяз|обязан\S* (?:оформить|купить)|страховк/iu, 'навязанные дополнительные возмездные товары услуги'],
  [/фото|видео|съ[её]мк|реклам/iu, 'использование изображения лица без его согласия'],
  [/персональн\S* данн|сообщать о (?:долг|задолж)|родственник|коллег/iu, 'распространение персональных данных с согласия субъекта третьим лицам'],
  [/(?:прокат|арендован)\S*.{0,30}раньше|раньше.{0,30}прокат/iu, 'досрочного возврата имущества нанимателем возвращает соответствующую часть полученной платы'],
  [/прокат|самокат|велосипед|напрокат/iu, 'договор проката наймодатель наниматель'],
  [/рассрочк/iu, 'товар проданный в кредит рассрочка платежа'],
  [/задержива|затягива|не успе|срок\S* .{0,20}(?:сорв|переносит|не устан|не гарант)/iu, 'сроки выполнения работы оказания услуги нарушение сроков'],
  [/размер|фасон|не подош|обменя/iu, 'обмен товара надлежащего качества четырнадцати дней'],
  [/не (?:заплат|плат|оплач|оплат)|не понрави/iu, 'обязан оплатить оказанные услуги выполненную работу в сроки и порядке'],
  [/гарант|брак|недостатк|неисправн|(?:телефон|ноутбук|товар|техник|приставк)\S*.{0,30}слома|слома\S*.{0,30}(?:телефон|ноутбук|товар)/iu, 'товар ненадлежащего качества недостатки гарантийный срок безвозмездное устранение'],
  [/обременен|залог|арест/iu, 'товар свободный от прав третьих лиц обременение'],
  [/общежити/iu, 'общежитие проживание найм жилища'],
  [/(?:не обраща|отказ\S* от права обраща|нельзя)\S*.{0,20}суд/iu, 'право на судебную защиту отказ от права на обращение в суд недействителен'],
  [/дизайн|логотип|авторск|права на результат/iu, 'исключительные имущественные права автора произведение договор заказ'],
  [/аванс|задат/iu, 'задатка задатком задаток аванса аванс ответственна за неисполнение договора'],
  [/смет/iu, 'смета превышение увеличение цены работ'],
];

const STOP = new Set(('и в во на по с со за от до для при или а но не что как это его ее их быть если только также один два при том без может могут можно '
  + 'свой свою своей своего своему своим который которые которых которого лицо лица статья статьи статьей пункт пункта пунктом часть части настоящий настоящего настоящей кодекса кодексом закона законом '
  + 'республики казахстан иное иные либо случае случаях том числе предусмотренных предусмотренным предусмотрено '
  + 'және мен бен пен үшін немесе бойынша болып егер осы қазақстан республикасының заңының кодексінің баптың тармағында').split(' '));
const ENDING = /(?:иями|ями|ами|ией|иям|ием|иях|ого|его|ому|ему|ыми|ими|ешь|ете|йте|ать|ять|ить|еть|ает|яет|ует|ают|яют|уют|ится|ался|или|ыла|ена|ено|ены|ала|ило|ала|ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|юю|ых|их|ым|им|ом|ем|ам|ям|ах|ях|ов|ев|ей|ия|ии|ию|ье|ьи|ью|ит|ат|ят|ут|ют|ет|ла|ло|ли|а|я|о|е|ы|и|у|ю|ь|й)$/u;

function stem(word) {
  if (/[әғқңөұүһі]/u.test(word)) return word.slice(0, 6);
  let out = word.replace(/(?:ся|сь)$/u, '');
  for (let i = 0; i < 2 && out.length > 4; i++) {
    const cut = out.replace(ENDING, '');
    if (cut.length < 3 || cut === out) break;
    out = cut;
  }
  return out.replace(/нн$/u, 'н').slice(0, 9);
}
export const words = text => (text.toLowerCase().replaceAll('ё', 'е').match(/\p{L}{3,}/gu) || []).filter(word => !STOP.has(word)).map(stem);

const KAZAKH = /[әғқңөұүһі]/iu;
const POINT = /^\d+(?:-\d+)?\.\s/;
const LIST = /^\d+(?:-\d+)?\)\s/;

// A passage is one paragraph of an article. An item of a list keeps the opening line of the
// list ("may not:"), because without it the meaning is reversed.
function passages(paragraphs) {
  const out = [];
  let lead = '';
  for (const text of paragraphs) {
    if (POINT.test(text) || !LIST.test(text)) lead = '';
    if (/:$/.test(text)) { lead = text; continue; }
    out.push(lead && LIST.test(text) ? `${lead} ${text}` : text);
  }
  return out;
}

// Which acts can apply to which contract, and how much each is preferred.
const SCOPE = {
  rent: { CCS: 1, HO: 0.8, CCG: 0.8, CP: 0.5 },
  job: { LC: 1, PD: 0.6, CCG: 0.4 },
  loan: { MF: 1, CCS: 0.7, CCG: 0.7, PD: 0.7 },
  other: { CCS: 1, CP: 1, CCG: 0.9, PD: 0.7, HO: 0.6, ED: 0.6, MF: 0.5, LC: 0.5 },
};
// Rules for state bodies, licences and special sectors never answer a question about a contract
// between two people. Chapters of the Civil Code are given by article numbers.
const RELEVANT = {
  CCG: n => (n >= 8 && n <= 26) || (n >= 141 && n <= 187) || n >= 268,
  CCS: n => (n >= 406 && n <= 457) || (n >= 458 && n <= 475) || (n >= 540 && n <= 564) || (n >= 585 && n <= 650) || (n >= 683 && n <= 687) || (n >= 715 && n <= 728) || (n >= 917 && n <= 950) || (n >= 971 && n <= 1000),
  LC: n => (n >= 21 && n <= 147),
  MF: n => n >= 3 && n <= 10,
  CP: n => n >= 7 && n <= 42,
  HO: n => (n >= 12 && n <= 30) || (n >= 80 && n <= 117),
  ED: n => (n >= 26 && n <= 49) || (n >= 61 && n <= 64),
  PD: n => n >= 5 && n <= 25,
};

let base = null;
function load() {
  if (base) return base;
  const { laws, editions } = JSON.parse(readFileSync(file, 'utf8'));
  const byId = new Map(laws.map(law => [`${law.act}-${law.n}`, law]));
  const index = {};
  for (const lang of ['ru', 'kk']) {
    const docs = [], seen = new Map();
    for (const [id, law] of byId) {
      if (!RELEVANT[law.act](parseInt(law.n, 10))) continue;
      const title = words(law.title[lang]);
      for (const text of passages(law.text[lang])) {
        const count = new Map(), body = words(text);
        for (const word of [...body, ...title]) count.set(word, (count.get(word) || 0) + 1);
        for (const word of count.keys()) seen.set(word, (seen.get(word) || 0) + 1);
        docs.push({ id, act: law.act, text, count, length: body.length + title.length });
      }
    }
    // word -> passages that contain it, so a search reads only those
    const lookup = new Map();
    docs.forEach(doc => { for (const word of doc.count.keys()) { if (!lookup.has(word)) lookup.set(word, []); lookup.get(word).push(doc); } });
    const idf = new Map([...seen].map(([word, n]) => [word, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))]));
    index[lang] = { lookup, idf, average: docs.reduce((sum, doc) => sum + doc.length, 0) / docs.length };
  }
  base = { byId, editions, index };
  return base;
}

// The chapter written for this kind of contract goes before general rules.
const SPECIAL = {
  rent: (act, n) => act === 'CCS' && ((n >= 540 && n <= 564) || (n >= 601 && n <= 603)),
  loan: (act, n) => act === 'MF' && n >= 4 && n <= 9,
  job: (act, n) => act === 'LC' && n <= 123,
};
const K1 = 1.2, B = 0.4;
export function searchLaws(query, { type = 'other', limit = 5 } = {}) {
  const lang = KAZAKH.test(query) ? 'kk' : 'ru';
  const { lookup, idf, average } = load().index[lang];
  const scope = SCOPE[type] || SCOPE.other;
  const terms = new Map(words(query).map(word => [word, 1]));
  if (lang === 'ru') for (const [when, add] of LEGAL) if (when.test(query)) for (const word of words(add)) if (!terms.has(word)) terms.set(word, 0.6);
  const scores = new Map();
  for (const [word, share] of terms) {
    for (const doc of lookup.get(word) || []) {
      if (!scope[doc.act]) continue;
      const n = doc.count.get(word);
      scores.set(doc, (scores.get(doc) || 0) + share * scope[doc.act] * idf.get(word) * n * (K1 + 1) / (n + K1 * (1 - B + B * doc.length / average)));
    }
  }
  // An article is as good as its best passage.
  const best = new Map();
  for (const [doc, score] of scores) if (score > (best.get(doc.id)?.score || 0)) best.set(doc.id, { id: doc.id, score, passage: doc.text });
  for (const hit of best.values()) {
    const [act, n] = hit.id.split('-');
    if (SPECIAL[type]?.(act, Number(n))) hit.score *= 1.3;
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

// Articles for a whole contract. Reciprocal ranks are added up, so an article that is first
// for one clause is kept even when its raw score is low.
export function retrieveLaws(text, { limit = 24 } = {}) {
  const type = contractType(text);
  const found = new Map();
  for (const clause of [text.slice(0, 300), ...clauses(text)]) {
    searchLaws(clause, { type, limit: 4 }).forEach(({ id, passage, score }, rank) => {
      const hit = found.get(id) || { id, weight: 0, passages: new Map() };
      hit.weight = Math.max(hit.weight, 1 / (rank + 1)) + 0.01 * Math.min(score, 30) / 30;
      hit.passages.set(passage, Math.max(hit.passages.get(passage) || 0, score));
      found.set(id, hit);
    });
  }
  const hits = [...found.values()].sort((a, b) => b.weight - a.weight).slice(0, limit)
    .map(({ id, passages: list }) => ({ id, passages: [...list].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([passage]) => passage) }));
  // The hand-checked rules for this kind of contract are always included.
  const checked = Object.keys(LAW_REFS).filter(id => type === 'other' || LAW_REFS[id].topic === type || LAW_REFS[id].topic === 'any');
  return { type, hits, ids: [...new Set([...checked, ...hits.map(hit => hit.id)])] };
}

const cut = (text, max) => text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, '') + '…';

// What the model reads: the short checked rule where there is one, and official wording.
export function lawsForPrompt(ids, hits = []) {
  const { byId } = load();
  const found = new Map(hits.map(hit => [hit.id, hit.passages]));
  return ids.map(id => {
    const law = byId.get(id), ref = LAW_REFS[id];
    const text = [ref && ref.rule.en, ...(found.get(id) || []).map(passage => `official text: "${cut(passage, 700)}"`)].filter(Boolean).join(' ');
    return `${id} | ${ACTS[law.act].name.en}, Article ${law.n}, ${law.title.ru} | ${text}`;
  }).join('\n');
}

// Title and official wording for the report, for articles without a hand-written summary.
// Of a long article it shows the paragraph that is closest to the clause.
export function lawDetails(items, lang = 'ru') {
  const { byId, index } = load();
  const out = {};
  for (const { id, clause = '' } of items) {
    const law = byId.get(id);
    if (!law || LAW_REFS[id] || out[id]) continue;
    const kk = lang === 'kk' && law.text.kk.length > 0, own = kk ? 'kk' : 'ru';
    const terms = new Set(words(clause));
    if (own === 'ru') for (const [when, add] of LEGAL) if (when.test(clause)) for (const word of words(add)) terms.add(word);
    let text = law.text[own][0], best = 0;
    for (const passage of passages(law.text[own])) {
      const score = [...new Set(words(passage))].reduce((sum, word) => sum + (terms.has(word) ? index[own].idf.get(word) || 0 : 0), 0);
      if (score > best) { best = score; text = passage; }
    }
    out[id] = { title: law.title[own], text: cut(text, 420) };
  }
  return out;
}
export const lawEditions = () => load().editions;
export function lawCounts() {
  const { byId } = load();
  return {
    acts: new Set([...byId.values()].map(law => law.act)).size,
    stored: byId.size,
    searched: [...byId.values()].filter(law => RELEVANT[law.act](parseInt(law.n, 10))).length,
    explained: Object.keys(LAW_REFS).length,
  };
}
