// Starts Inkscope on this computer with a local model. No internet and no key needed.
// npm run offline            only the local model, nothing leaves the computer
// npm run offline -- auto    the online model first (token in .env), the local model without internet
import 'dotenv/config';
import { existsSync } from 'node:fs';

// The plain e4b tag gives a Mac another build (MLX), which repeated itself until the reply was cut.
const model = process.env.OLLAMA_MODEL || 'gemma4:e4b-it-q4_K_M';
const url = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const stop = text => { console.error(`\n${text}\n`); process.exit(1); };

if (!existsSync(new URL('../dist/index.html', import.meta.url))) stop('Сначала собери сайт (один раз): npm run build');
const tags = await fetch(new URL('/api/tags', url)).then(res => res.json()).catch(() => null);
if (!tags) stop('Ollama не запущена. Открой приложение Ollama и повтори. Скачать: https://ollama.com/download');
const names = (tags.models || []).map(item => item.name);
if (!names.some(name => name === model || name === `${model}:latest`)) {
  stop(`Модель ${model} не скачана. Пока есть интернет, выполни: ollama pull ${model}${names.length ? `\nУже скачаны: ${names.join(', ')}. Выбрать другую: OLLAMA_MODEL=имя npm run offline` : ''}`);
}
process.env.OLLAMA_MODEL = model;
process.env.OLLAMA_ONLY = process.argv.includes('auto') ? '0' : '1';
delete process.env.VERCEL;
await import('../server/index.js');
console.log(`Модель: ${model}. Режим: ${process.env.OLLAMA_ONLY === '1' ? 'только этот компьютер' : 'сначала онлайн-модель, без интернета этот компьютер'}.`);
console.log(`Открой http://localhost:${process.env.PORT || 3000}/ru/scan`);
