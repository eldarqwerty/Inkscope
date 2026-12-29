// Scores the fixed risk rules (shared/riskRules.js). No AI and no key needed.
// node scripts/score-rules.mjs [contracts per category] [seed] [--misses]
import { readFileSync } from 'node:fs';
import { findRisks } from '../shared/riskRules.js';
import { categories, makeContracts, youth } from './make-contracts.mjs';

const show = process.argv.includes('--misses');
const [count = 100, seed = 4242] = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const percent = (a, b) => b ? `${(100 * a / b).toFixed(1)}%` : '-';

const { clauses } = JSON.parse(readFileSync(new URL('../evaluation/clauses.json', import.meta.url), 'utf8'));
let hit = 0, extra = 0;
const risky = clauses.filter(([, , risk]) => risk);
for (const [type, clause, risk] of clauses) {
  const ids = findRisks(clause, type).map(r => r.id);
  if (risk && ids.includes(risk)) hit++; else if (risk && show) console.log('missed', risk, '|', clause);
  const wrong = ids.filter(id => id !== risk);
  extra += wrong.length;
  if (wrong.length && show) console.log('extra', wrong.join(), '|', clause);
}
console.log(`separate clauses: found ${hit}/${risky.length}, extra ${extra} on ${clauses.length}`);

for (const [name, list] of [['general', categories], ['youth', youth]]) {
  const missed = new Map(), wrong = new Map(), samples = new Map();
  let total = 0, found = 0, marks = 0, right = 0;
  for (const contract of makeContracts(count, seed, list)) {
    const marked = findRisks(contract.text);
    for (const risk of contract.risks) {
      total++;
      if (marked.some(m => risk.quote.includes(m.quote) || m.quote.includes(risk.quote))) found++;
      else { missed.set(risk.type, (missed.get(risk.type) || 0) + 1); samples.set(`- ${risk.type} ${contract.category}`, risk.quote); }
    }
    for (const mark of marked) {
      marks++;
      if (contract.risks.some(risk => risk.quote.includes(mark.quote) || mark.quote.includes(risk.quote))) right++;
      else { wrong.set(mark.id, (wrong.get(mark.id) || 0) + 1); samples.set(`+ ${mark.id} ${contract.category}`, mark.quote); }
    }
  }
  console.log(`${name} contracts: found ${found}/${total} (${percent(found, total)}), correct marks ${right}/${marks} (${percent(right, marks)})`);
  if (show) { console.log(' missed', Object.fromEntries(missed), '\n extra', Object.fromEntries(wrong)); for (const [key, text] of samples) console.log(' ', key, '|', text.slice(0, 260)); }
}
