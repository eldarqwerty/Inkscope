export const TEXT_LIMIT = 60_000;

// Compare against source characters, allowing only changes in whitespace.
export function matchQuotes(text, flags) {
  const offsets = [];
  const normalized = text.replace(/\s+|\S/g, (part, offset) => {
    offsets.push(offset);
    return part.length > 1 || /\s/.test(part) ? ' ' : part;
  });
  offsets.push(text.length);
  return flags.map(({ quote }) => {
    const needle = quote?.trim().replace(/\s+/g, ' ');
    if (!needle || needle.length < 8) return null;
    const at = normalized.indexOf(needle);
    if (at < 0) return null;
    return { start: offsets[at], end: offsets[at + needle.length] };
  });
}

export function groundFlags(text, flags) {
  const matches = matchQuotes(text, flags);
  return flags.map((flag, i) => {
    const hit = matches[i];
    if (hit) return { ...flag, quote: text.slice(hit.start, hit.end) };
    return { ...flag, quote: '', lawStatus: flag.lawRefId ? 'unclear' : 'none' };
  });
}
