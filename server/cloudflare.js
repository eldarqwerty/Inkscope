// The site's AI: Gemma 4, an open model that Cloudflare runs (Workers AI). Cloudflare does not
// train on what it receives and does not keep it. Only text is sent, never photos.
// Docs: https://developers.cloudflare.com/workers-ai/platform/data-usage/
import { hasShape } from './alem.js';

const value = key => (process.env[key] || '').trim();
export const cloudflareEnabled = () => Boolean(value('CLOUDFLARE_API_TOKEN') && value('CLOUDFLARE_ACCOUNT_ID'));
export const cloudflareModel = () => value('CLOUDFLARE_MODEL') || '@cf/google/gemma-4-26b-a4b-it';

const fail = (status, code, name = 'Error') => Object.assign(new Error(code), { status, code, name });

// The end of the object, list or text that starts at `from`, or -1 when it is cut off.
function endOf(text, from) {
  let quoted = false, depth = 0;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; } else if (c === '"') quoted = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
    if (!quoted && depth <= 0) return i + 1;
  }
  return -1;
}
const parse = text => { try { return JSON.parse(text); } catch { return undefined; } };

/**
 * Reads an answer that is cut off or has a slip in it, such as one bracket too many. Every top-level
 * field is read on its own, and in a list every item, so one bad item does not cost the whole report.
 * The model sometimes repeats the schema before its answer, so a field counts only when its value has
 * the type that the schema asks for.
 */
export function looseJson(text, schema) {
  const out = {};
  for (const [key, field] of Object.entries(schema.properties)) {
    const type = String(field.type || '').toLowerCase();
    for (const at of text.matchAll(new RegExp(`"${key}"\\s*:\\s*`, 'g'))) {
      const value = type === 'array' ? readList(text, at.index + at[0].length) : readValue(text, at.index + at[0].length);
      const isSchema = value?.type === 'object' && value.properties;
      if (value === undefined || isSchema || !hasShape({ [key]: value }, { required: [key], properties: { [key]: field } })) continue;
      out[key] = value;
      break;
    }
  }
  return out;
}

function readValue(text, i) {
  const word = text.slice(i).match(/^(?:true|false|-?[\d.]+)/)?.[0];
  const end = endOf(text, i);
  return parse(word || (end > 0 ? text.slice(i, end) : ''));
}

function readList(text, i) {
  if (text[i] !== '[') return undefined;
  const list = [];
  for (i++; ;) {
    i += text.slice(i).match(/^[\s,]*/)[0].length;
    const end = '{"'.includes(text[i] || ' ') ? endOf(text, i) : -1;
    if (end < 0) return list;
    const item = parse(text.slice(i, end));
    if (item !== undefined) list.push(item);
    i = end;
  }
}

async function readStream(res, onText) {
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '', finish = '';
  for (;;) {
    const { value: chunk, done } = await reader.read();
    if (done) return finish;
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data: {')) continue;
      const choice = JSON.parse(line.slice(6)).choices?.[0];
      onText(choice?.delta?.content || '');
      finish = choice?.finish_reason || finish;
    }
  }
}

/** Resolves to the reply. `reply.partial` is true when time ran out and only a part of it is there. */
export async function cloudflareJson(systemInstruction, text, schema, timeoutMs, stop) {
  const signal = AbortSignal.any([AbortSignal.timeout(Math.max(1, timeoutMs)), stop].filter(Boolean));
  let answer = '', finish = '', partial = false;
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${value('CLOUDFLARE_ACCOUNT_ID')}/ai/v1/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${value('CLOUDFLARE_API_TOKEN')}`, 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: cloudflareModel(), temperature: 0, max_tokens: 8000, stream: true,
        // Without this the model writes long notes first and answers several times slower.
        chat_template_kwargs: { enable_thinking: false },
        // The strict JSON mode made the same report three times slower (38 s instead of 13 s), so the
        // schema is a part of the prompt and the answer is checked here.
        messages: [
          { role: 'system', content: `${systemInstruction}\n\nReply with ONE JSON object and nothing else. It must follow this schema:\n${JSON.stringify(schema)}` },
          { role: 'user', content: text },
        ],
      }),
    });
    if (!res.ok) {
      res.body?.cancel().catch(() => {});
      if (res.status === 401 || res.status === 403) throw fail(503, 'ai_key_invalid');
      if (res.status === 404) throw fail(502, 'ai_model');
      // 429 also means that the free daily amount is used up. It comes back at 00:00 UTC.
      if (res.status === 429) throw fail(429, 'ai_busy');
      throw res.status >= 500 ? fail(503, 'ai_busy') : fail(502, 'ai_failed');
    }
    finish = await readStream(res, piece => { answer += piece; });
  } catch (err) {
    if (typeof err.code === 'string' && err.status) throw err;
    if (!signal.aborted) throw fail(503, 'ai_busy');
    if (stop?.aborted || !answer) throw fail(504, 'timeout', 'AbortError');
    partial = true;
  }
  if (finish === 'length') partial = true;
  let reply = partial ? undefined : parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));
  if (!hasShape(reply, schema)) {
    reply = looseJson(answer, schema);
    // Of a report that was cut off, only the findings that are complete are of use.
    const empty = Object.values(reply).some(value => Array.isArray(value) && !value.length);
    if (!hasShape(reply, schema) || (partial && empty)) throw partial ? fail(504, 'timeout', 'AbortError') : fail(502, 'bad_response');
    console.warn('[inkscope] answer read in parts:', partial ? 'cut off' : 'broken JSON');
  }
  if (partial) Object.defineProperty(reply, 'partial', { value: true });
  return reply;
}
