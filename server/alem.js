// Optional text provider: open models served by Alem Plus (Astana Hub) through an
// OpenAI-compatible API. Used for text only. Photos still need a vision model.
// Docs: https://doc.alem.ai/services/alemllm.html
const URL = 'https://llm.alem.ai/v1/chat/completions';

export const alemEnabled = () => Boolean(process.env.ALEM_API_KEY);
export const alemModel = () => (process.env.ALEM_MODEL || 'alemllm').trim();

const fail = (status, code, message = code) => Object.assign(new Error(message), { status, code });

// Models may wrap JSON in reasoning, prose or code fences.
export function readJson(text) {
  const clean = String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '');
  const from = clean.indexOf('{'), to = clean.lastIndexOf('}');
  if (from < 0 || to <= from) throw fail(502, 'empty_response');
  try { return JSON.parse(clean.slice(from, to + 1)); } catch { throw fail(502, 'bad_response'); }
}

// The API has no guaranteed schema mode, so check the parts the app cannot work without.
export function hasShape(value, schema) {
  return (schema.required || []).every(key => {
    const type = String(schema.properties?.[key]?.type || '').toLowerCase();
    const v = value?.[key];
    if (type === 'array') return Array.isArray(v);
    if (type === 'object') return v !== null && typeof v === 'object' && !Array.isArray(v);
    return type ? typeof v === (type === 'integer' ? 'number' : type) : v !== undefined;
  });
}

export async function alemJson(systemInstruction, text, schema, timeoutMs) {
  let res;
  try {
    res = await fetch(URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.ALEM_API_KEY.trim()}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: alemModel(), temperature: 0,
        messages: [
          { role: 'system', content: `${systemInstruction}\n\nReply with ONE JSON object and nothing else. It must follow this schema:\n${JSON.stringify(schema)}` },
          { role: 'user', content: text },
        ],
      }),
    });
  } catch (err) {
    throw fail(504, err?.name === 'TimeoutError' ? 'timeout' : 'ai_failed');
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw fail(503, 'ai_key_invalid');
    throw fail(503, res.status === 429 || res.status >= 500 ? 'ai_busy' : 'ai_failed');
  }
  const body = await res.json().catch(() => null);
  const choice = body?.choices?.[0];
  if (choice?.finish_reason === 'length') throw fail(502, 'too_long');
  const value = readJson(choice?.message?.content);
  if (!hasShape(value, schema)) throw fail(502, 'bad_response');
  return value;
}
