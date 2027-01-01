import { diffArrays } from 'diff';

/** Keeps a sum such as 4 500 ₸ on one line. */
export const whole = text => (text || '').replace(/(\d) (?=\d{3}(?!\d)|₸)/g, '$1\u00a0');

/** The same, and the last short word or a clause number never ends up alone on a line. */
export const tidy = text => whole(text).replace(/(п\.|ст\.|т\.|cl\.|art\.|No\.) (?=\d)/gi, '$1\u00a0').replace(/ (\S{1,7})$/, '\u00a0$1');

/** 444 is "7 minutes 24 seconds" in the language of the interface. */
export const duration = (seconds, lang) => [['minute', Math.floor(seconds / 60), 'минут'], ['second', seconds % 60, 'секунд']]
  .filter(([, n]) => n > 0)
  .map(([unit, n, kk]) => (lang === 'kk' ? `${n} ${kk}` : new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' }).format(n)))
  .join(' ').replace(/(\d) /g, '$1\u00a0');

const words = text => text.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]/gu) || [];

/** Word by word comparison. The word mode of the library knows Latin only and cuts Cyrillic into letters. */
// A line break in one version and a space in the other is the same thing.
const same = (a, b) => a === b || (!a.trim() && !b.trim());
export const diffText = (before, after, options) => diffArrays(words(before), words(after), { ...options, comparator: same })
  ?.map(part => ({ ...part, value: part.value.join('') }));
