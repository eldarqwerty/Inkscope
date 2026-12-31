// The same model with and without Inkscope, on this computer through Ollama. One arm gets the
// contract with a plain request, as in a chat. The other sends the same text to /api/analyze: law
// search, our prompt, checks and fixed rules. Nothing leaves the computer and no key is needed.
// OLLAMA_MODEL=gemma4:e4b node scripts/compare-plain-ai.mjs answers.json
// Another set of contracts: --set=clauses-compare-2. One arm: --arm=inkscope. Some contracts: --only=rent-3,job-3
// Score saved answers again: node scripts/compare-plain-ai.mjs --score answers.json --misses
import { once } from 'node:events';
import http from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

process.env.OLLAMA_ONLY = '1';
process.env.VERCEL = '1'; // do not listen on the default port
const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const { contracts } = JSON.parse(readFileSync(new URL(`../evaluation/${option('set') || 'clauses-compare'}.json`, import.meta.url)));
const textOf = c => `${c.head}\n${c.clauses.map(([t], i) => `${i + 1}. ${t}`).join('\n')}`;
const scoring = process.argv[2] === '--score';
const file = process.argv[scoring ? 3 : 2];

const REQUEST = 'Я в Казахстане и собираюсь подписать этот договор. Проверь его. Найди все пункты, которые мне невыгодны или нарушают закон. Для каждого приведи точную цитату, объясни простыми словами, чем он опасен, и назови статью закона Казахстана (закон и номер статьи). Если подходящей статьи нет, оставь поле law пустым.';
const field = { type: 'string' };
const SCHEMA = { type: 'object', required: ['risks'], properties: { risks: { type: 'array', items: { type: 'object', required: ['quote', 'why', 'law'], properties: { quote: field, why: field, law: field } } } } };

// Not fetch: it gives up after five minutes, and a computer without a graphics card can need more.
const post = (url, body) => new Promise((resolve, reject) => {
  http.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } }, async res => {
    const chunks = [];
    for await (const chunk of res) chunks.push(chunk);
    resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  }).on('error', reject).end(JSON.stringify(body));
});

async function collect() {
  const { ollamaJson, ollamaModel } = await import('../server/ollama.js');
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const arms = {
    plain: async text => ({ model: ollamaModel(), flags: (await ollamaJson('You are a helpful assistant.', [{ text: `${REQUEST}\n\n${text}` }], SCHEMA)).risks }),
    inkscope: async text => {
      const r = await post(`http://127.0.0.1:${server.address().port}/api/analyze`, { text, lang: 'ru', jurisdiction: 'KZ' });
      if (r.error || r.engine) throw new Error(r.error || r.aiError || r.engine);
      return { model: r.model, flags: r.flags };
    },
  };
  const out = existsSync(file) ? JSON.parse(readFileSync(file)) : [];
  for (const c of contracts) for (const arm in arms) {
    if (option('arm') && option('arm') !== arm) continue;
    if (option('only') && !option('only').split(',').includes(c.id)) continue;
    if (out.some(a => a.id === c.id && a.arm === arm && !a.failed)) continue;
    const start = Date.now();
    const answer = await arms[arm](textOf(c)).catch(err => ({ failed: err.code || err.message, flags: [] }));
    const seconds = Math.round((Date.now() - start) / 1000);
    out.push({ arm, id: c.id, seconds, ...answer });
    console.log(arm, c.id, answer.failed || `${answer.flags.length} marks`, `${seconds} s`);
    writeFileSync(file, JSON.stringify(out, null, 1));
  }
  return out;
}

const clean = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/^\s*\d+\.\s*/, '').replace(/[^a-zа-я0-9%]+/g, ' ').trim();
const words = s => clean(s).split(' ').filter(w => w.length > 2);
// An exact piece of the clause, or a loose retelling with most of its words. Both count as found.
function about(quote, clause) {
  const q = clean(quote), c = clean(clause);
  if (q.length > 7 && (c.includes(q) || q.includes(c))) return 'exact';
  const a = words(quote), b = words(clause), common = a.filter(w => b.includes(w)).length;
  return a.length > 3 && common / Math.min(a.length, b.length) >= 0.7 ? 'loose' : '';
}
const ACTS = [['LC', /трудов|тк рк/i], ['MF', /микрофинанс|микрокредит/i], ['PD', /персональн/i], ['CP', /потребител/i], ['HO', /жилищн/i], ['CC', /гражданск|гк/i]];
// "Гражданский кодекс РК, ст. 556" becomes CCS-556. Every article is taken, so one right number is enough.
function articles(flag) {
  if ('lawRefId' in flag) return flag.lawRefId ? [flag.lawRefId] : [];
  if (!String(flag.law || '').trim()) return [];
  const act = ACTS.find(([, name]) => name.test(flag.law))?.[0] || 'other';
  return (flag.law.match(/\d{1,4}(?:-\d)?/g) || ['?']).map(n => `${act === 'CC' ? (parseInt(n) > 405 ? 'CCS' : 'CCG') : act}-${n}`);
}

const answers = scoring ? JSON.parse(readFileSync(file)) : await collect();
const show = process.argv.includes('--misses');
for (const arm of ['plain', 'inkscope']) {
  if (!answers.some(x => x.arm === arm)) continue;
  const t = { failed: 0, risks: 0, found: 0, model: 0, loose: 0, fair: 0, wrong: 0, law: 0, right: 0, other: 0, none: 0 }, notes = [], time = [];
  for (const a of answers.filter(x => x.arm === arm)) {
    if (a.failed) t.failed++;
    time.push(a.seconds);
    for (const [clause, law] of contracts.find(c => c.id === a.id).clauses) {
      const hits = a.flags.filter(f => about(f.quote, clause));
      if (!law) { t.fair++; if (hits.length) { t.wrong++; notes.push(['fair clause marked', clause, hits[0].why || hits[0].explanation]); } continue; }
      t.risks++;
      if (hits.length) t.found++; else notes.push(['missed', clause]);
      if (hits.some(f => f.source !== 'rule')) t.model++;
      if (hits.length && !hits.some(f => about(f.quote, clause) === 'exact')) t.loose++;
      if (!law.length) continue;
      t.law++;
      const cited = hits.flatMap(articles);
      if (cited.some(id => law.includes(id))) t.right++;
      else if (cited.length) { t.other++; notes.push(['article', clause, `expected ${law}`, `got ${cited}`, hits.map(f => typeof f.law === 'string' ? f.law : '').join('; ')]); }
      else if (hits.length) t.none++;
    }
  }
  console.log(`\n${arm}: ${answers.find(x => x.arm === arm && x.model)?.model}, no answer: ${t.failed}
Risks found:            ${t.found}/${t.risks} (by the model itself ${t.model}, only by a loose quote ${t.loose})
Fair clauses marked:    ${t.wrong}/${t.fair}
Expected article cited: ${t.right}/${t.law} (another article ${t.other}, found without an article ${t.none})
Seconds per contract:   ${Math.min(...time)} to ${Math.max(...time)}`);
  if (show) for (const n of notes) console.log(' ', n.filter(Boolean).join(' | '));
}
process.exit(0);
