// How often the law search finds an article that answers an everyday question.
// node scripts/score-law-search.mjs [--misses]
import { readFileSync } from 'node:fs';
import { searchLaws } from '../server/law/search.js';

const sets = JSON.parse(readFileSync(new URL('../evaluation/law-questions.json', import.meta.url), 'utf8'));
for (const name of ['tune', 'tune2', 'test']) {
  const ranks = sets[name].map(([type, question, answers]) => {
    const hits = searchLaws(question, { type, limit: 10 }).map(hit => hit.id);
    const rank = hits.findIndex(id => answers.includes(id)) + 1;
    if (process.argv.includes('--misses') && (!rank || rank > 5)) console.log(name, rank || '-', question, '|', answers.join(), '| got', hits.slice(0, 5).join());
    return rank;
  });
  const within = n => ranks.filter(rank => rank && rank <= n).length;
  console.log(`${name}: ${ranks.length} questions, first ${within(1)}, top 3 ${within(3)}, top 5 ${within(5)}, top 10 ${within(10)}`);
}
