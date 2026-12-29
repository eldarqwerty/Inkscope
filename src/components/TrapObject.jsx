import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion.js';
import keys from '../assets/home/keys.webp';
import clock from '../assets/home/clock.webp';
import coin from '../assets/home/coin.webp';

// How far each coin of the stack lies off its axis, in % of its width.
const COINS = [0, 2.4, -1.2, 1.6, -2, 0.8, -0.6, 1.8];

// Rendered by scripts/home-3d/objects.py. What moves here shows what the clause does.
const MOVES = {
  // the keys are left behind, still swinging
  rent: (el, tl) => tl.from(el.querySelector('img'), { rotation: 13, duration: 2.6, ease: 'elastic.out(1.1, 0.28)' }),
  // the working day runs from six to eleven at night
  job: (el, tl) => tl
    .fromTo(el.querySelector('.to-hour'), { rotation: 180 }, { rotation: 330, duration: 2.4, ease: 'power2.inOut' }, 0)
    .fromTo(el.querySelector('.to-minute'), { rotation: 0 }, { rotation: 1800, duration: 2.4, ease: 'power2.inOut' }, 0),
  // one more every day
  loan: (el, tl) => tl
    .from(el.querySelector('i'), { autoAlpha: 0, duration: 1.4 }, 0.3)
    .from(el.querySelectorAll('img'), { autoAlpha: 0, duration: 0.07, stagger: 0.16 }, 0)
    .from(el.querySelectorAll('img'), { y: -150, duration: 0.5, ease: 'bounce.out', stagger: 0.16 }, 0),
};

export default function TrapObject({ id }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const el = ref.current;
    const row = el.closest('.trap');
    let tl;
    const ctx = gsap.context(() => {
      tl = MOVES[id](el, gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 72%', once: true } }));
    });
    const again = e => { if (e.pointerType === 'mouse' && !tl.isActive() && tl.progress() === 1) tl.restart(); };
    row.addEventListener('pointerenter', again);
    return () => { row.removeEventListener('pointerenter', again); ctx.revert(); };
  }, [id]);
  return (
    <div className={`trap-object to-${id}`} ref={ref} aria-hidden="true">
      {id === 'rent' && <img src={keys} width="640" height="873" alt="" loading="lazy" />}
      {id === 'job' && <><img src={clock} width="640" height="738" alt="" loading="lazy" /><i className="to-hour" /><i className="to-minute" /></>}
      {id === 'loan' && <i />}
      {id === 'loan' && COINS.map((x, i) => (
        <img key={i} src={coin} width="400" height="256" alt="" loading="lazy" style={{ left: `${x}%`, '--n': i }} />
      ))}
    </div>
  );
}
