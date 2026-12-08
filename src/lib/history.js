// Scan history lives only in this browser (localStorage). Nothing is sent anywhere.
const KEY = 'inkscope.history.v2';
const MAX = 20;

export function loadHistory() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}

export function saveToHistory(analysis, label) {
  const entry = {
    id: crypto.randomUUID?.() || String(Date.now()),
    createdAt: new Date().toISOString(),
    label,
    analysis: { ...analysis, qaToken: undefined },
  };
  const list = [entry, ...loadHistory()].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* quota */ }
  return list;
}

export function removeFromHistory(id) {
  const list = loadHistory().filter(x => x.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ }
  return list;
}

export function clearHistory() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  return [];
}
