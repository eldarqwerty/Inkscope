// Sends the separate clauses, joined into short contracts, to a deployed site.
// NODE_USE_ENV_PROXY=1 may be needed behind a proxy. About ten model calls.
// node scripts/score-clauses.mjs https://site [file for the raw answers]
import {readFileSync,writeFileSync} from 'node:fs';
const head={rent:'Договор найма квартиры.\nНаймодатель и Наниматель заключили настоящий договор.',job:'Трудовой договор.\nРаботодатель и Работник заключили настоящий договор.',loan:'Договор о предоставлении микрокредита.\nМФО и Заёмщик заключили настоящий договор.',other:'Договор.\nИсполнитель (Продавец) и Клиент (Покупатель, Заказчик) заключили настоящий договор.'};
const jobs=[];for(const n of ['heldout','formal']){const {clauses}=JSON.parse(readFileSync(new URL(`../evaluation/clauses-${n}.json`, import.meta.url)));for(const t in head){const c=clauses.filter(x=>x[0]===t);for(let i=0;i<c.length;i+=14)jobs.push({n,t,c:c.slice(i,i+14)})}}
let ai=0,all=0,risky=0,fair=0,bad=0,lost=0;const out=[];
const run=async j=>{const text=head[j.t]+'\n'+j.c.map((c,i)=>`${i+1}. ${c[1]}`).join('\n');const b=new FormData();b.append('text',text);b.append('lang','ru');b.append('jurisdiction','KZ');
const t0=Date.now();const r=await fetch(`${process.argv[2]}/api/analyze`,{method:'POST',body:b}).then(r=>r.json()).catch(e=>({error:String(e)}));out.push({j,r});const f=r.flags||[];
console.log(j.n,j.t,j.c.length,r.engine||'ai',r.error||r.aiError||'',((Date.now()-t0)/1000|0)+'s',r.summary?.contractType);if(r.engine||r.error)lost++;
for(const c of j.c){const h=f.filter(x=>x.quote&&(x.quote.includes(c[1])||c[1].includes(x.quote)));if(c[2]){risky++;if(h.length)all++;if(h.some(x=>x.source!=='rule'))ai++;else console.log(' AI missed',h.length?'(rule caught)':'','|',c[1])}else{fair++;if(h.length){bad++;console.log(' false',h[0].source||'ai',h[0].risk,h[0].title,'|',c[1])}}}};
await Promise.all([0,1].map(async()=>{while(jobs.length)await run(jobs.shift())}));if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out));
console.log(`UNSEEN ai ${ai}/${risky} with rules ${all}/${risky} false ${bad}/${fair} no-ai ${lost}`);
