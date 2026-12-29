import { useEffect, useState } from 'react';
import { loginAddress } from '../../shared/login.js';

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

const failure = code => Object.assign(Error(code), { code });

/** Throws an error whose code is a key of the messages on the sign-in page. */
export async function signIn(login, password, create) {
  if (create) {
    const response = await fetch(base + '/api/signup', {
      method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify({ login, password }),
    });
    if (!response.ok) throw failure(response.status === 429 ? 'busy' : (await response.json().catch(() => ({}))).error || 'unavailable');
  }
  const { error } = await (await authClient()).signInWithPassword({ email: loginAddress(login), password });
  if (error) throw failure(error.code === 'invalid_credentials' || error.status === 400 ? 'wrong' : error.status === 429 ? 'busy' : 'unavailable');
}

/** Name and surname never go to the server: the contracts and the greeting need them only here. */
const personKey = login => 'inkscope.person.' + login;
export function savedPerson(login) {
  try { const { first = '', last = '' } = JSON.parse(localStorage.getItem(personKey(login))) || {}; return { first, last }; } catch { return { first:'', last:'' }; }
}
export function storePerson(login, person) {
  try {
    if (person) localStorage.setItem(personKey(login), JSON.stringify({ first: person.first.trim().slice(0,60), last: person.last.trim().slice(0,60) }));
    else localStorage.removeItem(personKey(login));
  } catch { /* storage is off: the name is simply not kept */ }
}
export const fullName = login => Object.values(savedPerson(login)).filter(Boolean).join(' ');

/** Reads the saved session without loading the Supabase library, so the menu costs nothing. */
export function storedUser() {
  if (!configured) return null;
  try { return JSON.parse(localStorage.getItem(`sb-${new URL(url).hostname.split('.')[0]}-auth-token`))?.user || null; } catch { return null; }
}

export function useAccount() {
  const [user, setUser] = useState(storedUser);
  const [profile, set] = useState(null);
  const [message, notify] = useState('');
  const id = user?.id;
  useEffect(() => {
    if (!configured) return;
    let subscription, active = true;
    authClient().then(auth => {
      if (active) subscription = auth.onAuthStateChange((_event, session) => setUser(session?.user || null)).data.subscription;
    }).catch(() => notify('error'));
    return () => { active = false; subscription?.unsubscribe(); };
  }, []);
  useEffect(() => {
    set(null);
    if (!id) return;
    let active = true;
    accountRequest('profile').then(p => { if (active) set(p); }).catch(() => { if (active) notify('error'); });
    return () => { active = false; };
  }, [id]);
  return { user, profile, set, message, notify };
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
