import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/motion.js';

// Fades/slides in every [data-reveal] child as it enters the viewport.
export default function Reveal({ as: Tag = 'div', children, className, stagger = 0.08, y = 28, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion()) return;
    const ctx = gsap.context(() => {
      const items = root.querySelectorAll('[data-reveal]');
      if (!items.length) return;
      gsap.set(items, { autoAlpha: 0, y });
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: batch => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger }),
      });
    }, root);
    return () => ctx.revert();
  }, [stagger, y]);
  return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
}
