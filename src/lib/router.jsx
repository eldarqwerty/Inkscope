import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Two modes: normal paths (/scan?sample=loan) on a real server, or #hash routes
// (#scan, #sample-loan, #privacy) for static hosting inside a sandboxed frame.
const HASH = import.meta.env.VITE_HASH_ROUTER === '1';

function fromHash(hash) {
  const h = (hash || '').replace(/^#/, '');
  if (h === 'scan') return { path: '/scan', search: '' };
  if (h.startsWith('sample-')) return { path: '/scan', search: `?sample=${h.slice(7)}` };
  if (h === 'privacy') return { path: '/privacy', search: '' };
  return { path: '/', search: '' };
}

function toHash(to) {
  const url = new URL(to, 'http://x');
  if (url.pathname.startsWith('/scan')) {
    const sample = url.searchParams.get('sample');
    return sample ? `#sample-${sample}` : '#scan';
  }
  if (url.pathname.startsWith('/privacy')) return '#privacy';
  return '#';
}

export const toHref = to => (HASH ? toHash(to) : to);

function current() {
  return HASH ? fromHash(window.location.hash) : { path: window.location.pathname, search: window.location.search };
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
      if (h === '#') {
        try { window.history.pushState(null, '', window.location.pathname + window.location.search); } catch { /* ignore */ }
        setLoc({ path: '/', search: '' });
      } else if (window.location.hash !== h) {
        window.location.hash = h;
      } else {
        setLoc(fromHash(h));
      }
      return;
    }
    const url = new URL(to, window.location.origin);
    if (url.pathname + url.search === window.location.pathname + window.location.search && url.hash) {
      document.querySelector(url.hash)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    window.history[replace ? 'replaceState' : 'pushState']({}, '', url.pathname + url.search + url.hash);
    setLoc({ path: url.pathname, search: url.search, hash: url.hash });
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
