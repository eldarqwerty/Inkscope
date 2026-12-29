import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { SAMPLE_ORDER, sampleAnalysis } from '../src/samples.js';
import { groundFlags, TEXT_LIMIT } from '../shared/evidence.js';

test('all demo quotes are exact source excerpts in all languages', () => {
  for (const lang of ['ru', 'kk', 'en']) {
    for (const id of SAMPLE_ORDER) {
      const { sourceText, flags } = sampleAnalysis(id, lang);
      assert.deepEqual(groundFlags(sourceText, flags), flags);
    }
  }
});

test('API checks source evidence before returning the report', async t => {
  process.env.VERCEL = '1';
  process.env.GEMINI_API_KEY = 'test-only';
  process.env.GEMINI_MODEL = 'gemini-test';
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  const diagnostics = await request(`http://127.0.0.1:${server.address().port}/api/models`);
  assert.equal(diagnostics.status, 404);
  assert.equal(diagnostics.headers.get('x-frame-options'), 'DENY');
  assert.deepEqual(await diagnostics.json(), { error: 'not_found' });
  const analyze = text => {
    const body = new FormData();
    body.append('text', text);
    return request(`http://127.0.0.1:${server.address().port}/api/analyze`, { method: 'POST', body });
  };
  const flag = { title: 'Срок', risk: 'high', lawRefId: 'LC-36', lawStatus: 'violates' };
  const reply = { isContract: true, summary: { overview: 'Тест', contractType: 'job' },
    financialTerms: [{ key: 'salary', literal: '280 000', quote: 'Оклад 280 000 тенге в месяц.' }],
    flags: [
    { ...flag, quote: 'Испытательный срок составляет 5 месяцев', replacement: 'Срок составляет 1 месяц' },
    { ...flag, quote: 'Испытательный срок составляет 6 месяцев' }
  ] };
  const model = t.mock.method(globalThis, 'fetch', async () => Response.json({
    candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(reply) }] }, finishReason: 'STOP' }]
  }));
  const over = await analyze('а'.repeat(TEXT_LIMIT + 1));
  assert.equal(over.status, 413);
  assert.equal((await over.json()).error, 'text_too_long');
  assert.equal(model.mock.callCount(), 0);
  const source = 'Трудовой договор. Испытательный срок  составляет\n5 месяцев. Оклад 280 000 тенге в месяц.';
  const res = await analyze(source.padStart(TEXT_LIMIT, 'а'));
  assert.equal(res.status, 200);
  const { flags, financialTerms } = await res.json();
  assert.equal(financialTerms.salary.value, 280000);
  assert.equal(financialTerms.salary.matched, true);
  assert.equal(flags[0].replacement, 'Срок составляет 1 месяц');
  assert.equal(flags[0].quote, 'Испытательный срок  составляет\n5 месяцев');
  assert.equal(flags[0].lawStatus, 'violates');
  assert.equal(flags[1].quote, '');
  assert.equal(flags[1].lawStatus, 'unclear');
  reply.isContract = false;
  const other = await analyze(source);
  assert.equal(other.status, 422);
  assert.equal((await other.json()).error, 'unreadable');
});

test('follow-up requests work with pasted text and no prior analysis session', async t => {
  process.env.VERCEL = '1';
  process.env.GEMINI_API_KEY = 'test-only';
  process.env.GEMINI_MODEL = 'gemini-test';
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');

  const request = globalThis.fetch;
  const answer = { answer: 'Three months.', quote: 'Срок составляет 3 месяца', lawRefId: '' };
  const model = t.mock.method(globalThis, 'fetch', async () => Response.json({
    candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(answer) }] }, finishReason: 'STOP' }],
  }));
  const ask = body => request(`http://127.0.0.1:${server.address().port}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'How long?', lang: 'en', ...body }),
  });
  const missing = await ask({ qaToken: 'expired-legacy-token' });
  assert.equal(missing.status, 410);
  assert.equal(model.mock.callCount(), 0);
  const res = await ask({ contractText: 'Трудовой договор. Срок составляет 3 месяца.' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), answer);
  assert.equal(model.mock.callCount(), 1);

  const body = new FormData();
  body.append('question', 'What is the term?');
  body.append('files', new Blob(['%PDF-1.4 mock contract'], { type: 'application/pdf' }), 'lease.pdf');
  const fileResponse = await request(`http://127.0.0.1:${server.address().port}/api/ask`, { method: 'POST', body });
  assert.equal(fileResponse.status, 200);
  assert.deepEqual(await fileResponse.json(), answer);
  assert.equal(model.mock.callCount(), 2);
});

test('typographic variants map to original source characters without changing amounts', () => {
  const text = '📄  «Аренда»  —\n25 000 ₸. Tenant’s fee – 500 ₸.';
  const flags = groundFlags(text, [
    { quote: '"Аренда" - 25 000 ₸' },
    { quote: "Tenant's fee - 500 ₸" },
    { quote: '«Аренда» — 26 000 ₸', lawRefId: 'LC-36', lawStatus: 'violates' },
  ]);
  assert.equal(flags[0].quote, '«Аренда»  —\n25 000 ₸');
  assert.equal(flags[1].quote, 'Tenant’s fee – 500 ₸');
  assert.equal(flags[2].quote, '');
  assert.equal(flags[2].lawStatus, 'unclear');
});

test('first findings are sent before the model answers', async t => {
  process.env.VERCEL = '1';
  process.env.GEMINI_API_KEY = 'test-only';
  process.env.GEMINI_MODEL = 'gemini-test';
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  let answer;
  const asked = new Promise(resolve => { answer = resolve; });
  t.mock.method(globalThis, 'fetch', async () => {
    await asked;
    return Response.json({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify({ isContract: true, summary: { overview: 'Тест', contractType: 'loan' }, flags: [], missing: [], financialTerms: [] }) }] }, finishReason: 'STOP' }] });
  });
  const body = new FormData();
  body.append('text', 'Договор микрокредита.\n1. МФО и Заёмщик заключили договор.\n2. За выдачу взимается комиссия 5 000 тенге.\n3. Договор составлен в двух экземплярах.');
  body.append('lang', 'ru');
  const res = await request(`http://127.0.0.1:${server.address().port}/api/analyze`, { method: 'POST', body, headers: { Accept: 'application/x-ndjson, application/json' } });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  const first = JSON.parse((await reader.read()).value);
  assert.equal(first.pending, true);
  assert.equal(first.flags[0].lawRefId, 'MF-7');
  answer();
  const full = JSON.parse((await reader.read()).value);
  assert.equal(full.pending, undefined);
  assert.equal(full.summary.overview, 'Тест');
  assert.equal(full.flags[0].lawRefId, 'MF-7');
});
