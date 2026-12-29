// Downloads the full official texts of the acts used by the law search and splits them into
// articles. Source: adilet.zan.kz, the Ministry of Justice legal database. Run it by hand
// when a law changes, review the diff, then commit. It opens 16 pages, one per second.
//
// node scripts/build-law-base.mjs [folder with saved <lang>-<doc>.json answers]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACTS } from '../shared/kzLaw.js';

const [saved] = process.argv.slice(2);
const LANGS = { ru: 'rus', kk: 'kaz' };
const entities = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', laquo: '«', raquo: '»', ndash: '–', mdash: '—' };
const plain = html => html.replace(/<sup>(.*?)<\/sup>/gs, '-$1').replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&(\w+);/g, (all, name) => entities[name] ?? all)
  .replace(/\s+/g, ' ').trim();
// "Статья 9-1. Порядок", "Статья 282. Валюта", "36-бап. Еңбек", "9-1-бап. Тәртіп"
const HEAD = { ru: /^Статья (\d+(?:-\d+)*)\s*\.?\s*(.*)$/u, kk: /^(\d+(?:-\d+)*)-бап\s*\.?\s*(.*)$/u };
const GONE = { ru: /^(?:Статья \S+ )?(?:исключен|утратил)/iu, kk: /^(?:\S+ )?(?:алып тасталды|күші жойыл)/iu };

async function load(doc, lang) {
  const name = `${LANGS[lang]}-${doc}`;
  if (saved) return JSON.parse(readFileSync(join(saved, name + '.json'), 'utf8')).document;
  await new Promise(done => setTimeout(done, 1000));
  const res = await fetch(`https://adilet.zan.kz/api/documents/by-ngr/${doc}?language=${LANGS[lang]}`, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.json()).document;
}

function split(html, lang) {
  // Editors' notes about amendments are not part of the law.
  const body = html.replace(/<span class="note">.*?<\/span>(?:\s*<a [^>]*>.*?<\/a>\s*(?=<span class="note">))?/gs, '');
  const out = new Map();
  let current = null;
  for (const [, tag, inner] of body.matchAll(/<(p|h3|td)\b[^>]*>(.*?)<\/\1>/gs)) {
    const text = plain(inner);
    const head = (tag === 'h3' || /<b>/.test(inner)) && text.match(HEAD[lang]);
    if (head) {
      current = { title: head[2].replace(/\.$/, ''), text: [] };
      if (!out.has(head[1])) out.set(head[1], current);
    } else if (tag === 'h3' || /<b>/.test(inner) && /^(?:Глава|Раздел|Подраздел|Параграф|§|\d+-(?:тарау|бөлім)|\d+-параграф)/iu.test(text)) current = null;
    else if (current && text && !/^(?:Сноска|Ескерту|Примечание ИЗПИ|ЗҚАИ-ның ескертпесі)/iu.test(text)) current.text.push(text);
  }
  return out;
}

const laws = [], editions = {};
for (const [act, { doc }] of Object.entries(ACTS)) {
  const parts = {};
  for (const lang of Object.keys(LANGS)) {
    const document = await load(doc, lang);
    if (!document.is_actual) throw new Error(`${act} ${lang} is not in force`);
    parts[lang] = split(document.text_content, lang);
    // Dates are stored as midnight in Kazakhstan, in UTC.
    if (lang === 'ru') editions[act] = new Date(+new Date(document.end_date) + 6 * 36e5).toISOString().slice(0, 10);
  }
  for (const [n, ru] of parts.ru) {
    const kk = parts.kk.get(n);
    if (!ru.text.length || GONE.ru.test(ru.title) || GONE.ru.test(ru.text[0])) continue;
    laws.push({ act, n, title: { ru: ru.title, kk: kk?.title || '' }, text: { ru: ru.text, kk: kk && !GONE.kk.test(kk.text[0] || '') ? kk.text : [] } });
  }
  console.log(act, laws.filter(law => law.act === act).length, 'articles, edition', editions[act]);
}
// One article per line keeps the Git diff readable after an update.
writeFileSync(new URL('../server/law/laws.json', import.meta.url),
  `{"editions":${JSON.stringify(editions)},"laws":[\n${laws.map(law => JSON.stringify(law)).join(',\n')}\n]}\n`);
