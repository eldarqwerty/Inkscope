import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { HASH, splitLang, currentSlug } from './lang.js';

// Two modes: normal paths (/ru/scan?sample=loan) on a real server, or #hash routes
// (#ru/scan, #ru/sample-loan, #ru/privacy) for static hosting inside a sandboxed frame.
// Every address starts with the language; the app itself works with paths without it.

function fromHash(hash) {
  const h = splitLang('/' + (hash || '').replace(/^#\/?/, '')).rest.replace(/^\//, '');
  if (h === 'scan') return { path: '/scan', search: '' };
  if (h.startsWith('sample-')) return { path: '/scan', search: `?sample=${h.slice(7)}` };
  if (['account','login','pricing','templates','compare','terms'].includes(h)) return { path:'/'+h, search:'' };
  if (h === 'create') return { path: '/create', search: '' };
  if (h === 'privacy') return { path: '/privacy', search: '' };
  return { path: '/', search: '' };
}

function hashRoute(to) {
  const url = new URL(to, 'http://x');
  if (url.pathname.startsWith('/scan')) {
    const sample = url.searchParams.get('sample');
    return sample ? `/sample-${sample}` : '/scan';
  }
  if (['/account','/login','/pricing','/templates','/compare','/terms'].includes(url.pathname)) return url.pathname;
  if (url.pathname === '/create') return '/create';
  if (url.pathname.startsWith('/privacy')) return '/privacy';
  return '';
}

function toHash(to) {
  return `#${currentSlug()}${hashRoute(to)}`;
}

// '/scan?x=1#how' -> '/ru/scan?x=1#how'
function withLang(to) {
  const url = new URL(to, 'http://x');
  const p = url.pathname === '/' ? '' : url.pathname;
  return `/${currentSlug()}${p}${url.search}${url.hash}`;
}

export const toHref = to => (HASH ? toHash(to) : withLang(to));

function current() {
  return HASH
    ? fromHash(window.location.hash)
    : { path: splitLang(window.location.pathname).rest, search: window.location.search };
}

const RouterCtx = createContext(null);

export function RouterProvider({ children }) {
  const [loc, setLoc] = useState(current);
  useEffect(() => {
    const on = () => setLoc(current());
    window.addEventListener(HASH ? 'hashchange' : 'popstate', on);
    return () => window.removeEventListener(HASH ? 'hashchange' : 'popstate', on);
  }, []);
  const navigate = useCallback((to, { replace = false } = {}) => {
    if (HASH) {
      const h = toHash(to);
      if (window.location.hash !== h) {
        window.location.hash = h;
      } else {
        setLoc(fromHash(h));
      }
      return;
    }
    const url = new URL(withLang(to), window.location.origin);
    if (url.pathname + url.search === window.location.pathname + window.location.search && url.hash) {
      document.querySelector(url.hash)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    window.history[replace ? 'replaceState' : 'pushState']({}, '', url.pathname + url.search + url.hash);
    setLoc({ path: splitLang(url.pathname).rest, search: url.search, hash: url.hash });
  }, []);
  return <RouterCtx.Provider value={{ ...loc, navigate }}>{children}</RouterCtx.Provider>;
}

export const useRouter = () => useContext(RouterCtx);

export function Link({ to, children, onClick, ...rest }) {
  const { navigate } = useRouter();
  return (
    <a
      href={toHref(to)}
      onClick={e => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
