import { matchQuotes, TEXT_LIMIT } from './evidence.js';

export function proposals(analysis) {
  return [
    ...analysis.flags.map(({ title, quote, replacement, whatToSay }) => ({
      title, quote, wording: replacement || '', note: whatToSay,
    })),
    ...analysis.missing.filter(m => m.suggestedClause).map(m => ({
      title: m.title, wording: m.suggestedClause, addition: true,
    })),
  ];
}

// Apply only an exact, unique passage, and only if it was in the original.
// Handle overlaps by checking the current draft again on every edit.
export function applyEdit(source, draft, { quote, wording, addition }) {
  const value = wording.trim();
  if (!source || !draft.trim() || !value || draft.includes(value)) return null;
  if (addition) {
    const next = draft.trimEnd() + '\n\n' + value;
    return next.length <= TEXT_LIMIT ? next : null;
  }
  if (!quote || quote.trim().length < 8) return null;
  for (const text of [source, draft]) {
    if (!text.includes(quote) || text.indexOf(quote) !== text.lastIndexOf(quote)) return null;
  }
  const next = draft.replace(quote, () => value);
  return next.length <= TEXT_LIMIT ? next : null;
}

// This is a wording comparison, never a legal verdict.
export function compareEdits(draft, edits) {
  const original = matchQuotes(draft, edits);
  const proposed = matchQuotes(draft, edits.map(edit => ({ quote: edit.wording })));
  return edits.map((edit, i) => {
    if (original[i]) return 'retained';
    if (!edit.addition && !edit.quote) return 'unknown';
    if (proposed[i]) return 'present';
    return edit.addition ? 'absent' : 'changed';
  });
}
