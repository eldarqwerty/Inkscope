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

export async function analyzeContract({ files, text, lang, jurisdiction, signal }) {
  if (STATIC) throw staticError();
  const fd = await uploadBody(files);
  if (text) fd.append('text', text);
  fd.append('lang', lang);
  fd.append('jurisdiction', jurisdiction);
  let res;
  try {
    res = await fetch(`${API}/api/analyze`, { method: 'POST', headers: await authHeaders(), body: fd, signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw netError();
  }
  const result = await parse(res);
  localUsage('scans');
  return result;
}

export async function askContract({ question, lang, contractText, files }) {
  if (STATIC) throw staticError();
  const body = await uploadBody(files);
  body.append('question', redact(question));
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

export async function paymentsEnabled() {
  if (STATIC) return false;
  try { return (await parse(await fetch(`${API}/api/pay`))).enabled === true; } catch { return false; }
}

// Opens the payment page of Freedom Pay. Card details are entered there, never here.
export async function openCheckout(plan, lang) {
  const { url, method, fields } = await parse(await fetch(`${API}/api/pay`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, lang }),
  }));
  const form = Object.assign(document.createElement('form'), { action: url, method });
  for (const [name, value] of Object.entries(fields)) {
    form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }));
  }
  document.body.append(form);
  form.submit();
}

// Wake a sleeping backend (free hosting) while the visitor reads the landing page.
export function warmUp() {
  if (STATIC) return;
  fetch(`${API}/api/health`, { cache: 'no-store' }).catch(() => {});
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
