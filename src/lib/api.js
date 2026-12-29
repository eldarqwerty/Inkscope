import { authHeaders, localUsage, base as API } from './profile.js';
import { redact } from '../../shared/privacy.js';
import { shrinkImage } from './shrink.js';

// API base can point to a separately hosted backend (e.g. frontend on a static host
// that never sleeps, API on Render). Empty = same origin.

export const STATIC = import.meta.env.VITE_STATIC === '1';
// Total upload budget per check. Vercel's free plan rejects requests over ~4.5 MB.
export const MAX_UPLOAD_BYTES = Number(import.meta.env.VITE_MAX_UPLOAD_MB || 20) * 1024 * 1024;

function staticError() {
  const err = new Error('static');
  err.code = 'static';
  return err;
}

async function parse(res) {
  let body = null;
  try { body = await res.json(); } catch { /* ignore */ }
  if (!res.ok) {
    // No JSON means the host answered, not our server: 413 = body too big, 504 = the
    // function ran out of time, other 5xx = the function crashed or is not deployed.
    if (!body?.error) {
      const code = res.status === 413 ? 'file_too_large' : res.status === 504 ? 'timeout' : res.status >= 500 ? 'server_error' : 'generic';
      body = { error: code, detail: `HTTP ${res.status}` };
    }
    const err = new Error(body.error);
    err.code = body.error;
    err.detail = body.detail || '';
    throw err;
  }
  return body;
}

function netError() {
  const err = new Error('network');
  err.code = 'network';
  return err;
}

async function uploadBody(files) {
  const ready = await Promise.all((files || []).map(shrinkImage));
  const total = ready.reduce((n, f) => n + f.size, 0);
  if (total > MAX_UPLOAD_BYTES) {
    const err = new Error('file_too_large');
    err.code = 'file_too_large';
    throw err;
  }
  const fd = new FormData();
  // Original filenames can contain a full name or ID number.
  ready.forEach((file, index) => {
    const suffix = file.type === 'image/jpeg' ? 'jpg' : 'txt';
    fd.append('files', file, `document-${index + 1}.${suffix}`);
  });
  return fd;
}

// The server first sends what its fixed rules found, then the full report, one JSON per line.
async function readReport(res, onEarly) {
  if (!/ndjson/.test(res.headers.get('content-type') || '')) return parse(res);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '', last = null;
  for (;;) {
    const { value, done } = await reader.read();
    rest += value || '';
    const lines = rest.split('\n');
    rest = done ? '' : lines.pop();
    for (const line of lines.filter(Boolean)) {
      last = JSON.parse(line);
      if (last.pending) onEarly?.(last);
    }
    if (done) break;
  }
  if (last && !last.pending && !last.error) return last;
  throw Object.assign(new Error(last?.error || 'network'), { code: last?.error || 'network' });
}

export async function analyzeContract({ files, text, lang, jurisdiction, signal, onEarly }) {
  if (STATIC) throw staticError();
  const fd = await uploadBody(files);
  if (text) fd.append('text', text);
  fd.append('lang', lang);
  fd.append('jurisdiction', jurisdiction);
  let res;
  try {
    res = await fetch(`${API}/api/analyze`, { method: 'POST', headers: { ...await authHeaders(), Accept: 'application/x-ndjson, application/json' }, body: fd, signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw netError();
  }
  const result = await readReport(res, onEarly).catch(e => { throw e.name === 'AbortError' || e.code ? e : netError(); });
  localUsage('scans');
  return result;
}

export async function askContract({ question, lang, contractText, files, jurisdiction }) {
  if (STATIC) throw staticError();
  // A photo that was already read needs no second upload.
  const body = await uploadBody(contractText ? [] : files);
  body.append('question', redact(question));
  if (jurisdiction) body.append('jurisdiction', jurisdiction);
  body.append('lang', lang);
  if (contractText) body.append('contractText', redact(contractText));
  let res;
  try {
    res = await fetch(`${API}/api/ask`, { method: 'POST', headers: await authHeaders(), body });
  } catch {
    throw netError();
  }
  const result = await parse(res);
  localUsage('questions');
  return result;
}

// Wake a sleeping backend (free hosting) while the visitor reads the landing page.
// Resolves to true when the server uses only a model on this computer.
export function warmUp() {
  if (STATIC) return Promise.resolve(false);
  return fetch(`${API}/api/health`, { cache: 'no-store' }).then(res => res.json()).then(body => body.local === true).catch(() => false);
}

export async function extractLease(description, signal) {
  if (STATIC) throw staticError();
  const result = await parse(await fetch(`${API}/api/lease`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', ...await authHeaders() },
    body: JSON.stringify({ description: redact(description) }),
  }));
  if (Object.keys(result).length) localUsage('drafts');
  return result;
}
