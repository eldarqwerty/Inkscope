import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion.js';

export default function CountUp({ to, duration = 1.6, className }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) { el.textContent = String(to); return; }
    const obj = { v: 0 };
    el.textContent = '0';
    const tw = gsap.to(obj, {
      v: to, duration, ease: 'power2.out',
      onUpdate: () => { el.textContent = String(Math.round(obj.v)); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
    return () => tw.scrollTrigger?.kill() || tw.kill();
  }, [to, duration]);
  return <span ref={ref} className={className}>{to}</span>;
}
