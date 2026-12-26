import test from 'node:test';
import assert from 'node:assert/strict';
import { redact } from '../shared/privacy.js';
import { checkTerms, costTotal } from '../shared/rules.js';
import { templates } from '../src/lib/templates.js';
import { testPaymentForm } from '../server/freedomPay.js';
import { diffWordsWithSpace } from 'diff';

test('plain text masking preserves contract amounts, dates and percentages', () => {
  const sample = '123456789012, 1234 5678 1234 5678, +7 (777) 123-45-67, a@b.kz, KZ12ABCD123456789012';
  const rest = 'Аренда 230 000 ₸. С 01.02.2027 по 31.12.2027. Пеня 0,5%.';
  assert.equal(redact(sample), Array(5).fill('[•••]').join(', '));
  assert.equal(redact(rest), rest);
  assert.equal(redact(redact(sample)),redact(sample));
});

test('rules flag a threshold rather than classifying a violation', () => {
  assert.deepEqual(checkTerms('Испытательный срок 3 месяца. Рабочая неделя 40 часов. Ежегодный отпуск 24 календарных дня.'),[]);
  assert.deepEqual(checkTerms('Испытательный срок 5 месяцев. Рабочая неделя 45 часов. Ежегодный отпуск 21 календарный день.').map(r=>r.id),['LC-68','LC-88','LC-36']);
});

test('cost scenario and word comparison', () => {
  assert.deepEqual(costTotal(12500,100000,300000,.5,10),{penalty:15000,total:127500});
  const diff = diffWordsWithSpace('Оклад 500','Оклад 700');
  assert.equal(diff.find(p=>p.removed).value,'500');
  assert.equal(diff.find(p=>p.added).value,'700');
});

test('template inputs are distinct and have no unpaired brackets', () => {
  assert.equal(Object.keys(templates).length,5);
  for(const row of Object.values(templates)) {
    const text = row[3];
    const keys = text.match(/\[[^\]]+\]/g);
    assert.ok(keys.length >= 5);
    assert.equal(new Set(keys).size,keys.length);
    assert.doesNotMatch(text.replace(/\[[^\]]+\]/g,''),/[\[\]]/);
  }
});

test('Freedom Pay preparation stays offline and uses test mode only', () => {
  const args = { merchantId:'test', signingKey:'fixture', plan:'single' };
  const { fields } = testPaymentForm(args);
  assert.equal(fields.pg_testing_mode,'1');
  assert.equal(fields.pg_amount,'150');
  assert.equal(fields.pg_currency,'KZT');
  assert.throws(()=>testPaymentForm({...args,plan:'free'}));
});

test('formatting alone does not create a changed KZT amount', async () => {
  const { changedAmounts } = await import('../shared/rules.js');
  assert.deepEqual(changedAmounts('100 000 ₸ и 1200 тенге','100000 KZT + 1 350,50 теңге'),[[1200],[1350.5]]);
});

test('pricing uses the same tenge amounts for the page and test forms', async () => {
  const { prices } = await import('../shared/plans.js');
  assert.deepEqual(prices, { free:0, pro:1990, business:4990, single:150 });
  for (const plan of ['pro','business']) {
    const { fields } = testPaymentForm({ merchantId:'test', signingKey:'fixture', plan });
    assert.equal(fields.pg_amount, String(prices[plan]));
  }
});

test('founder membership requires an exact configured user ID', async () => {
  const { isFounder } = await import('../server/accounts.js');
  assert.equal(isFounder(null, ''), false);
  assert.equal(isFounder('first', ''), false);
  assert.equal(isFounder('first', 'first, second'), true);
  assert.equal(isFounder('second', 'first, second'), true);
  assert.equal(isFounder('other', 'first, second'), false);
});

test('English local checks preserve quotes and respect threshold boundaries', () => {
  assert.deepEqual(checkTerms('40 hours per week. Annual leave is 24 calendar days. Probation is 3 months.'), []);
  const text = '48 hours per week. Annual paid leave is 20 calendar days. Probationary period of 6 months.';
  assert.deepEqual(checkTerms(text), [
    { id: 'LC-68', quote: '48 hours per week' },
    { id: 'LC-88', quote: 'Annual paid leave is 20 calendar days' },
    { id: 'LC-36', quote: 'Probationary period of 6 months' },
  ]);
});

test('masking hides names, ID numbers and addresses but keeps contract terms', () => {
  assert.equal(redact('Договор на Иванова Ивана Ивановича.'), 'Договор на [•••].');
  const out = redact('Наймодатель Иванов Иван Иванович, удостоверение № 045678912, адрес: ул. Абая, д. 12, кв. 34. Подпись: Петров П.П. Жалға беруші Сейтқали Айгүл Нұрланқызы, Достық даңғылы, 12-үй.');
  for (const leak of ['Иванов', 'Иванович', '045678912', 'Абая', '12, кв', 'Петров', 'Айгүл', 'Достық', '12-үй']) assert.ok(!out.includes(leak), leak);
  const terms = 'Аренда 230 000 ₸ в месяц. Договор № 15 от 01.02.2027. Пеня 0,5% в день. Статья 540 ГК РК. Испытательный срок 3 месяца.';
  assert.equal(redact(terms), terms);
});

test('local employment rules read Kazakh wording', () => {
  assert.deepEqual(checkTerms('Сынақ мерзімі 3 ай. Жұмыс аптасы 40 сағат. Жыл сайынғы ақылы еңбек демалысы 24 күнтізбелік күн.'), []);
  assert.deepEqual(checkTerms('Сынақ мерзімі 6 айды құрайды. Жұмыс аптасы 48 сағат. Жыл сайынғы ақылы еңбек демалысы 18 күнтізбелік күн.').map(r => r.id), ['LC-68', 'LC-88', 'LC-36']);
});
