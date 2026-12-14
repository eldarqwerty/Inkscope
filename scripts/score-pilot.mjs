import { readFileSync } from 'node:fs';

const [file] = process.argv.slice(2);
if (!file) throw new Error('Usage: node scripts/score-pilot.mjs <reviewed-contracts.json>');
const rows = JSON.parse(readFileSync(file, 'utf8'));
if (!Array.isArray(rows) || !rows.length) throw new Error('Provide at least one reviewed contract.');

const contractIds = new Set();
const missed = [];
let tp = 0;
let fp = 0;
let fn = 0;

function riskIds(values) {
  if (!Array.isArray(values) || values.some(id => typeof id !== 'string' || !id.trim())) {
    throw new Error('Each risk list must contain non-empty string IDs.');
  }
  if (new Set(values).size !== values.length) throw new Error('Duplicate risk ID within a contract.');
  return new Set(values);
}

for (const { id, expected, reported, critical } of rows) {
  if (typeof id !== 'string' || !id.trim() || contractIds.has(id)) throw new Error('Invalid or duplicate contract ID.');
  contractIds.add(id);
  const gold = riskIds(expected);
  const predicted = riskIds(reported);
  const criticalIds = riskIds(critical);
  for (const risk of criticalIds) {
    if (!gold.has(risk)) throw new Error(`Critical risk ${risk} absent from expected risks in ${id}.`);
  }
  for (const risk of predicted) {
    if (gold.has(risk)) tp++;
    else fp++;
  }
  for (const risk of gold) {
    if (predicted.has(risk)) continue;
    fn++;
    if (criticalIds.has(risk)) missed.push({ contract: id, risk });
  }
}
const ratio = (n, d) => d ? n / d : null;
console.log(JSON.stringify({
  contracts: rows.length, tp, fp, fn,
  precision: ratio(tp, tp + fp),
  recall: ratio(tp, tp + fn),
  f1: ratio(2 * tp, 2 * tp + fp + fn),
  criticalMisses: missed,
}, null, 2));
