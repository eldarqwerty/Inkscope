import test from 'node:test';
import assert from 'node:assert/strict';
import { firstAnswer } from '../server/race.js';

const models = plan => {
  const names = Object.keys(plan);
  const log = [];
  return {
    log,
    next: async () => names.shift(),
    ask: (model, signal) => new Promise((resolve, reject) => {
      log.push(`ask ${model}`);
      const [ms, result] = plan[model];
      signal.addEventListener('abort', () => log.push(`stop ${model}`));
      setTimeout(() => (result instanceof Error ? reject(result) : resolve(result)), ms);
    }),
    failed: async model => { log.push(`fail ${model}`); return false; },
    patience: 40,
  };
};

test('a quick model is asked alone', async () => {
  const m = models({ a: [5, 'A'], b: [5, 'B'] });
  assert.equal((await firstAnswer(m)).out, 'A');
  assert.deepEqual(m.log, ['ask a']);
});

test('a silent model is joined by the next one and stopped when that one answers', async () => {
  const m = models({ a: [400, 'A'], b: [10, 'B'] });
  const started = Date.now();
  assert.equal((await firstAnswer(m)).model, 'b');
  assert.ok(Date.now() - started < 200);
  assert.deepEqual(m.log, ['ask a', 'ask b', 'stop a']);
});

test('the slow first model still wins when it answers first', async () => {
  const m = models({ a: [80, 'A'], b: [400, 'B'] });
  assert.equal((await firstAnswer(m)).model, 'a');
});

test('errors lead to the next model, and all errors to the last one', async () => {
  const m = models({ a: [5, new Error('a')], b: [5, new Error('b')], c: [5, 'C'] });
  assert.equal((await firstAnswer(m)).model, 'c');
  const all = await firstAnswer(models({ a: [5, new Error('a')], b: [70, new Error('b')] }));
  assert.equal(all.err.message, 'b');
  assert.equal(all.out, undefined);
});

test('failed can give up at once', async () => {
  const m = models({ a: [5, new Error('key')], b: [5, 'B'] });
  m.failed = async () => true;
  assert.equal((await firstAnswer(m)).err.message, 'key');
  assert.deepEqual(m.log, ['ask a']);
});

test('time spent on a silent model still counts after a stand-in failed', async () => {
  const m = models({ a: [900, 'A'], b: [20, new Error('b')], c: [5, 'C'] });
  const quiet = [];
  const started = Date.now();
  assert.equal((await firstAnswer({ ...m, silent: model => quiet.push(model) })).model, 'c');
  assert.ok(Date.now() - started < 90);
  assert.deepEqual(quiet, ['a']);
});

test('when two models are silent a third one is asked', async () => {
  const m = models({ a: [900, 'A'], b: [900, 'B'], c: [10, 'C'], d: [10, 'D'] });
  const started = Date.now();
  assert.equal((await firstAnswer(m)).model, 'c');
  assert.ok(Date.now() - started < 300);
  assert.deepEqual(m.log, ['ask a', 'ask b', 'ask c', 'stop a', 'stop b']);
});
