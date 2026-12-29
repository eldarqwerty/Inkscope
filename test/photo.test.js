import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

const PAGE = 'Договор найма квартиры.\n1. Наниматель платит 200 000 тенге в месяц. ИИН 010203500123.\n2. Наймодатель вправе повысить плату в любое время без согласия Нанимателя.\n3. Депозит [?] тенге не возвращается.';
const REPORT = {
  isContract: true, missing: [],
  summary: { contractType: 'rent', title: 'Найм', overview: 'Договор найма.' },
  financialTerms: [{ key: 'rent', literal: '200 000', quote: 'Наниматель платит 200 000 тенге в месяц.' }],
  flags: [{ risk: 'high', title: 'Плата растёт', explanation: '', quote: 'Наймодатель вправе повысить плату в любое время без согласия Нанимателя.', lawRefId: 'CCS-546', lawStatus: 'below_default' }],
};

test('a photo is read first and then checked like pasted text', async t => {
  Object.assign(process.env, { VERCEL: '1', GEMINI_API_KEY: 'test-only', GEMINI_MODEL: 'gemini-test' });
  delete process.env.ALEM_API_KEY;
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  const reply = value => Response.json({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(value) }] }, finishReason: 'STOP' }] });
  const denied = () => Response.json({ error: { code: 400, message: 'bad request', status: 'INVALID_ARGUMENT' } }, { status: 400 });
  // The model list is empty, so a failed call has no other model to try.
  let reading, report, calls;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (!String(url).includes('generateContent')) return Response.json({ models: [] });
    const body = String(init.body);
    calls.push(body);
    return body.includes('Copy the text of the uploaded pages') ? reading() : report();
  });
  const send = async () => {
    calls = [];
    const body = new FormData();
    body.append('files', new Blob(['image'], { type: 'image/jpeg' }), 'document-1.jpg');
    body.append('lang', 'ru');
    const res = await request(`http://127.0.0.1:${server.address().port}/api/analyze`, { method: 'POST', body });
    return { status: res.status, ...await res.json() };
  };

  reading = () => reply({ pages: [PAGE] }); report = () => reply(REPORT);
  const ok = await send();
  assert.equal(ok.status, 200);
  assert.equal(ok.fromPhoto, true);
  assert.equal(calls.length, 2);
  assert.ok(calls[0].includes('inlineData') && !calls[1].includes('inlineData'));
  assert.ok(!calls[1].includes('010203500123') && !ok.sourceText.includes('010203500123'));
  assert.equal(ok.financialTerms.rent.value, 200000);
  assert.ok(ok.flags.every(flag => ok.sourceText.includes(flag.quote)));
  // The model did not mark the deposit. The fixed rule did.
  assert.ok(ok.flags.some(flag => flag.source === 'rule' && flag.lawRefId === 'CCS-561'));

  // The text was read, but the analysis failed: the rules still give a report.
  report = denied;
  const rules = await send();
  assert.equal(rules.status, 200);
  assert.equal(rules.engine, 'search');
  assert.ok(rules.fromPhoto && rules.flags.length >= 2);

  // Reading failed or found nothing: the model looks at the page itself, as before.
  for (const failed of [denied, () => reply({ pages: [''] }), () => reply({})]) {
    reading = failed; report = () => reply(REPORT);
    const direct = await send();
    assert.equal(direct.status, 200);
    assert.equal(direct.fromPhoto, undefined);
    assert.equal(direct.sourceText, undefined);
    assert.ok(calls.at(-1).includes('inlineData'));
  }
});
