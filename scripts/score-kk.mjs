// Accuracy on Kazakh clauses. Sends six fictional contracts to a running server and compares the
// report with the labels in evaluation/clauses-kk.json.
// node scripts/score-kk.mjs http://localhost:3000 [file for raw answers]
// The raw answers are saved only when the AI answered all six. Six contracts are about 850 free neurons. Do not change the clauses after looking at the result.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [site, file] = process.argv.slice(2);
if (!site) throw new Error('Usage: node scripts/score-kk.mjs <site> [file]');
const sets = JSON.parse(readFileSync(new URL('../evaluation/clauses-kk.json', import.meta.url), 'utf8'));
const HEAD = {
  rent: 'Пәтер жалдау шарты.\nЖалға беруші мен Жалға алушы осы шартты жасасты.',
  job: 'Еңбек шарты.\nЖұмыс беруші мен Қызметкер осы шартты жасасты.',
  loan: 'Микрокредит беру туралы шарт.\nМҚҰ мен Қарыз алушы осы шартты жасасты.',
};
const jobs = ['a', 'b'].flatMap(set => Object.keys(HEAD).map(type => ({ set, type, clauses: sets[set].filter(c => c[0] === type) })));

async function check(job) {
  const body = new FormData();
  body.append('text', `${HEAD[job.type]}\n${job.clauses.map((c, i) => `${i + 1}. ${c[1]}`).join('\n')}`);
  body.append('lang', 'kk');
  const start = Date.now();
  job.report = await fetch(`${site}/api/analyze`, { method: 'POST', body, signal: AbortSignal.timeout(65000) }).then(r => r.json()).catch(e => ({ error: e.name }));
  job.seconds = (Date.now() - start) / 1000;
}
const done = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
if (!done) {
  await Promise.all(jobs.map(check));
  if (file && jobs.every(job => job.report.flags && !job.report.engine)) writeFileSync(file, JSON.stringify(jobs));
}

const sum = { risky: 0, found: 0, fair: 0, wrong: 0, withArticle: 0, rightArticle: 0, noAnswer: 0 };
for (const { set, type, clauses, report, seconds } of done || jobs) {
  const answered = report.flags && !report.engine;
  console.log(set, type, `${seconds.toFixed(0)}s`, answered ? `${report.flags.length} marks${report.partial ? ', cut off' : ''}` : `no AI answer: ${report.aiError || report.error}`);
  if (!answered) { sum.noAnswer++; continue; }
  for (const [, text, laws] of clauses) {
    const hits = report.flags.filter(f => f.quote && (f.quote.includes(text) || text.includes(f.quote)));
    if (!laws) {
      sum.fair++;
      if (hits.length) { sum.wrong++; console.log('  fair, but marked:', text, '|', hits[0].title); }
      continue;
    }
    sum.risky++;
    if (!hits.length) { console.log('  missed:', text); continue; }
    sum.found++;
    if (!laws.length) continue;
    sum.withArticle++;
    const cited = hits.map(f => f.lawRefId).filter(Boolean);
    if (cited.some(id => laws.includes(id))) sum.rightArticle++; else console.log('  article:', cited.join() || 'none', 'instead of', laws.join('/'), '|', text);
  }
  for (const f of report.flags) if (!clauses.some(c => f.quote && (f.quote.includes(c[1]) || c[1].includes(f.quote)))) console.log('  mark without a clause:', f.title, '|', f.quote);
}
console.log(sum);
