import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion.js';
import keys from '../assets/home/keys.webp';
import clock from '../assets/home/clock.webp';
import shadow from '../assets/home/coins-shadow.webp';

// Every coin is a layer of one picture and carries the shade it throws on the coins below.
const COINS = Object.values(import.meta.glob('../assets/home/coin-*.webp', { eager: true, import: 'default' }));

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
    .from(el.querySelector('.to-shadow'), { autoAlpha: 0, duration: 1.2 }, 0.1)
    .from(el.querySelectorAll('.to-coin'), { autoAlpha: 0, duration: 0.07, stagger: 0.16 }, 0)
    .from(el.querySelectorAll('.to-coin'), { y: -150, duration: 0.5, ease: 'bounce.out', stagger: 0.16 }, 0),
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
      {id === 'job' && <><img src={clock} width="720" height="624" alt="" loading="lazy" /><div className="to-dial"><i className="to-hour" /><i className="to-minute" /></div></>}
      {id === 'loan' && <>
        <img className="to-shadow" src={shadow} width="560" height="509" alt="" loading="lazy" />
        {COINS.map(src => <img className="to-coin" key={src} src={src} width="560" height="509" alt="" loading="lazy" />)}
      </>}
    </div>
  );
}
