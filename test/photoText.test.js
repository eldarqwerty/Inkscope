import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evenLight, fixPhotoText, readWell } from '../shared/photoText.js';
import { redactScan } from '../shared/privacy.js';

test('the tenge sign lost by the reader is restored, other numbers stay', () => {
  assert.equal(fixPhotoText('Плата 170 000 Т в месяц, залог 170 0007. Сбор 17 000 7'), 'Плата 170 000 ₸ в месяц, залог 170 000 ₸. Сбор 17 000 ₸');
  assert.equal(fixPhotoText('Пеня 535000 Т'), 'Пеня 535000 ₸');
  for (const same of ['Договор № 1257', 'в 2027 году', '265 007 тенге', '170 000 тенге', '7 дней', '12 000 Тариф'])
    assert.equal(fixPhotoText(same), same);
});

test('names that the reader glued or misspelled are hidden', () => {
  for (const text of ['Работник: ИвановИ. И.', 'Заёмщик: БайжановМ.А.', 'Работник- РахимовМ. К.', 'Заёмщик; ____-__ Мусин Т т / / М',
    'и нуркенов Т. М. (далее - наниматель)', 'и ЛИ Г. Т. (далее — Работник)', 'Наймодатель: ___: 2 Досымов. Р. Р.', 'ул. "Тестовая, д. 5', 'мкр. образцовый, д. 5'])
    assert.doesNotMatch(redactScan(text), /Иванов|Байжанов|Рахимов|Мусин|нуркенов|ЛИ|Досымов|Тестовая|образцовый/, text);
});

test('clauses that start with a role are kept', () => {
  for (const text of ['Наймодатель - не вправе повышать плату', 'Работник обязан выплатить штраф 5 000 тенге.', 'Заёмщик: Обязан вернуть деньги в срок', 'ТОО «Кафе» (далее — Работодатель)', '25 тамыз\n[•••] (бұдан әрі — Жалға беруші)'])
    assert.equal(redactScan(text), text);
});

test('a page that was read badly is refused', () => {
  const text = 'Наниматель платит за квартиру каждый месяц до пятого числа без задержек';
  assert.equal(readWell(text, 90), true);
  assert.equal(readWell(text, 60), false);
  assert.equal(readWell('12 34', 95), false);
});

test('a shadow on the page becomes white and the letters stay dark', () => {
  const w = 480, h = 80, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const paper = 240 - x / 4, letter = y % 20 < 3 && x % 6 < 3;
    data.fill(letter ? paper * 0.3 : paper, (y * w + x) * 4, (y * w + x) * 4 + 3);
  }
  evenLight(data, w, h);
  const at = (x, y) => data[(y * w + x) * 4];
  assert.ok(at(10, 10) > 240 && at(460, 10) > 235, `${at(10, 10)} ${at(460, 10)}`);
  assert.ok(at(13, 1) < 110 && at(468, 1) < 110, `${at(13, 1)} ${at(468, 1)}`);
});
