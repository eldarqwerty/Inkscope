import { matchQuotes } from './evidence.js';

export const fields = {
  rent: ['rent', 'deposit', 'lateRent'],
  loan: ['principal', 'withheld', 'interest', 'term', 'lateLoan'],
  job: ['salary'],
};
export const impactKeys = Object.values(fields).flat();
const rates = new Set(['lateRent', 'lateLoan', 'interest']);

// A cap or grace period changes what a late payment costs, and it often sits in a
// different clause from the rate. People word caps in too many ways to list, so the
// main check is structural: a second sentence about the late penalty means the simple
// formula may not hold. Then no late-fee amount is shown, because an omitted number is
// safer than a wrong one.
export const LATE = /(?<!\p{L})пен(?:я|и|ю|ей|е)(?!\p{L})|неустойк|опоздан|штрафн\S* санкц|late (?:fee|charge|payment)|penalt(?:y|ies)|өсімпұл|тұрақсыздық айыб/iu;
const FINE = /штраф|айыппұл/iu;
const LIMIT = new RegExp([
  "(?:not|never|n't) (?:to )?exceed", 'no(?:t)? (?:be )?(?:more|greater|higher) than', '(?<!\\p{L})cap(?:s|ped)?(?!\\p{L})',
  '(?<!no )maximum', 'ceiling', '(?<!\\p{L})(?<!without |no )limit(?:ed)?(?!\\p{L})', '(?<!\\p{L})up to (?:KZT|₸|\\d)',
  'не (?:более|больше|свыше|выше)', 'не (?:\\p{L}+ )?превыш', 'максим', 'предел', 'потолок', 'лимит', '(?<!не |без )огранич',
  'аспа(?:й|у)', 'артық (?:\\p{L}+ )?(?:емес|болма)', 'шекте(?:л|у)', 'шегі', 'ең (?:көп|жоғары)',
].join('|'), 'iu');
const GRACE = /grace period|льготн|не начисля|начиная с|(?<!\p{L})со? \p{L}+ дня|from (?:the )?(?:day|\w+ day)|after (?:the )?\w+ day|есептелмей|бастап/iu;
const BENIGN_REST = /^\s*(?:просрочки|опоздания|of delay|overdue|late|кешіктіру\S*)(?!\p{L})/iu;
const FIGURE = /\d[\d\s.,]*(?:₸|KZT|тенге|теңге|%|(?:calendar |business |календарн\S* |рабоч\S* )?(?:days?|дн|день|күн))|(?:₸|KZT)\s*\d/iu;
const OTHER_SUBJECT = /аренд|депозит|залог|(?<!\p{L})rent(?!\p{L})|deposit|жалдау|кепіл/iu;
const OTHER_PENALTY = /расторж|расторг|terminat|шартты \p{L}*\s*(?:тоқтат|бұз)/iu;

export function penaltyLimited(quote, source = '') {
  const flat = value => value.replace(/\s+/g, ' ').trim();
  const rate = flat(quote);
  const conditional = part => LIMIT.test(part) || GRACE.test(part);
  if (conditional(rate)) return true;
  const text = flat(source);
  const at = text.indexOf(rate);
  if (!text || at < 0) return false;

  // Check the rest of the quoted sentence, then every other sentence.
  const split = value => value.split(/(?<=[.;!?]) (?=[\p{Lu}\d•–-])/u).filter(part => /\p{L}/u.test(part));
  const after = text.slice(at + rate.length);
  const ownEnd = /[.;!?]$/.test(rate) ? 0 : (after.search(/[.;!?](?: (?=[\p{Lu}\d•–-])|$)/u) + 1 || after.length);
  const rest = after.slice(0, ownEnd);
  // The excerpt stopped mid-sentence: whatever follows may change the rate.
  if (/\p{L}/u.test(rest.replace(BENIGN_REST, ''))) return true;

  const following = split(after.slice(ownEnd));
  if ([...split(text.slice(0, at)), ...following].some(part =>
    (LATE.test(part) && !OTHER_PENALTY.test(part)) || (FINE.test(part) && conditional(part)))) return true;
  // "The total may not exceed 10 000 ₸" right after the rate, without naming the penalty.
  return following.slice(0, 2).some(part => LIMIT.test(part) && FIGURE.test(part) && !OTHER_SUBJECT.test(part));
}

// Models often return "220000" or "220 000 тенге" for a quoted "220 000". Take the figure
// as the quote writes it. A figure that the quote does not contain is still rejected.
function literalInQuote(literal, quote) {
  if (quote.includes(literal) && /^[\d.,\s]+$/.test(literal)) return literal;
  const digits = literal.replace(/₸|KZT|тенге|теңге|[\s,]/giu, '');
  if (!/^\d{4,}$/.test(digits)) return literal;
  const tokens = quote.match(/\d{1,3}(?:[ ,\u00a0\u202f]\d{3})+(?!\d)|\d+/g) || [];
  return tokens.find(token => token.replace(/[\s,]/g, '') === digits) || literal;
}

// Read the literal token from the evidence. Only support simple KZT amounts,
// percentages and whole days. Unclear terms are omitted from calculations.
function parseAmount(key, literal, quote) {
  if (!literal || !quote.includes(literal)) return null;
  // A clause number can have the same literal as its rate (e.g. 2. ... 2%).
  for (let at = quote.indexOf(literal); at >= 0; at = quote.indexOf(literal, at + 1)) {
    const result = parseToken(key, literal, quote, at);
    if (result !== null) return result;
  }
  return null;
}

export function parseToken(key, literal, quote, at) {
  const before = quote.slice(0, at);
  // "220 000,00" is a whole amount written with zero tiyn.
  const after = quote.slice(at + literal.length).replace(rates.has(key) ? /$^/ : /^[.,]00(?!\d)/, '');
  if (/[\d.,−-]$|\d[ \u00a0\u202f]$/.test(before) || /^\d|^[.,]\d|^[ \u00a0\u202f]\d{3}/.test(after)) return null;
  if (rates.has(key)) {
    if (!/^\d{1,3}([.,]\d{1,6})?$/.test(literal) || !/^\s*%/.test(after)) return null;
    const daily = /\bdaily\b|\b(?:per|each|every) day\b|кажд\S* день|в (?:день|сутки)|ежедневно|әр күн|тәулігіне|күніне/iu;
    const basis = key === 'lateRent'
      ? /monthly rent|месячн\S* (?:арендн\S* )?плат|айлық (?:жалдау )?ақы/iu
      : /(?:loan amount|original principal)|сумм\S* (?:микрокредита|займа|кредита)|(?:микрокредит|қарыз) сома/iu;
    const conditional = /grace period|starting from|not (?:more than|exceeding)|capped at|не (?:более|свыше)|начиная с|льготн|аспайтын|бастап/iu;
    if (conditional.test(quote)) return null;
    if (!daily.test(quote) || !basis.test(quote) || (quote.match(/%/g) || []).length !== 1) return null;
    const value = Number(literal.replace(',', '.'));
    return value <= 100 ? value : null;
  }
  if (key === 'term') {
    return /^\d{1,4}$/.test(literal) && Number(literal) > 0 && Number(literal) <= 3650
      && /^\s+(?:calendar |календарн[а-я]+ |күнтізбелік )?(?:days?\b|день|дн|күн)/iu.test(after) ? Number(literal) : null;
  }
  if (!/(?:₸|\bKZT)\s*$/iu.test(before) &&
      !/^\s*(?:\([^()\d]{1,120}\)\s*)?(?:₸|KZT\b|тенге|теңге|tenge|тг(?!\p{L}))/iu.test(after)) return null;
  if (key === 'deposit' && !/deposit|депозит|обеспечительн|залог|кепіл/iu.test(quote)) return null;
  if (key === 'principal' && !/loan|principal|микрокредит|за[её]м|займ|қарыз|несие/iu.test(quote)) return null;
  if (key === 'withheld' && !/withheld|deducted|удерж|ұстала/iu.test(quote)) return null;
  if (['rent', 'salary'].includes(key) && !/month|месяц|месячн|айына|ай сайын|айлық/iu.test(quote)) return null;
  if (!/^(?:\d+|\d{1,3}(?:[ ,\u00a0\u202f]\d{3})+)$/.test(literal)) return null;
  const value = Number(literal.replace(/[,\s]/g, ''));
  return value <= 1e10 ? value : null;
}

export function financialTerms(type, entries, source) {
  if (!Object.hasOwn(fields, type) || !Array.isArray(entries)) return {};
  const rows = entries.filter(row => row && fields[type].includes(row.key)
    && typeof row.literal === 'string' && typeof row.quote === 'string'
    && row.quote.length >= 8 && row.quote.length <= 700).slice(0, 30);
  const matches = source ? matchQuotes(source, rows) : [];
  const terms = {};
  const seen = new Set();
  rows.forEach(({ key, literal, quote }, i) => {
    if (seen.has(key)) {
      delete terms[key];
      return;
    }
    seen.add(key);
    const hit = matches[i];
    if (source && !hit) return;
    const excerpt = hit ? source.slice(hit.start, hit.end) : quote;
    if (['lateRent', 'lateLoan'].includes(key) && penaltyLimited(excerpt, source)) return;
    const value = parseAmount(key, literalInQuote(literal.trim(), quote), quote);
    if (value !== null) terms[key] = { value, quote: excerpt, matched: Boolean(hit) };
  });
  return terms;
}

// All amounts in whole tenge. Round only after applying the full period.
export function scenarios(terms, days) {
  const v = Object.fromEntries(Object.entries(terms).map(([k, term]) => [k, term.value]));
  const rows = [];
  const add = (key, amount, inputs, variable = false) => {
    if (Number.isFinite(amount) && amount >= 0) rows.push({ key, amount: Math.round(amount), inputs, variable });
  };
  add('moveIn', v.rent + v.deposit, ['rent', 'deposit']);
  add('received', v.principal - v.withheld, ['principal', 'withheld']);
  add('repayment', v.principal * (1 + v.interest * v.term / 100), ['principal', 'interest', 'term']);
  if (Number.isInteger(days) && days >= 0 && days <= 365) {
    add('rentLate', v.rent * v.lateRent * days / 100, ['rent', 'lateRent'], true);
    add('loanLate', v.principal * v.lateLoan * days / 100, ['principal', 'lateLoan'], true);
    if (v.term === undefined || days <= v.term) {
      add('accrual', v.principal * v.interest * days / 100, ['principal', 'interest'], true);
    }
    if (days <= 12) add('earnings', v.salary * days, ['salary'], true);
  }
  return rows;
}
