// The language lives in the address: /en, /ru, /kz (Kazakh), e.g. /ru/scan?sample=loan.
// In the static preview (hash routing) it lives in the hash instead: #ru, #ru/scan, #ru/sample-loan.
export const HASH = import.meta.env.VITE_HASH_ROUTER === '1';

const TO_SLUG = { en: 'en', ru: 'ru', kk: 'kz' };
const FROM_SLUG = { en: 'en', ru: 'ru', kz: 'kk', kk: 'kk' };

export const langSlug = lang => TO_SLUG[lang] || 'en';

// '/ru/scan' -> { lang: 'ru', rest: '/scan' }; '/scan' -> { lang: null, rest: '/scan' }
export function splitLang(p) {
  const m = /^\/?(en|ru|kz|kk)(?=\/|$)/i.exec(p || '');
  if (!m) return { lang: null, rest: p || '/' };
  const rest = (p.slice(m[0].length) || '/').replace(/^(?!\/)/, '/');
  return { lang: FROM_SLUG[m[1].toLowerCase()], rest };
}

export function langFromUrl() {
  if (HASH) return splitLang('/' + window.location.hash.replace(/^#\/?/, '')).lang;
  return splitLang(window.location.pathname).lang;
}

// The slug of the language currently in the address (falls back to the saved/initial language).
export function currentSlug(fallback = 'en') {
  return langSlug(langFromUrl() || fallback);
}
