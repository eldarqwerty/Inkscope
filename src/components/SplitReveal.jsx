import { useLayoutEffect, useRef } from 'react';
import { gsap, SplitText, reducedMotion } from '../lib/motion.js';
import { useI18n } from '../i18n.jsx';

// Line-by-line masked reveal (React Bits "SplitText" idea, built on GSAP SplitText).
// The element is re-keyed on language change so SplitText never fights React over the DOM.
export default function SplitReveal({ as: Tag = 'h2', children, className, delay = 0, onScroll = true }) {
  const { lang } = useI18n();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    let split;
    const ctx = gsap.context(() => {
      split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: false });
      gsap.from(split.lines, {
        yPercent: 110,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.09,
        delay,
        scrollTrigger: onScroll ? { trigger: el, start: 'top 88%', once: true } : undefined,
      });
    }, el);
    return () => { ctx.revert(); split?.revert(); };
  }, [lang, delay, onScroll]);
  return <Tag key={lang} ref={ref} className={className}>{children}</Tag>;
}
