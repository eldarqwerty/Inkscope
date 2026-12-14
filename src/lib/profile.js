const staticBuild = import.meta.env.VITE_STATIC === '1';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key && !staticBuild);
let client;
export function authClient() {
  if (!configured) return null;
  return client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, { auth: { flowType: 'pkce' } }).auth);
}

export async function authHeaders() {
  if (!configured) return {};
  const { data, error } = await (await authClient()).getSession();
  if (error) throw error;
  return data.session ? { Authorization: 'Bearer ' + data.session.access_token } : {};
}

export const base = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
export async function accountRequest(action, plan) {
  const response = await fetch(base + '/api/account', {
    method: 'POST', headers: { 'Content-Type':'application/json', ...await authHeaders() },
    body: JSON.stringify({ action, plan }),
  });
  if (!response.ok) throw Error('account');
  return response.json();
}

export function savedDrafts() {
  try { return JSON.parse(localStorage.getItem('inkscope.drafts')) || []; } catch { return []; }
}
export function storeDrafts(list) {
  localStorage.setItem('inkscope.drafts', JSON.stringify(list.slice(0, 12)));
}
export function localUsage(increment) {
  const key = 'inkscope.usage';
  const month = new Date().toISOString().slice(0, 7);
  let stats = { month, scans:0, questions:0, drafts:0 };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.month === month) stats = saved;
    if (increment) {
      stats[increment]++;
      localStorage.setItem(key, JSON.stringify(stats));
    }
  } catch { /* Private browsing may block storage. */ }
  return stats;
}
