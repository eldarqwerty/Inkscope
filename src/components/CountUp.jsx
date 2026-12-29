import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion.js';

// 1757 -> 1 757, never split between lines
const spaced = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

export default function CountUp({ to, duration = 1.6, className }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) { el.textContent = spaced(to); return; }
    const obj = { v: 0 };
    el.textContent = '0';
    const tw = gsap.to(obj, {
      v: to, duration, ease: 'power2.out',
      onUpdate: () => { el.textContent = spaced(Math.round(obj.v)); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
    return () => tw.scrollTrigger?.kill() || tw.kill();
  }, [to, duration]);
  return <span ref={ref} className={className}>{spaced(to)}</span>;
}
