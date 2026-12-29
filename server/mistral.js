// Backup provider: Mistral (France). Asked only when Gemini is busy, silent or out of quota.
// Reads text and page images. Docs: https://docs.mistral.ai/api
// The model is pinned: "-latest" could move to a preview model, and Mistral may train on what
// preview models receive even when training is switched off in the account.
import { hasShape, readJson } from './alem.js';
import { plainSchema } from './ollama.js';

const API = 'https://api.mistral.ai/v1/chat/completions';
const IMAGE = /^image\/(jpeg|png|webp)$/;

export const mistralEnabled = () => Boolean((process.env.MISTRAL_API_KEY || '').trim());
export const mistralModel = () => (process.env.MISTRAL_MODEL || 'mistral-small-2603').trim();
export const mistralReads = parts => parts.every(part => typeof part.text === 'string' || IMAGE.test(part.inlineData?.mimeType || ''));

const fail = (status, code, name = 'Error') => Object.assign(new Error(code), { status, code, name });

// Strict mode wants every object closed.
export function closedSchema(schema) {
  if (Array.isArray(schema)) return schema.map(closedSchema);
  if (!schema || typeof schema !== 'object') return schema;
  const out = Object.fromEntries(Object.entries(schema).map(([key, value]) => [key, closedSchema(value)]));
  return out.type === 'object' ? { ...out, additionalProperties: false } : out;
}

export async function mistralJson(systemInstruction, parts, schema, timeoutMs, stop) {
  const signals = [AbortSignal.timeout(Math.max(1, timeoutMs)), stop].filter(Boolean);
  const signal = AbortSignal.any(signals);
  const content = parts.map(part => (part.inlineData
    ? { type: 'image_url', image_url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` }
    : { type: 'text', text: part.text }));
  let res, body;
  try {
    res = await fetch(API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.MISTRAL_API_KEY.trim()}`, 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: mistralModel(), temperature: 0, reasoning_effort: 'none',
        response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: closedSchema(plainSchema(schema)) } },
        messages: [{ role: 'system', content: systemInstruction }, { role: 'user', content }],
      }),
    });
    body = await res.json().catch(err => { if (signal.aborted) throw err; return null; });
  } catch {
    throw signal.aborted ? fail(504, 'timeout', 'AbortError') : fail(503, 'ai_busy');
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw fail(res.status, 'backup_key');
    if (res.status === 429 || res.status >= 500) throw fail(res.status === 429 ? 429 : 503, 'ai_busy');
    throw fail(res.status, 'ai_failed');
  }
  const choice = body?.choices?.[0];
  if (choice?.finish_reason === 'length') throw fail(502, 'too_long');
  const value = readJson(choice?.message?.content);
  if (!hasShape(value, schema)) throw fail(502, 'bad_response');
  return value;
}
