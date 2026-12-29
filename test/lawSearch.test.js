import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import { contractType, retrieve, searchLaw, searchReport } from '../shared/lawSearch.js';
import { SAMPLE_ORDER, sampleAnalysis } from '../src/samples.js';
import { ACTS, LAW_REFS, lawLabel } from '../shared/kzLaw.js';
import { addMissedRisks, findRisks, RISK_IDS, RULE_LAWS } from '../shared/riskRules.js';
import { RISK_COPY } from '../shared/riskCopy.js';
import { lawDetails, retrieveLaws, searchLaws } from '../server/law/search.js';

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

test('full law base: every article that the app can cite exists in the official texts', () => {
  const { laws, editions } = JSON.parse(readFileSync(new URL('../server/law/laws.json', import.meta.url), 'utf8'));
  const ids = new Set(laws.map(law => `${law.act}-${law.n}`));
  assert.equal(ids.size, laws.length);
  for (const id of [...Object.keys(LAW_REFS), ...RULE_LAWS]) assert.ok(ids.has(id), id);
  assert.deepEqual(Object.keys(editions).sort(), Object.keys(ACTS).sort());
  assert.equal(lawLabel('CP-8-1', 'ru').endsWith('ст. 8-1'), true);
  assert.equal(lawLabel('XX-1', 'ru'), '');
});

test('full law search answers everyday questions', () => {
  const sets = JSON.parse(readFileSync(new URL('../evaluation/law-questions.json', import.meta.url), 'utf8'));
  // The floors are the measured results. "test" was never used to tune the search.
  for (const [name, floor] of [['tune', 0.9], ['tune2', 0.9], ['test', 0.55]]) {
    const found = sets[name].filter(([type, question, answers]) => searchLaws(question, { type, limit: 5 }).some(hit => answers.includes(hit.id))).length;
    assert.ok(found / sets[name].length >= floor, `${name}: ${found} of ${sets[name].length}`);
  }
  assert.deepEqual(searchLaws('xyzzy'), []);
});

test('retrieval always keeps the hand-checked rules and adds full articles', () => {
  const { type, ids, hits } = retrieveLaws(sampleAnalysis('rent', 'ru').sourceText);
  assert.equal(type, 'rent');
  for (const [id, ref] of Object.entries(LAW_REFS)) if (ref.topic === 'rent') assert.ok(ids.includes(id), id);
  assert.ok(hits.length > 5 && ids.length <= 50);
  const { ids: gym } = retrieveLaws('Договор оказания услуг фитнес-клуба.\n1. Клиент оплачивает абонемент 90 000 тенге. Деньги за услуги не возвращаются при расторжении договора.\n2. Клуб не отвечает за вред здоровью Клиента.');
  assert.ok(gym.includes('CP-8-1'));
  const { 'CP-8-1': law } = lawDetails([{ id: 'CP-8-1', clause: 'Клуб не отвечает за вред здоровью Клиента' }, { id: 'LC-36' }], 'ru');
  assert.match(law.text, /причинения вреда жизни, здоровью/);
});

test('fixed rules: held-out clauses, exact quotes, texts in three languages', () => {
  const read = name => JSON.parse(readFileSync(new URL(`../evaluation/${name}.json`, import.meta.url), 'utf8')).clauses;
  for (const [name, floor] of [['clauses', 1], ['clauses-heldout', 0.9], ['clauses-formal', 1]]) {
    const list = read(name), risky = list.filter(([, , risk]) => risk);
    for (const [type, clause, risk] of list) if (!risk) assert.deepEqual(findRisks(clause, type), [], clause);
    const found = risky.filter(([type, clause]) => findRisks(clause, type).length).length;
    assert.ok(found / risky.length >= floor, `${name}: ${found} of ${risky.length}`);
  }
  for (const id of RISK_IDS) for (const lang of ['ru', 'kk', 'en']) assert.equal(RISK_COPY[id]?.[lang]?.length, 2, `${id} ${lang}`);
});

test('a risk that the model missed is added, and one that it marked is not repeated', () => {
  const text = 'Договор микрокредита.\n1. МФО выдаёт Заёмщику микрокредит 150 000 тенге.\n2. За рассмотрение заявки МФО удерживает сервисный сбор 4 500 тенге.\n3. Пеня составляет 2% от просроченного платежа за каждый день.';
  const flag = { risk: 'low', title: 'Пеня', explanation: '', quote: 'Пеня составляет 2% от просроченного платежа за каждый день.', lawRefId: 'MF-6', lawStatus: 'violates' };
  const flags = addMissedRisks(text, [flag], 'ru');
  assert.equal(flags.length, 2);
  assert.equal(flags[0].lawRefId, 'MF-7');
  assert.ok(text.includes(flags[0].quote));
  assert.equal(flags[1], flag);
  // The microfinance law does not apply to a loan between people.
  // No article from the model: the one from the rule is added.
  assert.equal(addMissedRisks(text, [{ ...flag, lawRefId: '', lawStatus: 'none' }], 'ru').find(f => f.title === 'Пеня').lawRefId, 'MF-6');
  assert.equal(findRisks('Заёмщик уплачивает пеню 2% от суммы займа за каждый день просрочки.', 'loan')[0].law, 'CCS-725-1');
});

test('API answers with rules and law search when the model is unavailable', async t => {
  process.env.VERCEL = '1';
  delete process.env.CLOUDFLARE_API_TOKEN;
  delete process.env.ALEM_API_KEY;
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const analyze = text => {
    const body = new FormData();
    body.append('text', text); body.append('lang', 'ru');
    return fetch(`http://127.0.0.1:${server.address().port}/api/analyze`, { method: 'POST', body });
  };
  const res = await analyze(sampleAnalysis('rent', 'ru').sourceText);
  assert.equal(res.status, 200);
  const report = await res.json();
  assert.equal(report.engine, 'search');
  assert.equal(report.financialTerms.rent.value, 220000);
  assert.ok(report.flags.some(flag => flag.lawRefId === 'CCS-546'));
  // Two clauses under one article show different paragraphs of it.
  const gym = await (await analyze('Договор оказания услуг.\n1. При отказе Клиента от занятий оплата не возвращается.\n2. Клуб не отвечает за вред здоровью Клиента.')).json();
  assert.deepEqual(gym.flags.map(flag => flag.lawRefId), ['CP-8-1', 'CP-8-1']);
  assert.match(gym.flags[0].law.text, /не возвращать уплаченную/);
  assert.match(gym.flags[1].law.text, /вреда жизни, здоровью/);
  assert.equal((await analyze('Рецепт борща: свёкла, капуста, картофель и немного терпения.')).status, 503);
});

test('the numbers on the site match the law base', async () => {
  const { lawCounts } = await import('../server/law/search.js');
  const { LAW_COUNTS } = await import('../shared/kzLaw.js');
  assert.deepEqual(LAW_COUNTS, lawCounts());
});
