import { matchQuotes } from './evidence.js';

const fields = {
  rent: ['rent', 'deposit', 'lateRent'],
  loan: ['principal', 'withheld', 'interest', 'term', 'lateLoan'],
  job: ['salary'],
};
export const impactKeys = Object.values(fields).flat();
const rates = new Set(['lateRent', 'lateLoan', 'interest']);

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

function parseToken(key, literal, quote, at) {
  const before = quote.slice(0, at);
  const after = quote.slice(at + literal.length);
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
      !/^\s*(?:\([^()\d]{1,120}\)\s*)?(?:₸|KZT\b|тенге|теңге)/iu.test(after)) return null;
  if (key === 'deposit' && !/deposit|депозит|обеспечительн|залог|кепіл/iu.test(quote)) return null;
  if (key === 'principal' && !/loan|principal|микрокредит|за[её]м|займ|қарыз|несие/iu.test(quote)) return null;
  if (key === 'withheld' && !/withheld|deducted|удерж|ұстала/iu.test(quote)) return null;
  if (['rent', 'salary'].includes(key) && !/month|месяц|айына|ай сайын|айлық/iu.test(quote)) return null;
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
    const value = parseAmount(key, literal.trim(), quote);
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
