import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readJson } from '../server/alem.js';

test('reads JSON wrapped in reasoning, prose or code fences', () => {
  for (const text of ['{"a":1}', '<think>maybe {"a":2}</think>\n{"a":1}', 'Here:\n```json\n{"a":1}\n```']) assert.deepEqual(readJson(text), { a: 1 });
  assert.throws(() => readJson('no json'), { code: 'empty_response' });
  assert.throws(() => readJson('{"a":'), { code: 'empty_response' });
  assert.throws(() => readJson('{"a":}'), { code: 'bad_response' });
});

test('with an Alem key text goes only to Alem, even when Alem fails', async t => {
  Object.assign(process.env, { VERCEL: '1', CLOUDFLARE_API_TOKEN: 'test-only', CLOUDFLARE_ACCOUNT_ID: 'test', ALEM_API_KEY: 'test-alem', ALEM_MODEL: 'alemllm' });
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  const analyze = async text => {
    const body = new FormData();
    body.append('text', text);
    return request(`http://127.0.0.1:${server.address().port}/api/analyze`, { method: 'POST', body });
  };
  const source = 'Трудовой договор. Работник Иванов Иван Иванович. Оклад 280 000 тенге в месяц. Срок 6 месяцев.';
  const reply = { isContract: true, summary: { overview: 'Тест', contractType: 'job' }, missing: [], financialTerms: [],
    flags: [{ title: 'Срок', risk: 'high', lawRefId: 'LC-36', lawStatus: 'violates', quote: 'Срок 6 месяцев' }, { title: 'Нет', risk: 'low', lawRefId: '', lawStatus: 'none', quote: 'Такого пункта нет' }] };
  let answer = () => Response.json({ choices: [{ finish_reason: 'stop', message: { content: '```json\n' + JSON.stringify(reply) + '\n```' } }] });
  const model = t.mock.method(globalThis, 'fetch', async () => answer());
  const ok = await analyze(source);
  assert.equal(ok.status, 200);
  const report = await ok.json();
  assert.equal(report.model, 'alemllm');
  assert.equal(report.flags[0].quote, 'Срок 6 месяцев');
  assert.equal(report.flags[1].quote, '');
  assert.ok(!model.mock.calls[0].arguments[1].body.includes('Иванович'));

  const ask = () => {
    const body = new FormData();
    body.append('question', 'Какой срок?'); body.append('contractText', source);
    return request(`http://127.0.0.1:${server.address().port}/api/ask`, { method: 'POST', body });
  };
  // A question reports the reason. A check still gets a report, made by the local law search.
  for (const [status, code] of [[429, 'ai_busy'], [500, 'ai_busy'], [403, 'ai_key_invalid'], [400, 'ai_failed']]) {
    answer = () => new Response('{}', { status });
    assert.equal((await (await ask()).json()).error, code);
    assert.equal((await (await analyze(source)).json()).engine, 'search');
  }
  answer = () => Response.json({ choices: [{ message: { content: '{"isContract":true}' } }] });
  assert.equal((await (await ask()).json()).error, 'bad_response');
  assert.ok(model.mock.calls.every(call => String(call.arguments[0]).startsWith('https://llm.alem.ai/')));
});
