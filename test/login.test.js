import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLogin, loginAddress, loginName } from '../shared/login.js';
import { signup } from '../server/accounts.js';

test('a login is a nickname, never a phone, an IIN or an email', () => {
  assert.equal(cleanLogin(' Dana_07 '), 'dana_07');
  for (const bad of ['ab', '87771234567', '070101500123', 'dana@mail.kz', 'дана', '_dana', 'a'.repeat(25), null]) assert.equal(cleanLogin(bad), null);
  assert.equal(loginName({ email: loginAddress('dana_07') }), 'dana_07');
});

async function call(body, error, client) {
  const seen = [];
  const res = { code: 200, set() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; }, sendStatus(c) { this.code = c; } };
  const fake = { auth: { admin: { createUser: async user => { seen.push(user); return { error }; } } } };
  await signup({ body }, res, null, client === undefined ? fake : client);
  return { res, seen };
}

test('sign-up checks the fields before it creates an account', async () => {
  const good = { login: 'Dana_07', password: 'correct horse' };
  const made = await call(good, null);
  assert.deepEqual(made.seen, [{ email: 'dana_07@login.invalid', password: 'correct horse', email_confirm: true }]);
  assert.equal(made.res.code, 200);
  for (const body of [{ ...good, login: '87771234567' }, { ...good, password: 'short' }, { ...good, password: { a: 1 } }, undefined]) {
    const { res, seen } = await call(body, null);
    assert.equal(res.code, 400);
    assert.equal(seen.length, 0);
  }
  assert.deepEqual((await call(good, { code: 'email_exists' })).res.body, { error: 'taken' });
  assert.equal((await call(good, null, null)).res.code, 503);
});
