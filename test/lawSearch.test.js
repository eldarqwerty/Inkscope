import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { LAW_REFS } from '../shared/kzLaw.js';
import { contractType, retrieve, searchLaw, searchReport } from '../shared/lawSearch.js';
import { SAMPLE_ORDER, sampleAnalysis } from '../src/samples.js';
import { sign } from '../server/freedomPay.js';

test('law search finds the cited article for the prepared reports in three languages', () => {
  let total = 0, found = 0;
  for (const lang of ['ru', 'kk', 'en']) for (const id of SAMPLE_ORDER) {
    const { sourceText, flags } = sampleAnalysis(id, lang);
    assert.equal(contractType(sourceText), id);
    const { ids } = retrieve(sourceText);
    for (const flag of flags.filter(f => f.lawRefId)) {
      total++;
      if (searchLaw(flag.quote, { topic: id }).some(hit => hit.id === flag.lawRefId)) found++;
      assert.ok(ids.includes(flag.lawRefId), `${lang} ${id} ${flag.lawRefId}`);
    }
  }
  assert.ok(found / total >= 0.95, `${found} of ${total}`);
});

test('law search handles wording that is not in the samples', () => {
  for (const [topic, text, id] of [
    ['rent', 'Собственник может поднять цену аренды когда захочет', 'CCS-546'],
    ['rent', 'Владелец имеет право поднимать плату каждый месяц', 'CCS-546'],
    ['rent', 'Хозяин квартиры может повышать стоимость проживания без согласия жильца', 'CCS-546'],
    ['rent', 'Наймодатель может повышать плату за квартиру по своему усмотрению без согласия Нанимателя', 'CCS-546'],
    ['rent', 'Tenant forfeits the security deposit upon moving out', 'CCS-561'],
    ['job', 'Сотрудник не может переходить к конкурентам три года', 'LC-29'],
    ['job', 'Жұмыскерге жылына 14 күн демалыс беріледі', 'LC-88'],
    ['loan', 'Если вернуть деньги раньше срока, берётся плата 10%', 'MF-9'],
  ]) assert.ok(searchLaw(text, { topic }).some(hit => hit.id === id), text);
  assert.deepEqual(searchLaw('xyzzy'), []);
});

test('pay for freelance work is not taken for a microloan', () => {
  assert.equal(contractType('Исполнитель делает дизайн. Вознаграждение составляет 50 000 тенге. Вознаграждение выплачивается после сдачи.'), 'other');
  assert.equal(contractType('МФО выдаёт Заёмщику микрокредит. Вознаграждение 0,1% в день.'), 'loan');
});

test('a report without AI quotes the contract exactly and never claims a violation', () => {
  for (const lang of ['ru', 'kk', 'en']) for (const id of SAMPLE_ORDER) {
    const { sourceText } = sampleAnalysis(id, lang);
    const { flags } = searchReport(sourceText, lang);
    assert.ok(flags.length >= 3, `${lang} ${id}`);
    for (const flag of flags) {
      assert.ok(sourceText.includes(flag.quote));
      assert.ok(Object.hasOwn(LAW_REFS, flag.lawRefId));
      assert.equal(flag.lawStatus, 'unclear');
    }
  }
  assert.equal(searchReport('Рецепт борща: свёкла, капуста, картофель и немного терпения.', 'ru'), null);
});

test('API falls back to law search, and test payments check the signature', async t => {
  process.env.VERCEL = '1';
  delete process.env.GEMINI_API_KEY;
  delete process.env.ALEM_API_KEY;
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const analyze = text => {
    const body = new FormData();
    body.append('text', text); body.append('lang', 'ru');
    return fetch(`${base}/api/analyze`, { method: 'POST', body });
  };
  const res = await analyze(sampleAnalysis('rent', 'ru').sourceText);
  assert.equal(res.status, 200);
  const report = await res.json();
  assert.equal(report.engine, 'search');
  assert.equal(report.financialTerms.rent.value, 220000);
  assert.equal((await analyze('Рецепт борща: свёкла, капуста, картофель и немного терпения.')).status, 503);

  const pay = plan => fetch(`${base}/api/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, lang: 'ru' }) });
  assert.equal((await pay('pro')).status, 503);
  process.env.FREEDOMPAY_MERCHANT_ID = 'test';
  process.env.FREEDOMPAY_SECRET_KEY = 'fixture';
  t.after(() => { delete process.env.FREEDOMPAY_MERCHANT_ID; delete process.env.FREEDOMPAY_SECRET_KEY; });
  assert.equal((await pay('free')).status, 400);
  const { fields } = await (await pay('pro')).json();
  assert.equal(fields.pg_testing_mode, '1');
  assert.equal(fields.pg_sig, sign('payment.php', fields, 'fixture'));

  const result = async data => (await fetch(`${base}/api/pay/result`, { method: 'POST', body: new URLSearchParams(data) })).text();
  const paid = { pg_order_id: fields.pg_order_id, pg_amount: '1990', pg_currency: 'KZT', pg_result: '1', pg_salt: 'x' };
  assert.match(await result({ ...paid, pg_sig: sign('result', paid, 'fixture') }), /<pg_status>ok</);
  assert.match(await result({ ...paid, pg_sig: 'wrong' }), /<pg_status>error</);
  const cheap = { ...paid, pg_amount: '1' };
  assert.match(await result({ ...cheap, pg_sig: sign('result', cheap, 'fixture') }), /<pg_status>error</);
});
