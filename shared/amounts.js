import { LATE, fields, financialTerms, parseToken, penaltyLimited } from './impact.js';

// Reads the main amounts from contract text with fixed rules, without AI, so the same
// contract always gives the same numbers.
//
// Contracts mention many sums that are not the rent. Listing every wrong case is
// impossible, so the rule is positive: a sum counts only when it stands next to its
// subject with nothing but neutral words between them ("арендная плата составляет
// 220 000 тенге"). A second sum that could also fit makes the amount unclear, and an
// unclear amount is not shown.

const MONTHLY = /month|месяц|месячн|айына|ай сайын|айлық/iu;
const DEPOSIT = /(?:security )?deposit|(?:страхов\S* )?депозит\S*|обеспечительн\S* (?:плат[её]ж|взнос)\S*|залог\S*|кепіл\S*/iu;
const RENT = new RegExp([
  'арендн\\S* плат\\S*', '(?<!\\p{L})аренд[ау](?!\\p{L})', '(?:стоимост|цен)\\S* (?:аренды|найма)', 'ежемесячн\\S* плат(?:а|ы|у|ой)(?!\\p{L})',
  '(?<!\\p{L})плат(?:а|ы|у|ой) за (?:на[её]м|найм|аренд|проживан|пользован|квартир|жил)\\S*', 'за плату', 'сда[её]тся', '(?<!\\p{L})плата(?= составля| устан)',
  '(?<!\\p{L})rent(?:al)?(?!\\p{L})', 'жалдау (?:ақы|төлем|құн)\\S*', 'жалға (?:алу ақы\\S*|бер\\S*)',
].join('|'), 'iu');
const FINE = /штраф|айыппұл|задерж|(?<!\p{L})fine(?!\p{L})/iu;
const ENDING = /расторж|расторг|terminat|досрочн|early|бұз|мерзімінен бұрын/iu;
const CUT = /удерж|вычет|вычит|deduct|withh?eld|withhold|ұста|шегер/iu;
const FEE = /сбор\S*|комисси\S*|(?<!\p{L})fee(?!\p{L})|алым\S*/iu;

// Words that may stand between the subject and its sum.
const NEUTRAL = new RegExp('^(?:' + [
  '[вназпоку]{1,2}', 'это', 'составля\\S*', 'устан\\S*', 'рав(?:н|ен)\\S*', 'объект\\S*', 'размер\\S*', 'сумм\\S*', 'квартир\\S*', 'жил\\S*', 'помещени\\S*', 'пользован\\S*',
  'проживан\\S*', 'на[её]м|найм\\S*', 'аренд(?:а|ы|у)', 'договор\\S*', 'настоящ\\S*', 'ежемесячн\\S*', 'месячн\\S*', 'кажд\\S*', 'месяц\\S*', 'фиксированн\\S*',
  'гарантийн\\S*', 'обеспечительн\\S*', 'сервисн\\S*', 'работник\\S*', 'за[её]мщик\\S*', 'тенге', 'теңге\\S*', 'тг\\.?', '₸', 'kzt', 'tenge',
  'is|are|of|in|the|an?|to|at|as|for|per|be|shall|will|this|under|amounts?|sum|set|equals?|apartment|premises|agreement|each|every|month(?:ly)?|fixed|payment|fee|service|security',
  'ақысы|жарна\\S*|айына|ай|сайын|айлық|айлықақы|мөлшер\\S*|сома\\S*|құрайды|бойынша|пәтер\\S*|үшін|сервистік|болып|белгілен\\S*|мерзімге',
].join('|') + ')$', 'iu');
// A condition, a return, an extra, a share or the past, said before the subject.
const NOT_THE_SUM = /(?<!\p{L})(?:если|when|if|егер|из|from|без|not?|нет|не|ранее|прежн\S*|прошл\S*|previous\S*|former\S*)(?!\p{L})|возвра|верн|return|refund|қайтар|дополнит|доплат|additional|extra|қосымша|част[ьи]|половин|half|остат|разниц|минимальн|minimum|максимальн|maximum|средн|average|рыночн|market|повы[шс]|увелич|сни[жз]|скидк|increas|reduc|discount|көтер|өсір|төменде|всего|итого|общ\S* сумм|total|жалпы|барлығы/iu;
// A second payment of the same kind: the first figure is then not the whole amount.
const SECOND = /(?<!\p{L})(?:втор(?:ой|ая|ого|ую)|ещ[её]|также|задат\S*|в сч[её]т|или|either|or|second|another|екінші|тағы|немесе)(?!\p{L})/iu;
// What directly follows the sum and changes its meaning.
const OTHER_UNIT = /кв\.? ?м|м²|sq|(?:per|a) (?:day|night|person|year|quarter)|сутки|посуточн|(?:в|за) (?:год|день|неделю|квартал)|человек|шаршы|(?:\d+|дв\S+|тр[иёе]\S*|четыр\S+|шест\S+|two|three|six|екі|үш|алты) (?:месяц|month|ай(?!\p{L}))|перв|последн|first (?!day)|last|бірінші|соңғы|всего срок|весь срок|entire|дол(?:ями|ей)|част(?:ями|ью)|instal|рассрочк|бөліп|жылына/iu;
const EXTRA = /коммунал|интернет|парков|уборк|клининг|мебел|ремонт|страхов|ключ|животн|utilit|internet|parking|cleaning|furnitur|repair|insur|(?<!\p{L})pets?(?!\p{L})|тазала|жөнде|сақтандыр/iu;
const PAY_EXTRA = /преми|бонус|надбавк|доплат|аванс|bonus|allowance|advance|сыйлықақы|үстемеақы/iu;
const NEXT_TO_MONTH = /^\s*(?:\([^()]{1,120}\)\s*)?(?:₸|KZT|тенге|теңге\S*|тг\.?|tenge)?\s*(?:в|за|per|a|each|every|for the)?\s*(?:кажд\S* )?(?:месяц|month|ежемесячн|ай сайын)/iu;

const any = (...list) => text => list.some(re => re.test(text));
const GRANT = /предоставл|выда[её]т|переда[её]т|сумм\S* (?:микрокредита|займа|кредита)|(?<!\p{L})(?:grants?|provides?|lends?|issues?)(?!\p{L})|loan amount|береді|ұсынады/iu;
const LOAN = /сумм\S* (?:микрокредита|займа|кредита)|(?:микро)?кредит(?!ор)\S*|за[её]м(?!щ)\S*|займ\S*|(?:micro)?loan(?: amount)?|қарыз(?! алушы)\S*|несие\S*/iu;
const MONEY_KEYS = {
  rent: { subject: RENT, other: DEPOSIT, monthly: true, drop: any(LATE, FINE, ENDING) },
  deposit: { subject: DEPOSIT, other: any(RENT, /месячн\S* плат/iu), drop: any(LATE, FINE) },
  salary: { subject: /(?<!\p{L})оклад\S*|заработн\S* плат\S*|зарплат\S*|salary|(?<!\p{L})wages?(?!\p{L})|жалақы\S*|айлықақы\S*/iu, monthly: true, drop: any(LATE, FINE, ENDING) },
  principal: { subject: LOAN, needs: GRANT, drop: any(LATE, FINE, ENDING, FEE, DEPOSIT, /стоимост|collateral|pledge/iu) },
  // "удерживает из суммы микрокредита сбор 5 000": where the fee is taken from, not another sum.
  withheld: { subject: FEE, needs: CUT, source: /(?<!\p{L})(?:из|от|from) (?:the )?(?:(?:сумм\S*|выдаваем\S*) )*(?:микрокредита|займа|кредита|(?:micro)?loan(?: amount)?)(?!\p{L})/iu, drop: any(LATE, FINE, ENDING) },
};
// Percentages and days: parseToken already demands the full daily formula or a day count.
const PLAIN_KEYS = {
  term: { subject: LOAN, needs: any(GRANT, /(?<!\p{L})срок|(?<!\p{L})term|мерзім/iu), drop: any(LATE, FINE, ENDING, FEE, /возвра|верн|отказ|уведом|рассмотр|return|refus|cancel|withdraw|notice|қайтар|бас тарт/iu) },
  interest: { subject: /вознагражд|процент|interest|сыйақы/iu, drop: any(LATE, FINE, ENDING) },
  lateRent: { subject: LATE, drop: any(ENDING) },
  lateLoan: { subject: LATE, drop: any(ENDING) },
};
const has = (test, text) => !test || (test instanceof RegExp ? test.test(text) : test(text));
const all = re => new RegExp(re.source, 'giu');

const NUMBER = /\d{1,3}(?:[ ,\u00a0\u202f]\d{3})+(?!\d)|(?<!\d[.,]\d*)\d+(?:[.,]\d+)?/g;
const CURRENCY_AFTER = /^(?:[.,]00(?!\d))?\s*(?:\([^()]{1,120}\)\s*)?(?:₸|KZT|тенге|теңге|tenge|тг(?!\p{L}))/iu;
const CURRENCY_BEFORE = /(?:₸|KZT)\s*$/iu;

const MAX_SENTENCE = 700;

// Sentences keep their place in the source, so a quote is always an exact excerpt.
// A line break inside a sentence (common in PDFs) does not end it.
function sentences(source) {
  const out = [];
  let start = 0;
  const push = end => {
    const part = source.slice(start, end);
    // Longer than any real clause: skip it, so odd input cannot keep the server busy.
    if (part.length <= MAX_SENTENCE && /\p{L}/u.test(part)) out.push({ start: start + part.search(/\S/), end: start + part.trimEnd().length });
    start = end;
  };
  for (const m of source.matchAll(/[.;!?]\s+(?=[\p{Lu}\d•–«"-])|\n\s*(?=\d+(?:\.\d+)*[.)]\s|[•–-]\s|\p{Lu})|\n\s*\n/gu)) push(m.index + m[0].length);
  push(source.length);
  return out;
}

// The part of the sentence around a sum, between commas, colons and joining words.
function partBounds(text, at) {
  let from = 0;
  for (const m of text.matchAll(/[,:;]\s|\s[—–-]\s(?=\p{L})|\s(?:и|а|плюс|and|plus|but|және|ал)\s/giu)) {
    if (m.index >= at) return [from, m.index];
    from = m.index + m[0].length;
  }
  return [from, text.length];
}

const neutral = gap => gap.replace(/\([^()\d]{1,120}\)/g, ' ').replace(/\d+ (?:календарн\S* |calendar |күнтізбелік )?(?:дн|day|күн)\S*/giu, ' ')
  .split(/[\s:"«»—–-]+/).filter(Boolean).every(word => NEUTRAL.test(word));

// Is this sum attached to the subject? Returns true, or false when it is about something else.
function attached(rule, text, at, length) {
  const after = text.slice(at + length);
  const tail = after.replace(CURRENCY_AFTER, '').split(/[,;(]/)[0].trim().split(/\s+/).slice(0, 5).join(' ');
  if (OTHER_UNIT.test(tail) || EXTRA.test(tail) || PAY_EXTRA.test(tail)) return false;
  for (const m of text.matchAll(all(rule.subject))) {
    const end = m.index + m[0].length;
    const [from] = partBounds(text, m.index);
    const lead = rule.source ? text.slice(from, m.index).replace(rule.source, ' ') : text.slice(from, m.index);
    if (NOT_THE_SUM.test(lead) || EXTRA.test(lead)) continue;
    if (end <= at && !/[,;.]\s/.test(text.slice(end, at)) && neutral(text.slice(end, at))) return true;
    // "вносит 100 000 тенге депозита", "KZT 220,000 each month as rent"
    if (m.index >= at + length) {
      const gap = text.slice(at + length, m.index).replace(/^\s*\([^()\d]{1,120}\)/, '');
      const [start] = partBounds(text, at);
      if (!/[,;:()—–]/.test(gap) && neutral(gap) && !NOT_THE_SUM.test(text.slice(start, at))) return true;
    }
  }
  return false;
}

function readMoney(key, source, list) {
  const rule = MONEY_KEYS[key];
  const found = [];
  let unclear = false;
  list.forEach(({ start, end }, i) => {
    let text = source.slice(start, end);
    if (!has(rule.subject, text) || !has(rule.needs, text) || rule.drop(text)) return;
    // "Rent is 220 000 ₸. It is paid monthly by the 5th."
    if (rule.monthly && !MONTHLY.test(text)) {
      const next = list[i + 1];
      const following = next ? source.slice(next.start, next.end) : '';
      if (!MONTHLY.test(following) || /\d\s*(?:₸|тенге|теңге|тг|%)|KZT/iu.test(following) || rule.drop(following)) return;
      text = source.slice(start, next.end);
    }
    if (rule.monthly && /весь срок|равными|entire term|instal/iu.test(text)) return;
    const sums = [...text.matchAll(NUMBER)].filter(m => CURRENCY_AFTER.test(text.slice(m.index + m[0].length)) || CURRENCY_BEFORE.test(text.slice(0, m.index)));
    if (sums.length && SECOND.test(text)) { unclear = true; return; }
    let here = false;
    const rest = [];
    for (const m of sums) {
      // One sum next to two subjects may be their total.
      const shared = rule.other && sums.length === 1 && has(rule.other, text);
      const value = !shared && attached(rule, text, m.index, m[0].length) ? parseToken(key, m[0], text, m.index) : null;
      if (value === null) rest.push(m);
      else { here = true; found.push({ value, quote: text, matched: true }); }
    }
    // Any unexplained second sum makes the amount unclear.
    if (rest.some(m => {
      const [from, to] = partBounds(text, m.index);
      const part = text.slice(from, to);
      if (EXTRA.test(part) || PAY_EXTRA.test(part) || has(rule.other || /$^/, part) || /повы[шс]|увелич|increas|көтер/iu.test(part)) return false;
      return here || (rule.monthly && NEXT_TO_MONTH.test(text.slice(m.index + m[0].length)));
    })) unclear = true;
  });
  return { found, unclear };
}

function readPlain(key, source, list) {
  const rule = PLAIN_KEYS[key];
  const found = [];
  for (const { start, end } of list) {
    const text = source.slice(start, end);
    if (!has(rule.subject, text) || !has(rule.needs, text) || rule.drop(text)) continue;
    for (const m of text.matchAll(NUMBER)) {
      const value = parseToken(key, m[0], text, m.index);
      if (value !== null) found.push({ value, quote: text, matched: true });
    }
  }
  return { found, unclear: false };
}

export function readTerms(type, source) {
  const terms = {}, unclear = [];
  if (!source || !Object.hasOwn(fields, type)) return { terms, unclear };
  const list = sentences(source);
  for (const key of fields[type]) {
    const { found, unclear: second } = (MONEY_KEYS[key] ? readMoney : readPlain)(key, source, list);
    if (second) unclear.push(key);
    else if (!found.length) continue;
    else if (found.some(term => term.value !== found[0].value)
      || (key.startsWith('late') && penaltyLimited(found[0].quote, source))) unclear.push(key);
    else terms[key] = found[0];
  }
  return { terms, unclear };
}

// Rules first. The model only fills what the rules did not find, and never overrides
// a figure that the contract itself makes unclear.
export function contractTerms(type, entries, source) {
  const { terms, unclear } = readTerms(type, source);
  const merged = { ...financialTerms(type, entries, source), ...terms };
  for (const key of unclear) delete merged[key];
  return merged;
}
