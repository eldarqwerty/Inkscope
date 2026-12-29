// End-to-end accuracy: sends fictional labelled contracts through the real /api/analyze code
// with a real model and compares the report with the labels.
// CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node scripts/score-ai.mjs [number of contracts] [seed] [--misses]
// Add --site https://... to check a deployed site instead of the local code. The rules are then
// applied here to its answers, because the site may run an older version.
// Every contract is two model calls, so mind the daily quota.
import http from 'node:http';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { impactKeys } from '../shared/impact.js';
import { addMissedRisks } from '../shared/riskRules.js';
import { categories, makeContracts, youth } from './make-contracts.mjs';

process.env.VERCEL = '1'; // do not listen on the default port
const show = process.argv.includes('--misses');
const [total = 20, seed = 9001] = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const at = process.argv.indexOf('--site');
let base = at > 0 ? process.argv[at + 1].replace(/\/$/, '') : '';
if (!base) {
  const { default: app } = await import('../server/index.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
}

// Take turns over the categories, so a small run still covers different contracts.
const names = [...categories, ...youth];
const pools = [...makeContracts(Math.ceil(total / names.length), seed, categories), ...makeContracts(Math.ceil(total / names.length), seed, youth)];
const list = pools.sort((a, b) => a.id.slice(-4).localeCompare(b.id.slice(-4)) || a.category.localeCompare(b.category)).slice(0, total);

const same = (flag, risk) => flag.quote && (risk.quote.includes(flag.quote) || flag.quote.includes(risk.quote));
const sum = { contracts: 0, failed: 0, lost: 0, risks: 0, ai: 0, all: 0, flags: 0, right: 0, laws: 0, lawRight: 0, amounts: 0, amountRight: 0, ungrounded: 0 };
const models = new Set();
const saved = [];
let consecutive = 0;
// fetch gives up after five minutes, and a local model without a graphics card can need more.
async function send(url, form) {
  if (!url.startsWith('http://')) return fetch(url, { method: 'POST', body: form });
  const packed = new Response(form), bytes = Buffer.from(await packed.arrayBuffer());
  return new Promise((resolve, reject) => {
    http.request(url, { method: 'POST', headers: { 'Content-Type': packed.headers.get('content-type'), 'Content-Length': bytes.length } }, async res => {
      const chunks = [];
      for await (const chunk of res) chunks.push(chunk);
      resolve(new Response(Buffer.concat(chunks), { status: res.statusCode }));
    }).on('error', reject).end(bytes);
  });
}
async function check(contract) {
  if (consecutive >= 3) return;
  const body = new FormData();
  body.append('text', contract.text); body.append('lang', 'ru'); body.append('jurisdiction', 'KZ');
  const res = await send(`${base}/api/analyze`, body);
  const report = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok || report.engine === 'search') {
    sum.failed++; sum.lost += contract.risks.length;
    console.log(contract.id, 'no AI answer:', report.error || report.aiError);
    if (++consecutive === 3) console.log('Stopped after three failures in a row.');
    return;
  }
  consecutive = 0;
  if (at > 0) report.flags = addMissedRisks(contract.text, report.flags, 'ru');
  saved.push({ contract, report });
  sum.contracts++; models.add(report.model);
  for (const risk of contract.risks) {
    const hits = report.flags.filter(flag => same(flag, risk));
    sum.risks++;
    if (hits.some(flag => flag.source !== 'rule')) sum.ai++;
    if (hits.length) sum.all++; else if (show) console.log(contract.id, 'missed', risk.type, '|', risk.quote);
    if (hits.length && risk.lawRefIds?.length) { sum.laws++; if (hits.some(flag => risk.lawRefIds.includes(flag.lawRefId))) sum.lawRight++; else if (show) console.log(contract.id, 'law', risk.lawRefIds.join(), 'got', hits.map(f => f.lawRefId || '-').join()); }
  }
  for (const flag of report.flags) {
    sum.flags++;
    if (!flag.quote) sum.ungrounded++;
    if (contract.risks.some(risk => same(flag, risk))) sum.right++; else if (show) console.log(contract.id, 'extra', flag.source || 'ai', flag.risk, flag.title, '|', flag.quote);
  }
  for (const [key, value] of Object.entries(contract.amounts || {})) {
    if (!impactKeys.includes(key)) continue; // the app does not read prices of other contracts
    sum.amounts++;
    if (report.financialTerms[key]?.value === value) sum.amountRight++; else if (show) console.log(contract.id, 'amount', key, value, 'got', report.financialTerms[key]?.value);
  }
}
// Two at a time (ONE=1 for a local model): quick enough, and gentle to the quota per minute.
// --only 8 checks the first eight of the same list, for a slow local model.
const only = process.argv.indexOf('--only');
const queue = only > 0 ? list.slice(0, Number(process.argv[only + 1])) : [...list];
await Promise.all((process.env.ONE ? [0] : [0, 1]).map(async () => { while (queue.length) await check(queue.shift()); }));
if (process.env.SAVE) writeFileSync(process.env.SAVE, JSON.stringify(saved));
const percent = (a, b) => b ? `${a}/${b} = ${(100 * a / b).toFixed(1)}%` : 'no data';
console.log(`\nContracts checked: ${sum.contracts}, no answer: ${sum.failed}, model: ${[...models].join()}
Risks found by the AI alone:      ${percent(sum.ai, sum.risks)}
Risks found by the AI with rules: ${percent(sum.all, sum.risks)}
AI alone, no answer = missed:     ${percent(sum.ai, sum.risks + sum.lost)}
Marks that match a labelled risk: ${percent(sum.right, sum.flags)} (the rest may still be fair remarks)
Expected law article cited:       ${percent(sum.lawRight, sum.laws)}
Amounts read correctly:           ${percent(sum.amountRight, sum.amounts)}
Marks without an exact quote:     ${sum.ungrounded}`);
process.exit(0);
