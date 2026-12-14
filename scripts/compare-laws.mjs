import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LAW_REFS, lawUrl } from '../shared/kzLaw.js';

// Compare full article extracts, including amendment notes. Never publish changes automatically.
const [previous, current] = process.argv.slice(2);
if (!previous || !current) throw new Error('Provide the reviewed and candidate article directories.');
function article(folder, id) {
  try {
    return readFileSync(join(folder, id + '.txt'), 'utf8').replace(/\s+/g, ' ').trim();
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
}
const pending = [];
for (const id of Object.keys(LAW_REFS)) {
  const before = article(previous, id);
  const after = article(current, id);
  if (before && before === after) continue;
  const status = !after ? 'missing current text' : !before ? 'missing reviewed text' : 'changed';
  pending.push({ id, status, source: lawUrl(id) });
}
console.log(JSON.stringify({ articles: Object.keys(LAW_REFS).length, pending }, null, 2));
if (pending.length) process.exitCode = 1;
