// Offline provider: an open model that Ollama runs on this computer. The contract stays here.
// Set OLLAMA_MODEL to enable it. Gemini is still asked first if it has a key, unless
// OLLAMA_ONLY=1. Docs: https://docs.ollama.com/api
import http from 'node:http';
import { hasShape, readJson } from './alem.js';

export const ollamaModel = () => (process.env.OLLAMA_MODEL || '').trim();
export const ollamaEnabled = () => Boolean(ollamaModel());
export const ollamaOnly = () => ollamaEnabled() && process.env.OLLAMA_ONLY === '1';
const timeoutMs = () => Number(process.env.OLLAMA_TIMEOUT_MS || 600000);

const fail = (status, code, message = code) => Object.assign(new Error(message), { status, code });

// Ollama wants plain JSON Schema. The Gemini schema has type names in capitals.
export function plainSchema(schema) {
  if (Array.isArray(schema)) return schema.map(plainSchema);
  if (!schema || typeof schema !== 'object') return schema;
  return Object.fromEntries(Object.entries(schema).map(([key, value]) =>
    [key, key === 'type' && typeof value === 'string' ? value.toLowerCase() : plainSchema(value)]));
}

// Room for the prompt and the answer. Without it Ollama silently cuts the start of the prompt.
export function contextSize(chars, images = 0) {
  const need = Math.ceil(chars / 2.6) + images * 1500 + 5000;
  if (need > 32768) throw fail(413, 'text_too_long');
  return Math.ceil(need / 8192) * 8192;
}

// Not fetch: it gives up after five minutes without a reply, and a laptop can need longer.
function post(body) {
  return new Promise((resolve, reject) => {
    const url = new URL('/api/chat', process.env.OLLAMA_URL || 'http://127.0.0.1:11434');
    const req = http.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(timeoutMs()) }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(JSON.stringify(body));
  });
}

export async function ollamaJson(systemInstruction, parts, schema) {
  const images = parts.filter(part => part.inlineData);
  const text = parts.map(part => part.text).filter(Boolean).join('\n\n');
  const format = plainSchema(schema);
  const system = `${systemInstruction}\n\nReply with one JSON object that follows the schema.`;
  let res;
  try {
    res = await post({
      model: ollamaModel(), stream: false, think: false, format, keep_alive: '30m',
      options: { temperature: 0, num_ctx: contextSize(system.length + text.length + JSON.stringify(format).length, images.length) },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: text || 'Read the pages.', ...(images.length ? { images: images.map(part => part.inlineData.data) } : {}) },
      ],
    });
  } catch (err) {
    if (err.code === 'text_too_long') throw err;
    throw err?.name === 'TimeoutError' ? fail(504, 'timeout') : fail(503, 'ollama_off');
  }
  let body = null;
  try { body = JSON.parse(res.text); } catch { /* handled below */ }
  if (res.status !== 200) {
    if (res.status === 404) throw fail(503, 'ollama_model');
    throw fail(502, images.length ? 'ollama_photo' : 'ai_failed', String(body?.error || ''));
  }
  if (body?.done_reason === 'length') throw fail(502, 'too_long');
  const value = readJson(body?.message?.content);
  if (!hasShape(value, schema)) throw fail(502, 'bad_response');
  return value;
}
