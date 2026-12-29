// Checks server/law/fit.js without AI on labelled clauses of the three main contract types.
// node scripts/score-fit.mjs [--misses]
import { readFileSync } from 'node:fs';
import { LAW_REFS } from '../shared/kzLaw.js';
import { clauses } from '../shared/lawSearch.js';
import { isFair, reviewArticle } from '../server/law/fit.js';
import { categories, makeContracts, youth } from './make-contracts.mjs';

const show = process.argv.includes('--misses');
const read = name => JSON.parse(readFileSync(new URL(`../evaluation/${name}.json`, import.meta.url)));
const TYPE = { rent: 'rent', job: 'job', microloan: 'loan', room: 'rent', dormitory: 'rent', part_time_job: 'job' };
const main = read('clauses-main');
const sets = {
  'clauses a-d (tuning)': [...main.a, ...main.b, ...main.c, ...main.d], 'clauses e (test)': main.e,
  'older clauses': ['clauses', 'clauses-heldout', 'clauses-formal'].flatMap(n => read(n).clauses).filter(c => TYPE[c[0]] || c[0] === 'loan').map(([type, text, risk]) => [type, text, risk ? [] : null]),
  templates: [...makeContracts(150, 4242, categories), ...makeContracts(150, 4242, youth)].filter(c => TYPE[c.category]).flatMap(c => {
    const type = TYPE[c.category], risky = c.risks.map(r => [type, r.quote, r.lawRefIds || []]);
    const fair = clauses(c.text).filter(t => !c.risks.some(r => r.quote.includes(t) || t.includes(r.quote))).map(t => [type, t, null]);
    return [...risky, ...fair];
  }),
};
for (const [name, list] of Object.entries(sets)) {
  const risky = list.filter(c => c[2]), fair = list.filter(c => !c[2]);
  const lost = risky.filter(c => isFair(c[1], c[0]));
  const known = fair.filter(c => isFair(c[1], c[0]));
  let kept = 0, right = 0, wrong = 0, caught = 0, fixed = 0;
  for (const [type, text, laws] of risky) {
    const own = laws.filter(id => LAW_REFS[id]);
    if (!own.length) continue;
    for (const id of own) { right++; if (laws.includes(reviewArticle(id, text, text, { type }))) kept++; else if (show) console.log(name, 'changed', id, reviewArticle(id, text, text, { type }), text); }
    for (const [id, ref] of Object.entries(LAW_REFS)) {
      if (laws.includes(id) || (ref.topic !== type && ref.topic !== 'any')) continue;
      const out = reviewArticle(id, text, text, { type });
      wrong++; if (out !== id) caught++; if (laws.includes(out)) fixed++;
    }
  }
  if (show) { for (const c of lost) console.log(name, 'RISK TAKEN AS FAIR', c[1]); }
  console.log(`${name}: risks taken as fair ${lost.length}/${risky.length}; fair clauses recognised ${known.length}/${fair.length}; right article kept ${kept}/${right}; wrong article noticed ${caught}/${wrong}, replaced by the right one ${fixed}/${wrong}`);
}
