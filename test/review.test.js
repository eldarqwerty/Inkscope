import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleAnalysis } from '../src/samples.js';
import { financialTerms, scenarios } from '../shared/impact.js';
import { proposals, applyEdit, compareEdits } from '../shared/revision.js';
import { changedAmounts } from '../shared/rules.js';

test('nine prepared reports use exact source clauses and calculate the same amounts', () => {
  for (const lang of ['en', 'ru', 'kk']) {
    for (const [id, expected] of Object.entries({
      rent: [440000, 44000], loan: [145500, 163500, 15000, 4500], job: [2800000],
    })) {
      const report = sampleAnalysis(id, lang);
      for (const term of Object.values(report.financialTerms)) {
        assert.ok(term.matched && report.sourceText.includes(term.quote));
      }
      assert.deepEqual(scenarios(report.financialTerms, 10).map(r => r.amount), expected);
      const edits = proposals(report);
      let draft = report.sourceText;
      for (const edit of edits) {
        draft = applyEdit(report.sourceText, draft, edit);
        assert.ok(draft, lang + ' ' + id + ' ' + edit.title);
      }
      assert.ok(compareEdits(draft, edits).every(v => v === 'present'));
    }
  }
});

test('do not infer daily rates, bases, currency, values or evidence from unsupported terms', () => {
  const tryTerm = (quote, literal, key = 'lateRent', source = quote) =>
    financialTerms('rent', [{ key, quote, literal }], source);
  for (const quote of ['Pay 2% of monthly rent per day after a grace period.', 'Pay 2% per day.', 'Pay 2% of monthly rent.', 'Pay 2% of monthly rent annually.',
    'Pay 12% of monthly rent per day.', 'Pay 0.2% of monthly rent per day.', 'Pay 2% or 3% of monthly rent per day.']) {
    assert.deepEqual(tryTerm(quote, '2'), {});
  }
  const quote = '2. Pay 2% of monthly rent per day.';
  assert.equal(tryTerm(quote, '2').lateRent.value, 2);
  assert.equal(tryTerm(quote, '2', 'lateRent', '').lateRent.matched, false);
  assert.deepEqual(tryTerm(quote, '2', 'lateRent', 'another text'), {});
  assert.deepEqual(tryTerm('Deposit 150 000 ₸', '50 000', 'deposit'), {});
  assert.deepEqual(tryTerm('Deposit 8 EUR, fee 100 ₸', '8', 'deposit'), {});
  const term = { quote, literal: '2', key: 'lateRent' };
  assert.deepEqual(financialTerms('rent', [term, term], quote), {});
  assert.deepEqual(financialTerms('job', [term], quote), {});
});

test('zero late fees, no fabricated amounts, no extrapolation beyond loan term', () => {
  const { financialTerms: terms } = sampleAnalysis('loan', 'ru');
  assert.equal(scenarios(terms, 0).find(r => r.key === 'loanLate').amount, 0);
  assert.ok(!scenarios(terms, 31).some(r => r.key === 'accrual'));
  assert.deepEqual(scenarios({ withheld: terms.withheld }, 10), []);
  assert.deepEqual(scenarios({}, 10), []);
});

test('compare wording with caution, including duplicates, removals and overlapping edits', () => {
  const quote = 'Rent “due” in 3 days.';
  const edit = { quote, wording: 'Rent $& due in 5 days.' };
  assert.equal(applyEdit(quote, quote, edit), edit.wording);
  assert.equal(applyEdit(quote, quote + quote, edit), null);
  assert.equal(applyEdit(quote + quote, quote, edit), null);
  assert.equal(applyEdit('', quote, edit), null);
  assert.equal(applyEdit(quote, edit.wording, { quote: 'in 3 days.', wording: 'in 2 days.' }), null);
  assert.deepEqual(compareEdits('Rent "due"  in 3 days.' + edit.wording, [edit]), ['retained']);
  assert.deepEqual(compareEdits('Rent is removed.', [edit]), ['changed']);
  assert.deepEqual(compareEdits(edit.wording, [{ ...edit, quote: '' }]), ['unknown']);
  assert.deepEqual(compareEdits('Another clause', [{ ...edit, addition: true, quote: '' }]), ['absent']);
});

test('a newly introduced fee stands out across both tenge formats', () => {
  assert.deepEqual(changedAmounts('KZT 220,000', '220 000 ₸ and KZT 6,500'), [[], [6500]]);
});

test('no late-fee amount when the contract caps or delays the penalty', () => {
  const rent = { ru: 'Арендная плата 220 000 тенге в месяц.', en: 'Rent is KZT 220,000 per month.', kk: 'Жалдау ақысы айына 220 000 теңге.' };
  const rate = {
    ru: 'Пеня составляет 2% от месячной арендной платы за каждый день просрочки',
    en: 'The late fee is 2% of monthly rent per day',
    kk: 'Өсімпұл кешіктірілген әр күн үшін айлық жалдау ақысының 2% құрайды',
  };
  const late = (lang, tail, quoteTail = '') => {
    const quote = rate[lang] + quoteTail;
    const source = `1. ${rent[lang]} 6.1. ${rate[lang]}${tail}`;
    const terms = financialTerms('rent', [
      { key: 'rent', quote: rent[lang], literal: lang === 'en' ? '220,000' : '220 000' },
      { key: 'lateRent', quote, literal: '2' },
    ], source);
    return scenarios(terms, 10).find(r => r.key === 'rentLate')?.amount;
  };
  for (const [lang, tail] of [
    ['ru', ', но не более 10 000 тенге.'], ['ru', ' и не должна превышать 10 000 тенге.'], ['ru', ', максимальный размер 10 000 тенге.'],
    ['en', ' and shall not exceed KZT 10,000.'], ['kk', ' және 10 000 теңгеден аспауы тиіс.'],
  ]) {
    assert.equal(late(lang, tail), undefined, 'cut quote: ' + tail);
    assert.equal(late(lang, tail, tail), undefined, 'full quote: ' + tail);
  }
  for (const [lang, tail] of [
    ['ru', '. 6.2. Общая сумма пени не может превышать 10 000 тенге.'], ['ru', '. 6.2. Общий размер ограничен суммой 10 000 тенге.'],
    ['ru', '. 7. Споры решает суд. 8. Квартира с мебелью. 9. Два экземпляра. 10. Неустойка не\nвыше 10 000 тенге.'],
    ['en', '. 6.2. Total penalties are capped at KZT 10,000.'], ['kk', '. 6.2. Өсімпұлдың жалпы сомасы 10 000 теңгеден артық болмауы керек.'],
    ['ru', '. 6.2. В первые 3 дня пеня не начисляется.'], ['en', '. 6.2. Late fees stop after two weeks.'], ['ru', '. 6.2. Больше одной месячной платы пени не берётся.'],
  ]) assert.equal(late(lang, tail), undefined, tail);
  for (const [lang, tail] of [
    ['ru', '. 7. Проживают не более 3 человек.'], ['ru', '. 7. Арендная плата повышается не более чем на 10% в год.'],
    ['en', '. 7. No more than 3 people may live here.'], ['kk', '. 7. Пәтерде 3 адамнан артық тұруға болмайды.'],
    ['ru', '. 7. Неустойка за досрочное расторжение 220 000 тенге.'],
  ]) assert.equal(late(lang, tail), 44000, tail);
});

test('amounts survive a different number format but never a different number', () => {
  const quote = 'Плата составляет 220 000 тенге в месяц.';
  const rent = literal => financialTerms('rent', [{ key: 'rent', literal, quote }], quote).rent?.value;
  for (const literal of ['220 000', '220000', '220,000', '220 000 тенге', '220\u00a0000 ₸']) assert.equal(rent(literal), 220000, literal);
  for (const literal of ['22000', '2200000', '20 000', '220', '000', '220 000 USD', '-220000', '220000.5']) assert.equal(rent(literal), undefined, literal);
});
