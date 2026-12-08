import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText };

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Native browser scrolling on purpose: smooth-scroll libraries make the wheel feel
// "on ice", which our older users found uncomfortable.

function targetTop(target, offset) {
  if (typeof target === 'number') return target;
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return null;
  return el.getBoundingClientRect().top + window.scrollY + offset;
}

export function scrollToTarget(target, offset = -84) {
  const top = targetTop(target, offset);
  if (top === null) return;
  window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion() ? 'auto' : 'smooth' });
}

export function scrollTop() {
  window.scrollTo(0, 0);
}
