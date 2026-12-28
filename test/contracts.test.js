import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, makeContracts, youth } from '../scripts/make-contracts.mjs';
import { LAW_REFS } from '../shared/kzLaw.js';

test('generated contracts are repeatable, unique and match their answer key', () => {
  const names = [...categories, ...youth];
  const rows = makeContracts(40, 7, names);
  assert.deepEqual(rows, makeContracts(40, 7, names));
  assert.equal(new Set(rows.map(row => row.text)).size, 40 * names.length);
  for (const { id, text, risks } of rows) {
    assert.doesNotMatch(text, /undefined|NaN|\[object/, id);
    assert.equal(new Set(risks.map(risk => risk.id)).size, risks.length, id);
    for (const risk of risks) {
      assert.ok(text.includes(`${risk.clause}. ${risk.quote}`), id + ' ' + risk.id);
      for (const law of risk.lawRefIds) assert.ok(Object.hasOwn(LAW_REFS, law), law);
    }
  }
});
