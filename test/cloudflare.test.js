import { after, afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { cloudflareJson, looseJson } from '../server/cloudflare.js';

const schema = { type: 'object', required: ['isContract', 'flags'], properties: { isContract: { type: 'boolean' }, summary: { type: 'object' }, flags: { type: 'array' } } };
// The time limit does not keep an idle process alive on its own.
const awake = setInterval(() => {}, 1000);
after(() => clearInterval(awake));
const realFetch = globalThis.fetch;
let asked;
const stream = (text, { finish = 'stop', hang = false } = {}) => (url, init) => {
  asked = { url, body: JSON.parse(init.body), auth: init.headers.Authorization };
  const enc = new TextEncoder();
  return Promise.resolve(new Response(new ReadableStream({
    start(c) {
      // Pieces end in the middle of a line, as they do on a real connection.
      const lines = [...text].map(ch => `data: ${JSON.stringify({ choices: [{ delta: { content: ch } }] })}\n\n`).join('');
      for (let i = 0; i < lines.length; i += 97) c.enqueue(enc.encode(lines.slice(i, i + 97)));
      if (hang) { init.signal.addEventListener('abort', () => c.error(init.signal.reason)); return; }
      c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: finish }] })}\n\ndata: [DONE]\n\n`));
      c.close();
    },
  })));
};
beforeEach(() => { process.env.CLOUDFLARE_API_TOKEN = 'token'; process.env.CLOUDFLARE_ACCOUNT_ID = 'account'; });
afterEach(() => { globalThis.fetch = realFetch; delete process.env.CLOUDFLARE_API_TOKEN; delete process.env.CLOUDFLARE_ACCOUNT_ID; });

test('asks Gemma without thinking and reads the streamed answer', async () => {
  globalThis.fetch = stream('```json\n{"isContract": true, "flags": [{"title": "Пеня «2%» } ]"}]}\n```');
  const reply = await cloudflareJson('rules', 'contract', schema, 5000);
  assert.deepEqual(reply, { isContract: true, flags: [{ title: 'Пеня «2%» } ]' }] });
  assert.equal(reply.partial, undefined);
  assert.match(asked.url, /accounts\/account\/ai\/v1\/chat\/completions$/);
  assert.equal(asked.auth, 'Bearer token');
  assert.equal(asked.body.chat_template_kwargs.enable_thinking, false);
  assert.equal(asked.body.messages[1].content, 'contract');
});

test('keeps the complete findings when time runs out', async () => {
  globalThis.fetch = stream('{"isContract":true,"flags":[{"title":"a"},{"title":"b"},{"title":"cut of', { hang: true });
  const reply = await cloudflareJson('', '', schema, 150);
  assert.deepEqual(reply, { isContract: true, flags: [{ title: 'a' }, { title: 'b' }] });
  assert.equal(reply.partial, true);
});

test('time out with no complete finding is a time out', async () => {
  globalThis.fetch = stream('{"isContract":true,"flags":[{"title":"cut', { hang: true });
  await assert.rejects(cloudflareJson('', '', schema, 100), { code: 'timeout' });
});

test('one slip in the JSON does not cost the report', () => {
  assert.deepEqual(looseJson('{"isContract":true,"summary":{"title":"x"}},"flags":[{"title":"a"}]}', schema), { isContract: true, summary: { title: 'x' }, flags: [{ title: 'a' }] });
  assert.deepEqual(looseJson('{"isContract":true,"flags":[{"title":"a"},{"title" "bad"},{"title":"c"}]}', schema).flags, [{ title: 'a' }, { title: 'c' }]);
});

test('an answer that starts with a copy of the schema is read', async () => {
  const qa = { type: 'object', required: ['answer', 'quote'], properties: { answer: { type: 'string' }, quote: { type: 'string' } } };
  const copy = JSON.stringify(qa).slice(0, -1);
  globalThis.fetch = stream(`\`\`\`json\n${copy},"answer":"The contract does not say.","quote":""}}\n\`\`\``);
  assert.deepEqual(await cloudflareJson('', '', qa, 5000), { answer: 'The contract does not say.', quote: '' });
  assert.deepEqual(looseJson(copy, qa), {});
  const nested = { type: 'object', properties: { summary: { type: 'object', properties: { title: { type: 'string' } } }, flags: { type: 'array', items: { type: 'object' } } } };
  assert.deepEqual(looseJson(`${JSON.stringify(nested).slice(0, -1)},"summary":{"title":"x"},"flags":[{"title":"a"}]}}`, nested), { summary: { title: 'x' }, flags: [{ title: 'a' }] });
});

test('errors: key, daily amount, busy, retired model', async () => {
  for (const [status, code] of [[401, 'ai_key_invalid'], [403, 'ai_key_invalid'], [429, 'ai_busy'], [500, 'ai_busy'], [404, 'ai_model'], [400, 'ai_failed']]) {
    globalThis.fetch = async () => new Response('{}', { status });
    await assert.rejects(cloudflareJson('', '', schema, 1000), { code }, String(status));
  }
  globalThis.fetch = stream('Sorry, I cannot help.');
  await assert.rejects(cloudflareJson('', '', schema, 1000), { code: 'bad_response' });
});
