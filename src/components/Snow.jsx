import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/motion.js';

// Seasonal snow over the whole screen: small soft dots that drift down and sway.
// White on the black blocks; on the light page white would not show, so there it is a pale blue.
const COUNT = 65;                     // on a laptop screen, fewer on a phone
const DARK = '.lawbase, .final, .footer';
const COLORS = { dark: '255, 255, 255', light: '104, 140, 196' };

const between = (a, b) => a + Math.random() * (b - a);

// The gradient is drawn once. Every flake is a scaled copy of it.
function dot(color) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext('2d');
  const soft = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, `rgba(${color}, 1)`);
  soft.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, 32, 32);
  return sprite;
}

export default function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    if (reducedMotion()) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const sprites = { dark: dot(COLORS.dark), light: dot(COLORS.light) };
    const flakes = [];
    let w = 0, h = 0, raf = 0, last = 0;

    const make = top => ({
      x: Math.random() * w, y: top ? -10 : Math.random() * h,
      radius: between(1, 3.5),
      speedY: between(0.4, 1.2), speedX: between(-0.2, 0.2),
      sway: between(0.2, 0.8), swaySpeed: between(0.01, 0.03), angle: Math.random() * Math.PI * 2,
      opacity: between(0.25, 0.75),
    });
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(1, Math.max(0.4, (w * h) / (1280 * 720))) * COUNT);
      while (flakes.length < n) flakes.push(make(false));
      flakes.length = n;
    };
    const frame = now => {
      raf = requestAnimationFrame(frame);
      const step = Math.min(3, (now - (last || now)) / 16.7);   // the same speed on a 60 and a 144 Hz screen
      last = now;
      const dark = [...document.querySelectorAll(DARK)].map(el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < h);
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.angle += f.swaySpeed * step;
        f.y += f.speedY * step;
        f.x += (Math.sin(f.angle) * f.sway + f.speedX) * step;
        if (f.y > h + 10) Object.assign(f, make(true));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
        const onDark = dark.some(r => f.y > r.top && f.y < r.bottom);
        ctx.globalAlpha = onDark ? f.opacity : Math.min(1, f.opacity * 1.4);
        ctx.drawImage(sprites[onDark ? 'dark' : 'light'], f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
      }
    };
    size();
    window.addEventListener('resize', size);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, []);
  return <canvas className="snow" ref={ref} aria-hidden="true" />;
}
