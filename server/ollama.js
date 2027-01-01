// Offline provider: an open model that Ollama runs on this computer. The contract stays here.
// Set OLLAMA_MODEL to enable it. The online model is still asked first if it has a key, unless
// OLLAMA_ONLY=1. Docs: https://docs.ollama.com/api
import http from 'node:http';
import { hasShape, readJson } from './alem.js';

export const ollamaModel = () => (process.env.OLLAMA_MODEL || '').trim();
export const ollamaEnabled = () => Boolean(ollamaModel());
export const ollamaOnly = () => ollamaEnabled() && process.env.OLLAMA_ONLY === '1';
const timeoutMs = () => Number(process.env.OLLAMA_TIMEOUT_MS || 600000);

const fail = (status, code, message = code) => Object.assign(new Error(message), { status, code });

// Room for the prompt and the answer. Without it Ollama silently cuts the start of the prompt.
const REPLY = 5000; // tokens. Without a limit a small model that repeats itself can go on for an hour
export function contextSize(chars) {
  const need = Math.ceil(chars / 2.6) + REPLY;
  if (need > 49152) throw fail(413, 'text_too_long');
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

// again: the same request after a reply that went in circles. A little randomness gets the model out,
// and the helper model that guesses words ahead is off, in case it caused the trouble.
export async function ollamaJson(systemInstruction, parts, schema, again = false) {
  const text = parts.map(part => part.text).join('\n\n');
  const system = `${systemInstruction}\n\nReply with one JSON object that follows the schema.`;
  let res;
  try {
    res = await post({
      model: ollamaModel(), stream: false, think: false, format: schema, keep_alive: '30m',
      options: { ...(again ? { temperature: 0.4, repeat_penalty: 1.1, draft_num_predict: 0 } : { temperature: 0 }), num_predict: REPLY, num_ctx: contextSize(system.length + text.length + JSON.stringify(schema).length) },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: text },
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
    throw fail(502, 'ai_failed', String(body?.error || ''));
  }
  // Shown only in the terminal of this computer. The end of the reply tells whether the model repeated itself.
  if (body?.done_reason === 'length') console.warn(`[inkscope] the local reply was cut: ${body.prompt_eval_count} tokens in, ${body.eval_count} out, ends with ${JSON.stringify(String(body.message?.content || '').slice(-120))}`);
  if (body?.done_reason === 'length') throw fail(502, 'too_long');
  const value = readJson(body?.message?.content);
  if (!hasShape(value, schema)) throw fail(502, 'bad_response');
  return value;
}
