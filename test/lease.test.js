import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { leaseBlocks, leaseDocument, leaseTerms, leaseReady } from '../shared/lease.js';

const data = { start:'2027-01-01', end:'2027-11-30', rent:'180000', deposit:'0', utilities:'included', day:'5' };

test('a lease requires valid dates, money and payment terms', () => {
  assert.ok(leaseReady(data));
  for (const bad of [{ start:'2027-02-29' }, { end:data.start }, { rent:'0' }, { deposit:'-1' }, { day:'29' }, { utilities:'' }]) {
    assert.throws(() => leaseDocument({ ...data, ...bad }));
  }
  assert.deepEqual(leaseTerms({ ...data, owner:'test', extra:'ignored', pets:'maybe' }), data);
});

test('the document reflects selected terms and local fields', () => {
  const doc = leaseDocument({ ...data, tenant:'Алия', pets:'yes', extra:'Выдано два ключа.' });
  assert.match(doc, /Алия/);
  assert.match(doc, /два ключа/);
  assert.match(doc, /с домашними животными разрешено/);
  assert.match(doc, /не предусмотрен/);
  assert.match(doc, /услуги включены/);
  const paid = leaseDocument({ ...data, deposit:'1000', utilities:'separate' });
  assert.match(paid, /7 календарных дней/);
  assert.match(paid, /отдельно оплачивает/);
});

test('API returns only typed fields and rejects oversized requests before generation', async t => {
  process.env.VERCEL = '1';
  process.env.GEMINI_API_KEY = 'test-only';
  process.env.GEMINI_MODEL = 'gemini-test';
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = globalThis.fetch;
  const post = description => request(`http://127.0.0.1:${server.address().port}/api/lease`, {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ description }),
  });
  const model = t.mock.method(globalThis, 'fetch', async () => Response.json({
    candidates:[{ content:{ role:'model', parts:[{ text:JSON.stringify({ ...data, owner:'extra', pets:'unknown' }) }] } }],
  }));
  assert.equal((await post('а'.repeat(1501))).status, 400);
  assert.equal(model.mock.callCount(), 0);
  assert.deepEqual(await (await post('Условия найма')).json(), data);
});

test('live preview leaves unsupported terms blank and matches the completed draft', () => {
  const partial = leaseBlocks({ rent: '0', start: 'invalid' }).map(b => b.text).join('\n');
  assert.match(partial, /_____ тенге/);
  assert.doesNotMatch(partial, /NaN|undefined|invalid|не предусмотрен|отдельно оплачивает/);
  const filled = { ...data, owner: 'Тест', deposit: '5000', pets: 'yes', extra: 'Два ключа' };
  const preview = leaseBlocks(filled).map(b => b.text).join('\n\n');
  assert.equal(preview, leaseDocument(filled));
  assert.match(preview, /180.000 тенге/);
});
