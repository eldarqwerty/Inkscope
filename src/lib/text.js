import { diffArrays } from 'diff';

/** Keeps a sum such as 4 500 ₸ on one line. */
export const whole = text => (text || '').replace(/(\d) (?=\d{3}(?!\d)|₸)/g, '$1\u00a0');

const words = text => text.match(/[\p{L}\p{N}]+|[^\p{L}\p{N}]/gu) || [];

/** Word by word comparison. The word mode of the library knows Latin only and cuts Cyrillic into letters. */
export const diffText = (before, after, options) => diffArrays(words(before), words(after), options)
  ?.map(part => ({ ...part, value: part.value.join('') }));
