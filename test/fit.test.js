import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewFlags } from '../server/law/fit.js';
import { findRisks } from '../shared/riskRules.js';

const head = { rent: 'Договор найма квартиры. Наймодатель и Наниматель заключили договор.', job: 'Трудовой договор. Работодатель и Работник заключили договор.', loan: 'Договор микрокредита. МФО и Заёмщик заключили договор.' };
const run = (type, clause, lawRefId, lawStatus = 'unclear') =>
  reviewFlags(`${head[type]}\n1. ${clause}\n2. Договор действует один год с даты подписания.`, [{ title: 'x', risk: 'medium', quote: clause, lawRefId, lawStatus }]);

test('an article about another subject is replaced or removed', () => {
  assert.equal(run('rent', 'Хозяин может потребовать освободить квартиру за три дня.', 'CCS-545')[0].lawRefId, 'CCS-556');
  const [animals] = run('rent', 'Нанимателю нельзя держать в квартире животных.', 'CCS-940', 'violates');
  assert.deepEqual([animals.lawRefId, animals.lawStatus], ['', 'none']);
  assert.equal(run('loan', 'Заёмщик отказывается от права обращаться в суд.', 'MF-7')[0].lawRefId, 'CCG-8');
});

test('a fitting article stays', () => {
  assert.equal(run('job', 'Испытательный срок составляет шесть месяцев.', 'LC-36', 'violates')[0].lawStatus, 'violates');
  assert.equal(run('job', 'Отгулять можно десять дней за год.', 'LC-88', 'violates')[0].lawRefId, 'LC-88');
  assert.equal(run('job', 'После увольнения бариста полгода не устраивается в другие кофейни.', 'LC-29')[0].lawRefId, 'LC-29');
  assert.equal(run('loan', 'Комиссия за выдачу составляет 5 000 тенге.', 'MF-7', 'violates')[0].lawRefId, 'MF-7');
});

test('"violates" needs an article with a hard limit', () => {
  assert.equal(run('rent', 'За просрочку начисляется пеня 2% от платы за каждый день.', 'CCG-297', 'violates')[0].lawStatus, 'unclear');
});

test('a loan between people is not checked against the microfinance law', () => {
  const clause = 'При досрочном возврате Заёмщик платит штраф 5% от суммы займа.';
  const [flag] = reviewFlags(`Договор займа. Займодатель и Заёмщик заключили договор.\n1. ${clause}`, [{ title: 'x', risk: 'high', quote: clause, lawRefId: 'MF-9', lawStatus: 'violates' }]);
  assert.equal(flag.lawRefId, '');
});

test('marks on plainly fair clauses are removed', () => {
  for (const [type, clause] of [
    ['rent', 'При несвоевременной оплате начисляется пеня 0,05% от месячной платы за каждый день просрочки.'],
    ['rent', 'Наймодатель посещает квартиру по согласованию, предупредив Нанимателя за 2 часа.'],
    ['job', 'Заработная плата выплачивается не позднее 1-го числа следующего месяца.'],
    ['job', 'Испытательный срок три месяца.'],
    ['loan', 'Неустойка составляет 0,3% от просроченного платежа за каждый день.'],
  ]) assert.deepEqual(run(type, clause, ''), [], clause);
});

test('marks stay when a number or a condition is bad for the reader', () => {
  for (const [type, clause] of [
    ['rent', 'При несвоевременной оплате начисляется пеня 1% от месячной платы за каждый день просрочки.'],
    ['rent', 'Хозяин может заселить в квартиру ещё людей, плата при этом не меняется.'],
    ['rent', 'Депозит возвращается в течение 10 дней, если Наниматель прожил год.'],
    ['job', 'Заработная плата выплачивается не позднее 20-го числа следующего месяца.'],
    ['job', 'Испытательный срок три месяца, оплата в этот период на 30% ниже.'],
    ['loan', 'Неустойка составляет 0,3% от всей суммы микрокредита за каждый день.'],
    ['loan', 'Комиссия не взимается, кроме сбора за выдачу 3 000 тенге.'],
  ]) assert.equal(run(type, clause, '').length, 1, clause);
});

test('a mark on two sentences stays when only one of them is fair', () => {
  assert.equal(run('job', 'Испытательный срок три месяца. В этот период отпуск не предоставляется.', '').length, 1);
});

test('repairs are a risk only when the tenant pays', () => {
  assert.equal(findRisks('Прорвавшую батарею жилец меняет за собственные деньги.', 'rent')[0]?.law, 'CCS-552');
  assert.deepEqual(findRisks('Прорвавшую батарею хозяйка меняет за собственные деньги.', 'rent'), []);
});

test('fees and early repayment in plain words are found', () => {
  assert.equal(findRisks('За обслуживание займа списывают 1 200 тенге в месяц.', 'loan')[0]?.id, 'service-fee');
  assert.equal(findRisks('За возврат раньше срока заёмщик платит 5% от остатка.', 'loan')[0]?.id, 'early-repayment');
  assert.deepEqual(findRisks('Клиент, вернувший деньги раньше срока, платит проценты за фактические дни.', 'loan'), []);
});
