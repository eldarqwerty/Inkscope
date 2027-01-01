import test from 'node:test';
import assert from 'node:assert/strict';
import { diffText, duration, whole } from '../src/lib/text.js';

test('comparison keeps Cyrillic words whole and loses no text', () => {
  const before = 'Заёмщик уплачивает сбор 4 500 тенге.\nСрок 30 күн.', after = 'Заёмщик не уплачивает сбор.\nСрок 60 күн.';
  const parts = diffText(before, after);
  assert.equal(parts.filter(p => !p.added).map(p => p.value).join(''), before);
  assert.equal(parts.filter(p => !p.removed).map(p => p.value).join(''), after);
  assert.deepEqual(parts.filter(p => p.added).map(p => p.value.trim()), ['не', '60']);
});

test('sums stay on one line', () => {
  assert.equal(whole('150 000 ₸ на 30 дней'), '150\u00a0000\u00a0₸ на 30 дней');
  assert.equal(whole(undefined), '');
});

test('a line break instead of a space is not a change in the contract', () => {
  const changed = diffText('Плата 230 000 тенге\nв месяц.', 'Плата 260 000 тенге в\n\nмесяц.').filter(part => part.added || part.removed);
  assert.deepEqual(changed.map(part => part.value), ['230', '260']);
});

test('the time of a check in words', () => {
  assert.equal(duration(49, 'ru'), '49\u00a0секунд');
  assert.equal(duration(444, 'ru'), '7\u00a0минут 24\u00a0секунды');
  assert.equal(duration(60, 'en'), '1\u00a0minute');
  assert.equal(duration(61, 'kk'), '1\u00a0минут 1\u00a0секунд');
});
