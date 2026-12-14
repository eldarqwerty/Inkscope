// Best-effort for plain text. Keep whitespace outside matches and preserve sums/dates.
const patterns = [
  /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,
  /\bKZ\d{2}(?:[ -]?[A-Z\d]){16}\b/gi,
  /(?<!\d)\d{4}(?:[ -]?\d{4}){3}(?!\d)/g,
  /(?<!\d)\d{6}[ -]?\d{6}(?!\d)/g,
  /(?<!\d)(?:\+7|8)[ (.-]*[67]\d{2}[ ).-]*\d{3}[ .-]*\d{2}[ .-]*\d{2}(?!\d)/g,
];
export function redact(text) {
  return patterns.reduce((str, pattern) => str.replace(pattern, '[•••]'), text);
}
