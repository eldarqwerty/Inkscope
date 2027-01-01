import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { contextSize } from '../server/ollama.js';

test('context size for a local model', () => {
  assert.equal(contextSize(1000), 8192);
  assert.equal(contextSize(30000), 24576);
  assert.throws(() => contextSize(130000), { code: 'text_too_long' });
});

test('without internet the local model answers, and in local mode nothing goes online', async t => {
  let handler;
  const seen = [];
  const ollama = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', c => chunks.push(c)).on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks)); seen.push(body);
      const [status, value] = handler(body);
      res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value));
    });
  }).listen(0, '127.0.0.1');
  t.after(() => ollama.close());
  await once(ollama, 'listening');
  Object.assign(process.env, { VERCEL: '1', CLOUDFLARE_API_TOKEN: 'test-only', CLOUDFLARE_ACCOUNT_ID: 'test', OLLAMA_MODEL: 'test-model', OLLAMA_URL: `http://127.0.0.1:${ollama.address().port}` });
  delete process.env.ALEM_API_KEY;
  t.after(() => { for (const key of ['OLLAMA_MODEL', 'OLLAMA_URL', 'OLLAMA_ONLY', 'CLOUDFLARE_API_TOKEN']) delete process.env[key]; });
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  const online = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('fetch failed'); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const analyze = async () => {
    const body = new FormData();
    body.append('text', 'Договор найма.\n1. Наниматель платит 200 000 тенге в месяц.\n2. Депозит 100 000 тенге не возвращается.');
    body.append('lang', 'ru');
    const res = await request(`${base}/api/analyze`, { method: 'POST', body });
    return { status: res.status, ...await res.json() };
  };
  const clauses = [{ start: '1. Наниматель платит 200', harm: 'Высокая плата' }, { start: 'Депозит 100 000 тенге', harm: '' }];
  const answer = { isContract: true, clauses, summary: { contractType: 'rent', title: 'Найм', overview: 'Договор найма.' }, flags: [], missing: [], financialTerms: [] };
  handler = () => [200, { message: { content: JSON.stringify(answer) }, done_reason: 'stop' }];

  const report = await analyze();
  assert.equal(report.status, 200);
  assert.equal(report.local, true);
  assert.equal(report.model, 'test-model');
  assert.ok(online.mock.callCount() > 0);
  assert.equal(seen[0].format.type, 'object');
  assert.equal(seen[0].format.required[1], 'clauses');
  assert.equal(seen[0].options.num_predict, 5000);
  // The rules still add what the local model missed.
  assert.ok(report.flags.some(flag => flag.lawRefId === 'CCS-561' && flag.source === 'rule'));

  process.env.OLLAMA_ONLY = '1';
  const before = online.mock.callCount();
  assert.equal((await analyze()).local, true);
  assert.equal(online.mock.callCount(), before);
  assert.equal((await (await request(`${base}/api/health`)).json()).local, true);

  // A reply cut at the limit: one more request, shorter and with a little randomness.
  seen.length = 0;
  handler = body => (body.format.required.includes('clauses')
    ? [200, { message: { content: '{"isContract": true, "clauses": [' }, done_reason: 'length' }]
    : [200, { message: { content: JSON.stringify(answer) }, done_reason: 'stop' }]);
  assert.equal((await analyze()).local, true);
  assert.deepEqual(seen.map(body => body.options.temperature), [0, 0.4]);

  handler = () => [404, { error: 'model not found' }];
  assert.equal((await analyze()).engine, 'search');
  assert.equal(online.mock.callCount(), before);
});
