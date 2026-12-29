import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// The flat stack stays for people who asked for less motion or less data, for weak phones and
// for browsers without a real graphics card.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)');
function canDraw() {
  const { connection, deviceMemory, hardwareConcurrency } = navigator;
  if (calm().matches || connection?.saveData || /[23]g/.test(connection?.effectiveType || '')) return false;
  if (deviceMemory <= 2 || hardwareConcurrency <= 2) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** 'wait' while the 3D stack loads, then '3d', or 'flat' if it can not or is late. */
export function useStack(ref, index) {
  const [view, setView] = useState(() => canDraw() ? 'wait' : 'flat');
  const stack = useRef(null);
  const shown = useRef(index);

  useEffect(() => {
    if (view !== 'wait') return undefined;
    let over = false;
    let made = null;
    const flat = () => {
      over = true;
      clearTimeout(late);
      clearTimeout(slow);
      if (made) ref.current.dataset.still = '';   // seen once, do not play it again
      made?.destroy();
      made = stack.current = null;
      setView('flat');
    };
    const late = setTimeout(flat, 2500);
    const slow = setTimeout(flat, 1000);     // the fonts are still on their way: do not ask for more
    const quiet = calm();
    quiet.addEventListener('change', flat);
    document.fonts.ready
      .then(() => new Promise(done => (window.requestIdleCallback || setTimeout)(done, { timeout: 400 })))
      .then(() => { clearTimeout(slow); return over ? null : import('./stack3d.js'); })
      .then(m => m && !over ? m.createStack(ref.current, flat) : null)
      .then(s => {
        if (!s) return;
        if (over) return void s.destroy();
        clearTimeout(late);
        made = stack.current = s;
        s.start();
        setView('3d');
      })
      .catch(e => {
        if (over) return;
        console.warn('[inkscope] flat stack:', e.message);
        flat();
      });
    return () => {
      over = true;
      clearTimeout(late);
      clearTimeout(slow);
      quiet.removeEventListener('change', flat);
      made?.destroy();
      stack.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    delete ref.current.dataset.still;
    if (!stack.current) return;
    ref.current.dataset.turned = '';
    stack.current.change();
  }, [index]);

  return view;
}
