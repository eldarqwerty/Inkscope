import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { closedSchema, mistralReads } from '../server/mistral.js';

const TEXT = 'Договор найма квартиры.\n1. Наниматель платит 200 000 тенге в месяц. ИИН 010203500123.\n2. Наймодатель вправе повысить плату в любое время без согласия Нанимателя.\n3. Срок найма 11 месяцев.';
const REPORT = {
  isContract: true, missing: [], financialTerms: [],
  summary: { contractType: 'rent', title: 'Найм', overview: 'Договор найма.' },
  flags: [{ risk: 'high', title: 'Плата растёт', explanation: '', quote: 'Наймодатель вправе повысить плату в любое время без согласия Нанимателя.', lawRefId: 'CCS-546', lawStatus: 'below_default' }],
};

test('objects are closed for strict mode, and only text and page images are accepted', () => {
  assert.deepEqual(closedSchema({ type: 'object', properties: { a: { type: 'array', items: { type: 'object', properties: {} } } } }),
    { type: 'object', additionalProperties: false, properties: { a: { type: 'array', items: { type: 'object', properties: {}, additionalProperties: false } } } });
  assert.ok(mistralReads([{ text: 'a' }, { inlineData: { mimeType: 'image/jpeg' } }]));
  assert.ok(!mistralReads([{ inlineData: { mimeType: 'application/pdf' } }]));
});

test('Mistral answers only when Gemini cannot', async t => {
  Object.assign(process.env, { VERCEL: '1', GEMINI_API_KEY: 'test-only', MISTRAL_API_KEY: 'test-mistral' });
  for (const key of ['ALEM_API_KEY', 'GEMINI_MODEL', 'GEMINI_FALLBACK_MODEL', 'MISTRAL_MODEL', 'OLLAMA_MODEL']) delete process.env[key];
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  let google, mistral, asked;
  const error = (status, message) => Response.json({ error: { code: status, message } }, { status });
  const gemini = value => Response.json({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(value) }] }, finishReason: 'STOP' }] });
  const backup = value => Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }] });
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (String(url).startsWith('https://api.mistral.ai/')) { asked.push(JSON.parse(init.body)); return mistral(init); }
    if (!String(url).includes('generateContent')) return Response.json({ models: ['gemini-3-flash-lite', 'gemini-3-flash'].map(id => ({ name: `models/${id}`, supportedGenerationMethods: ['generateContent'] })) });
    asked.push('google');
    return google();
  });
  const analyze = async photo => {
    asked = [];
    const body = new FormData();
    if (photo) body.append('files', new Blob(['image'], { type: 'image/jpeg' }), 'page.jpg'); else body.append('text', TEXT);
    body.append('lang', 'ru');
    const res = await request(`http://127.0.0.1:${server.address().port}/api/analyze`, { method: 'POST', body });
    return { status: res.status, ...await res.json() };
  };
  const sent = () => asked.filter(call => call !== 'google');
  mistral = () => backup(REPORT);

  google = () => gemini(REPORT);
  assert.match((await analyze()).model, /^gemini/);
  assert.equal(sent().length, 0);

  // The quota is used up: two quick refusals, then the backup.
  google = () => error(429, 'You exceeded your current quota');
  const quota = await analyze();
  assert.equal(quota.model, 'mistral-small-2603');
  assert.equal(quota.engine, undefined);
  assert.equal(quota.flags[0].lawRefId, 'CCS-546');
  assert.equal(asked.filter(call => call === 'google').length, 2);
  assert.equal(sent()[0].response_format.json_schema.schema.type, 'object');
  assert.ok(!JSON.stringify(sent()).includes('010203500123'));

  // Right after that Google is not asked again first, and a photo goes the same way.
  mistral = init => backup(String(init.body).includes('Copy the text of the uploaded pages') ? { pages: [TEXT] } : REPORT);
  const photo = await analyze(true);
  assert.equal(photo.fromPhoto, true);
  assert.equal(photo.model, 'mistral-small-2603');
  assert.equal(asked[0].messages[1].content[0].image_url, `data:image/jpeg;base64,${Buffer.from('image').toString('base64')}`);
  assert.ok(!photo.sourceText.includes('010203500123'));

  // Both fail: the fixed rules still give a report. A refused backup key is not shown as ours.
  mistral = () => new Response('{}', { status: 401 });
  const none = await analyze();
  assert.equal(none.engine, 'search');
  assert.equal(none.aiError, 'ai_busy');

  // A wrong Google key does not stop the backup.
  mistral = () => backup(REPORT);
  google = () => error(400, 'API key not valid. Please pass a valid API key.');
  assert.equal((await analyze()).model, 'mistral-small-2603');

  delete process.env.GEMINI_API_KEY;
  assert.equal((await analyze()).model, 'mistral-small-2603');
  assert.ok(!asked.includes('google'));
  const health = await (await request(`http://127.0.0.1:${server.address().port}/api/health`)).json();
  assert.deepEqual(health, { ok: true, ai: true, backup: true, local: false });
});
