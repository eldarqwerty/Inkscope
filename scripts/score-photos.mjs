// End-to-end accuracy on page images: sends rendered fictional contracts to a deployed site.
// node scripts/score-photos.mjs https://site <folder with images.jsonl> <folder with contracts .jsonl> [count] [skip] [file for raw answers]
// The images come from scripts/render-contracts.py. A photo check can take two model calls.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [site, images, contracts, count = '12', skip = '0', save] = process.argv.slice(2);
const lines = file => readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
const labels = new Map(readdirSync(contracts).filter(f => f.endsWith('.jsonl')).flatMap(f => lines(path.join(contracts, f))).map(c => [c.id, c]));
// Take turns over quality levels and categories, so a small run covers both.
const groups = new Map();
for (const item of lines(path.join(images, 'images.jsonl')).filter(i => labels.has(i.id))) {
  if (!groups.has(item.quality)) groups.set(item.quality, []);
  groups.get(item.quality).push(item);
}
const list = [], seen = {};
for (let round = 0; list.length < Number(count) + Number(skip) && round < 500; round++) {
  for (const [quality, items] of groups) {
    items.sort((a, b) => (seen[a.category] || 0) - (seen[b.category] || 0));
    const next = items.shift();
    if (next) { list.push(next); seen[next.category] = (seen[next.category] || 0) + 1; }
  }
}
const queue = list.slice(Number(skip), Number(skip) + Number(count));

// Recognised text can differ in a few letters, so quotes are compared by shared words.
const bag = text => new Set((text.toLowerCase().replaceAll('ё', 'е').match(/[\p{L}\d]{2,}/gu) || []));
const same = (quote, risk) => {
  const a = bag(quote || ''), b = bag(risk);
  if (a.size < 3) return false;
  const shared = [...a].filter(word => b.has(word)).length;
  return shared / Math.min(a.size, b.size) >= 0.7;
};
const sum = { done: 0, failed: 0, risks: 0, found: 0, ai: 0, flags: 0, right: 0, text: 0, words: 0, wordsRead: 0 };
const by = {}, saved = [];
async function check(item) {
  const contract = labels.get(item.id), body = new FormData();
  item.images.forEach((image, i) => {
    const dir = [path.join(images, 'images', image), path.join(images, image)].find(file => { try { readFileSync(file); return true; } catch { return false; } });
    body.append('files', new Blob([readFileSync(dir)], { type: 'image/jpeg' }), `document-${i + 1}.jpg`);
  });
  body.append('lang', 'ru'); body.append('jurisdiction', 'KZ');
  const start = Date.now();
  const report = await fetch(`${site}/api/analyze`, { method: 'POST', body }).then(res => res.json()).catch(err => ({ error: String(err) }));
  const flags = report.flags || [];
  const missed = contract.risks.filter(risk => !flags.some(flag => same(flag.quote, risk.quote)));
  const level = by[item.quality] ||= { contracts: 0, risks: 0, found: 0 };
  level.contracts++; level.risks += contract.risks.length; level.found += contract.risks.length - missed.length;
  if (report.error || report.engine === 'search') sum.failed++; else sum.done++;
  sum.risks += contract.risks.length; sum.found += contract.risks.length - missed.length;
  sum.ai += contract.risks.filter(risk => flags.some(flag => flag.source !== 'rule' && same(flag.quote, risk.quote))).length;
  sum.flags += flags.length; sum.right += flags.filter(flag => contract.risks.some(risk => same(flag.quote, risk.quote))).length;
  if (report.sourceText) {
    sum.text++;
    const want = bag(contract.text), got = bag(report.sourceText);
    sum.words += want.size; sum.wordsRead += [...want].filter(word => got.has(word)).length;
  }
  console.log(item.id, item.quality, `${item.images.length} p.`, `${Math.round((Date.now() - start) / 1000)}s`, report.error || report.engine || 'ai', report.aiError || '', `risks ${contract.risks.length - missed.length}/${contract.risks.length}`);
  for (const risk of missed) console.log('   missed', risk.type, '|', risk.quote.slice(0, 160));
  for (const flag of flags) if (!contract.risks.some(risk => same(flag.quote, risk.quote))) console.log('   extra', flag.source || 'ai', flag.risk, flag.title, '|', (flag.quote || '').slice(0, 140));
  saved.push({ item, report });
}
await Promise.all([0, 1].map(async () => { while (queue.length) await check(queue.shift()); }));
if (save) writeFileSync(save, JSON.stringify(saved));
const percent = (a, b) => b ? `${a}/${b} = ${(100 * a / b).toFixed(1)}%` : 'no data';
console.log(`\nAnswered by the model: ${sum.done}, not answered: ${sum.failed}
Risks found: ${percent(sum.found, sum.risks)}, by the model alone: ${percent(sum.ai, sum.risks)}
Marks that match a labelled risk: ${percent(sum.right, sum.flags)}
Words read correctly: ${percent(sum.wordsRead, sum.words)}`, by);
