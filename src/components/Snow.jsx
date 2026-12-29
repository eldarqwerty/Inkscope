import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/motion.js';

// Seasonal snow over the whole screen: soft dots that drift down and sway.
// A flake bursts when the pointer or a finger touches it, and a new one comes from the top.
// White on the black blocks; on the light page white would not show, so there it is a pale blue.
const COUNT = 75;                     // on a laptop screen, fewer on a phone
const DARK = '.lawbase, .final, .footer';
const COLORS = { dark: '255, 255, 255', light: '124, 160, 212' };

const REACH = 12;                     // px around a flake that still count as a touch
const BURST = 420;                    // ms
const DROPS = 7;

const between = (a, b) => a + Math.random() * (b - a);

// The gradient is drawn once. Every flake is a scaled copy of it.
function dot(color) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext('2d');
  const soft = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, `rgba(${color}, 1)`);
  soft.addColorStop(0.45, `rgba(${color}, 0.85)`);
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
    const flakes = [], bursts = [];
    let from = null;                  // where the pointer was, so that a quick move misses nothing
    let w = 0, h = 0, raf = 0, last = 0;

    const make = top => ({
      x: Math.random() * w, y: top ? between(-60, -10) : Math.random() * h,
      radius: between(2.5, 6.5),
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
    const touch = e => {
      const { clientX: x, clientY: y } = e;
      const a = e.type === 'pointermove' && from ? from : { x, y };
      from = { x, y };
      const dx = x - a.x, dy = y - a.y, long = dx * dx + dy * dy;
      for (const f of flakes) {
        const t = long ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.y - a.y) * dy) / long)) : 0;
        if (Math.hypot(f.x - a.x - t * dx, f.y - a.y - t * dy) > f.radius + REACH) continue;
        bursts.push({ x: f.x, y: f.y, radius: f.radius, opacity: f.opacity, turn: Math.random() * Math.PI, start: performance.now() });
        Object.assign(f, make(true));
      }
    };
    const leave = () => { from = null; };
    const frame = now => {
      raf = requestAnimationFrame(frame);
      const step = Math.min(3, (now - (last || now)) / 16.7);   // the same speed on a 60 and a 144 Hz screen
      last = now;
      const dark = [...document.querySelectorAll(DARK)].map(el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < h);
      const under = y => (dark.some(r => y > r.top && y < r.bottom) ? 'dark' : 'light');
      const strength = (f, kind) => (kind === 'dark' ? f.opacity : Math.min(1, f.opacity * 1.2));
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.angle += f.swaySpeed * step;
        f.y += f.speedY * step;
        f.x += (Math.sin(f.angle) * f.sway + f.speedX) * step;
        if (f.y > h + 10) Object.assign(f, make(true));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
        const kind = under(f.y);
        ctx.globalAlpha = strength(f, kind);
        ctx.drawImage(sprites[kind], f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i], t = Math.max(0, now - b.start) / BURST;
        if (t >= 1) { bursts.splice(i, 1); continue; }
        const out = 1 - (1 - t) ** 3, kind = under(b.y);
        ctx.globalAlpha = strength(b, kind) * (1 - t);
        ctx.strokeStyle = `rgb(${COLORS[kind]})`;
        ctx.lineWidth = 1.5 * (1 - t) + 0.3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * (0.8 + 1.5 * out), 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < DROPS; k++) {
          const angle = b.turn + (k / DROPS) * Math.PI * 2, far = b.radius + (10 + b.radius * 2) * out, size = b.radius * 0.5 * (1 - t * 0.6);
          ctx.drawImage(sprites[kind], b.x + Math.cos(angle) * far - size, b.y + Math.sin(angle) * far + 8 * t * t - size, size * 2, size * 2);
        }
      }
    };
    size();
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', touch, { passive: true });
    window.addEventListener('pointerdown', touch, { passive: true });
    document.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('pointermove', touch); window.removeEventListener('pointerdown', touch); document.removeEventListener('pointerleave', leave); };
  }, []);
  return <canvas className="snow" ref={ref} aria-hidden="true" />;
}
