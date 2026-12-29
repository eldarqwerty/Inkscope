// Second look at what the model returned, with fixed checks and no AI.
// 1. Article: a real article can still be about something else. If the clause has none of the
//    subject of the cited article, the link is replaced by the right one, or removed when it
//    only came from the search.
// 2. Status: "violates" stays only for articles that set a hard limit.
// 3. Fair clauses: a mark is removed only when every sentence it covers is plainly within the
//    law or good for the reader, for example a 3-month probation. When in doubt the mark stays.
// The checks read Russian. Marks on Kazakh and English clauses only get the status check.
import { clauses, contractType } from '../../shared/lawSearch.js';
import { findRisks, isMicroloan, sentences } from '../../shared/riskRules.js';
import { searchLaws } from './search.js';

const PENALTY = /пен[яюией](?!\p{L})|неустойк|штраф|просроч|опоздан|задержк/iu;
const REPAIR = /ремонт|почин|чинит|замен|слома|полом|неисправн|труб|сантехник|бойлер|батаре|радиатор|проводк|техник|стояк|стиральн|холодильник|плит[аыуе](?!\p{L})|(?<!\p{L})кран|розетк|окн[ао]|мебел|перестал\S* работать|вышел из строя|вышедш\S* из строя/iu;
const LEAVE = /высел|освобо|расторг|расторж|покида|покинуть|съех|съезж|прекра|отказаться от (?:исполнения )?договора/iu;

// The subject each hand-checked article is about.
const SUBJECT = {
  'LC-28': /должност|обязанност|место работы|услови|срок/iu,
  'LC-29': /конкур|аналогичн|(?:увол|уход|расторж|прекращ)\S*[^;]*работа/iu,
  'LC-33': /измен|меня|подпис|экземпляр|договор|стажиров|допус|приступ|оформ/iu,
  'LC-36': /испыт|проверочн|пробн|стажиров/iu,
  'LC-38': /перев(?:од|ест|ед)/iu,
  'LC-56': /увол|уход|уйти|расторг|расторж|прекра/iu,
  'LC-68': /час|смен|недел|график|режим/iu,
  'LC-77': /сверхуроч|выходн|праздн|переработ|задерж|после смены|суббот|воскресен/iu,
  'LC-88': /отпуск|отдых|отгул/iu,
  'LC-113': /зарплат|заработн|оклад|расч[её]т|аванс|выплат|деньги/iu,
  'LC-115': /удерж|вычит|вычет|снима|штраф|высчит|возмещ|ущерб|недостач/iu,
  'CCG-8': /(?<!\p{L})суд|(?<!\p{L})иск|отказ\S* от прав/iu,
  'CCG-297': PENALTY,
  'CCG-401': /односторонн|измен|меня|расторг|расторж|прекра|уведом|повы[шс]|увелич|сво\S* решени|без (?:\S+ ){0,2}соглас/iu,
  'CCS-545': /неопредел[её]нн|бессрочн|срок\S* не/iu,
  'CCS-546': /(?:плат|цен|стоимост|аренд)/iu,
  'CCS-552': REPAIR,
  'CCS-553': /ремонт|чист|уборк|содерж|мелк|поддерж/iu,
  'CCS-555': /улучшен|ремонт/iu,
  'CCS-556': LEAVE,
  'CCS-558': /продл|пролонг|(?:окончан|истечен)\S* срок/iu,
  'CCS-561': /депозит|залог|обеспечительн|гарантийн|поврежд|износ|состоян|царапин/iu,
  'CCS-601': /устн|письм|на словах/iu,
  'CCS-725-1': PENALTY,
  'MF-4': /измен|меня|ставк|услови|досрочн|раньше|процент|вознагражд|гэсв/iu,
  'MF-5': /ставк|гэсв|процент|вознагражд/iu,
  'MF-6': PENALTY,
  'MF-7': /комисс|сбор|плат|тенге|ставк|процент|досрочн|раньше|удерж/iu,
  'MF-9': /досрочн|раньше|погас/iu,
  'PD-15': /данн|сведени|сообщ|рассказ|переда|звон|контакт|родствен|коллег/iu,
};

// The article to use when the cited one does not fit. Narrower than SUBJECT, first match wins.
const NO_COURT = [/(?:отказ|теря|лиша)\S*[^;]{0,60}(?:(?<!\p{L})суд|(?<!\p{L})иск)|не (?:вправе|может|обраща)[^;]{0,30}(?<!\p{L})суд/iu, 'CCG-8'];
const CHANGE = /(?:измен|поменя|меня)\S*[^;]{0,40}услови|услови\S*[^;]{0,40}(?:измен|поменя|меня)/iu;
const RISE = /(?:повы[шс]|поднима|поднят|увелич|пересм|дорожа|измен|меня)/iu;
const RIGHT = {
  rent: [NO_COURT, [/депозит|залог|обеспечительн|гарантийн\S* взнос/iu, 'CCS-561'],
    [text => PENALTY.test(text) && /%|процент/iu.test(text), 'CCG-297'],
    [text => LEAVE.test(text) && /(?:наймодат|арендодат|хозя|собственник|владел)\S*[^;]{0,40}(?:вправе|может|требу)|требовани\S* (?:наймодат|арендодат|хозя|собственник|владел)/iu.test(text), 'CCS-556'],
    [text => RISE.test(text) && /плат[ауые]|цен[ауы]|стоимост|аренд[ауы]/iu.test(text), 'CCS-546'],
    [text => REPAIR.test(text) && /жил|нанимат|арендатор|квартирант/iu.test(text), 'CCS-552'], [CHANGE, 'CCG-401']],
  job: [NO_COURT, [/испыт|проверочн|пробн\S* период/iu, 'LC-36'], [/конкурент|аналогичн\S* компани/iu, 'LC-29'],
    [/сверхурочн|переработк|(?:праздник|праздничн|выходн)\S*[^;]*(?:оплач|доплат|обязат)/iu, 'LC-77'],
    [/час\S* в неделю|недел\S*[^;]{0,20}час/iu, 'LC-68'], [/отпуск|отгул/iu, 'LC-88'],
    [text => /удерж|вычит|вычет|высчит|снима/iu.test(text) && /зарплат|заработн|оклад/iu.test(text), 'LC-115'],
    [text => /зарплат|заработн/iu.test(text) && /числ/iu.test(text), 'LC-113'], [CHANGE, 'LC-33']],
  loan: [NO_COURT, [text => PENALTY.test(text) && /%|процент/iu.test(text) && !/досрочн|раньше/iu.test(text), 'MF-6'],
    [/досрочн|раньше срока/iu, 'MF-7'], [/комисси|сбор|(?:плат|тенге|берут)[^;]{0,20}за (?:выдач|рассмотр|оформл|обслуж)|за (?:выдач|рассмотр|оформл|обслуж)/iu, 'MF-7'],
    [/гэсв|эффективн/iu, 'MF-5'], [text => RISE.test(text) && /ставк|процент|вознагражд/iu.test(text), 'MF-7'],
    [text => /долг|задолженн|просроч/iu.test(text) && /родствен|родител|коллег|друз|знаком|сосед|контакт|работодат/iu.test(text), 'PD-15'], [CHANGE, 'MF-4']],
};
// A loan between people or from a bank is outside the microfinance law.
const OUTSIDE = { 'MF-6': 'CCS-725-1', 'MF-5': 'CCS-725-1', 'MF-4': 'CCG-401', 'MF-7': '', 'MF-9': '' };

// Articles with a hard limit or a ban. The others can be changed by the contract or need a court.
const HARD = new Set(['LC-33', 'LC-36', 'LC-38', 'LC-68', 'LC-77', 'LC-88', 'LC-113', 'LC-115', 'MF-4', 'MF-5', 'MF-6', 'MF-7', 'MF-9']);
const SOFT = new Set(Object.keys(SUBJECT).filter(id => !HARD.has(id)));

const test = (rule, text) => rule instanceof RegExp ? rule.test(text) : rule(text);
const russian = text => /[а-я]/iu.test(text) && !/[әғқңөұүһі]/iu.test(text);

const foreign = (sentence, id, type) => !searchLaws(sentence, { type, limit: 8 }).some(hit => hit.id === id);

export function reviewArticle(id, sentence, clause, { type, micro = true, ruleLaw } = {}) {
  const swap = found => !micro && found in OUTSIDE ? OUTSIDE[found] : found;
  const right = place => RIGHT[type]?.find(([when]) => test(when, place))?.[1] || '';
  // The model named no article: only a plain subject in the same sentence is enough.
  if (!id) return ruleLaw || swap(right(sentence));
  const outside = !micro && id.startsWith('MF-');
  const known = SUBJECT[id];
  // One line of a clause can say "it is not returned", so the whole clause may name the subject.
  const fits = !outside && (known ? known.test(sentence) || (known.test(clause) && !right(sentence))
    : !ruleLaw && !foreign(sentence, id, type));
  if (fits) return id;
  if (ruleLaw) return ruleLaw;
  const better = swap(right(sentence) || right(clause));
  // Unusual words are no proof of a mistake: a hand-checked article goes only when the clause is
  // clearly about something else. An article from the search goes when the search disagrees.
  if (!better && !outside && known) return id;
  return better;
}

// ---------- Fair clauses ----------
const number = value => Number(String(value).replace(',', '.'));
const WORDS = { один: 1, одного: 1, два: 2, двух: 2, три: 3, трёх: 3, трех: 3 };
const count = (text, unit) => {
  const found = text.match(new RegExp(`(\\d+|${Object.keys(WORDS).join('|')})\\s*(?:\\([^)]*\\)\\s*)?(?:календарн\\S* |полн\\S* )?${unit}`, 'iu'));
  return found ? WORDS[found[1].toLowerCase()] ?? number(found[1]) : null;
};
const rates = text => [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:%|процент)/giu)].map(m => number(m[1]));
const perDay = /кажд\S* (?:день|сутки)|(?:в|за) (?:день|сутки)/iu;

// Words that make even a normal looking sentence worth a warning.
const DANGER = /без (?:\S+ ){0,3}(?:согласи|согласован|разрешен|уведомл|предупр|объясн|оплат|компенсац|причин)|односторонн|в любое время|в любой момент|по сво\S* (?:усмотрени|желани|решени)|не (?:возвраща|верн|отда|оплачива|компенсир|возмеща)|не объясня|удержива\S*[^;]*штраф|безусловн|независимо от вины/iu;

const FAIR = {
  any: [
    text => /измен\S*[^;]*(?:письменн|дополнительн\S* соглашени)[^;]*(?:обе\S* сторон|сторонами)/iu.test(text),
    text => /спор|разноглас/iu.test(text) && /переговор/iu.test(text) && /суд/iu.test(text) && !/только|отказ|третейск|арбитраж/iu.test(text),
    text => /в (?:двух|2|трёх|трех) экземплярах/iu.test(text),
    text => /непреодолим/iu.test(text) && /стороны/iu.test(text),
  ],
  rent: [
    text => PENALTY.test(text) && perDay.test(text) && rates(text).length === 1 && rates(text)[0] <= 0.1 && !/всей|общей|полной|не менее/iu.test(text),
    text => /(?:капитальн|крупн)\S* ремонт/iu.test(text) && /(?:выполня|производ|дела|остаётся за|за сч[её]т)\S*[^;]*(?:наймодат|арендодат|хозя|собственник|владел)|(?:наймодат|арендодат|хозя|собственник|владел)\S*[^;]*(?:выполня|производ|дела|за свой сч[её]т)/iu.test(text) && !/нанимател\S* (?:выполня|производ|оплач|дела)\S* (?:текущ\S* и )?(?:капитальн|крупн)/iu.test(text),
    text => /плат|стоимост/iu.test(text) && /не (?:меня|повыша|увеличива|подлежит измен)|неизменн|зафиксир|фиксирован/iu.test(text) && !/кроме|если|за исключением/iu.test(text),
    text => /депозит|залог/iu.test(text) && /возвра(?:щ|т)|отда/iu.test(text) && ((count(text, 'дн') ?? 99) <= 30 || /в (?:тот же )?день/iu.test(text)) && !/если|кроме|удерж|за вычетом/iu.test(text),
    text => /посещ|осматр|осмотр|проверя|визит/iu.test(text) && /предупред|предупрежда|согласовав|договор[её]нност/iu.test(text) && !/штраф/iu.test(text) && (/по (?:\S+ )?(?:согласовани|договор[её]нност)|согласовав/iu.test(text) || !/час(?!т)|минут/iu.test(text)),
    text => /(?:нельзя|не вправе|не может|запрещ)\S*[^;]*(?:сдава|пересда|поднайм|поднаём|субаренд)/iu.test(text) && !/штраф/iu.test(text),
  ],
  job: [
    text => /испыт/iu.test(text) && ((count(text, 'месяц') ?? 99) <= 3 || (count(text, 'дн') ?? 999) <= 90) && !/продл|уменьш|ниже|меньше|%/iu.test(text),
    text => /зарплат|заработн\S* плат|расч[её]т/iu.test(text) && /следующ/iu.test(text) && !/увол|штраф|продаж/iu.test(text) && (days => days.length > 0 && Math.max(...days) <= 10)([...text.matchAll(/(\d{1,2})(?:-?го)?\s*числ/giu)].map(m => number(m[1]))),
    text => /отпуск/iu.test(text) && (count(text, 'дн') ?? 0) >= 24 && !/не раньше|через|уведом|отзыв|дели/iu.test(text),
    text => (hours => hours !== null && hours <= 40)(count(text, 'час\\S* в неделю')) && !/не менее|минимум|сверх/iu.test(text),
    text => /сверхурочн/iu.test(text) && /с (?:письменного )?согласия|по (?:письменному )?согласию/iu.test(text) && /оплач|только/iu.test(text),
    text => /удерж/iu.test(text) && /налог|решени\S* суд/iu.test(text) && !/штраф|ущерб|недостач/iu.test(text),
  ],
  loan: [
    text => /комисси|сбор|плат[её]ж/iu.test(text) && /не (?:взима|бер|начисля|удержива|предусмотр)|комисси\S* (?:\S+ ){0,6}нет/iu.test(text) && !/кроме (?:комисси|сбор)|первы[йхе]/iu.test(text),
    text => /ставк|процент/iu.test(text) && /не (?:увеличива|повыша|меня|может быть увелич|вправе повы)/iu.test(text) && !/кроме|если|за исключением/iu.test(text),
    text => /досрочн|раньше|в любой день/iu.test(text) && /без (?:\S+ ){0,2}(?:комисси|штраф|доплат|дополнительн|неустойк)|комисси\S* (?:\S+ )?нет/iu.test(text) && !/после|кроме/iu.test(text),
    text => PENALTY.test(text) && perDay.test(text) && Math.max(...rates(text).slice(0, 1), 0) > 0 && rates(text)[0] <= 0.5 && /просроченн\S* (?:плат[её]ж|сумм|част)|сумм\S* просроч/iu.test(text) && !/всей|общей|полной|не менее/iu.test(text),
  ],
};
// A right of the stronger side is worth reading, except a visit that is announced.
const POWER = /(?:наймодат|арендодат|хозя|собственник|владел|администраци|работодат|(?<!\p{L})мфо|компани|организаци|кредитор|займодат)\S*[^;]{0,30}(?<!не )(?:вправе|может|имеет право)|засел|подсел|вселит/iu;
export const isFair = (sentence, type) => russian(sentence) && !DANGER.test(sentence)
  && (!POWER.test(sentence) || /посещ|осматр|осмотр|проверя/iu.test(sentence))
  && [...FAIR.any, ...(FAIR[type] || [])].some(rule => rule(sentence));

const squash = text => text.replace(/\s+/g, ' ').trim();
const bare = text => squash(text).replace(/^\d+(?:\.\d+)*[.)]\s+/, '');

export function reviewFlags(text, flags) {
  const type = contractType(text), micro = type !== 'loan' || isMicroloan(text);
  const parts = clauses(text).map(clause => ({ clause: squash(clause), lines: sentences(clause).map(squash) }));
  const risks = findRisks(text, type);
  return flags.flatMap(flag => {
    const quote = bare(flag.quote || '');
    const place = quote.length >= 8 && parts.find(part => part.clause.includes(quote) || quote.includes(part.clause));
    const status = id => !id ? 'none' : flag.lawStatus === 'none' ? 'unclear' : flag.lawStatus === 'violates' && SOFT.has(id) ? 'unclear' : flag.lawStatus;
    if (!place || !russian(quote)) return [{ ...flag, lawStatus: status(flag.lawRefId) }];
    const covered = parts.filter(part => part === place || quote.includes(part.clause)).flatMap(part => part.lines).filter(line => line.includes(quote) || quote.includes(line));
    const near = risks.filter(risk => { const own = squash(risk.quote); return own.includes(quote) || quote.includes(own); });
    if (!near.length && covered.length && covered.every(line => isFair(line, type))) return [];
    const sentence = covered.join(' ') || quote;
    const lawRefId = reviewArticle(flag.lawRefId, sentence, place.clause, { type, micro, ruleLaw: near.find(risk => risk.law)?.law });
    if (lawRefId === flag.lawRefId) return [{ ...flag, lawStatus: status(lawRefId) }];
    // The model graded another article, so only the grade of a fixed rule is kept.
    return [{ ...flag, lawRefId, lawStatus: lawRefId ? near.find(risk => risk.law === lawRefId)?.status || 'unclear' : 'none' }];
  });
}
