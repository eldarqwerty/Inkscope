import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/motion.js';

// Seasonal snow over the whole screen: six-armed flakes that drift down, sway and turn.
// A flake bursts when the pointer or a finger touches it, and a new one comes from the top.
// White on the black blocks; on the light page white would not show, so there it is a pale blue.
const COUNT = 75;                     // on a laptop screen, fewer on a phone
const DARK = '.lawbase, .final, .footer';
const COLORS = { dark: '255, 255, 255', light: '124, 160, 212' };

const REACH = { mouse: 12, touch: 24 }; // px around a flake that still count as a hit, a finger is less exact
const BURST = 420;                    // ms

const between = (a, b) => a + Math.random() * (b - a);

// Six arms with side branches: [where on the arm, how long]. Small flakes get the simplest shape,
// because fine branches would melt into a blot.
const SHAPES = [
  [[0.55, 0.36]],
  [[0.42, 0.34], [0.72, 0.24]],
  [[0.36, 0.22], [0.62, 0.4]],
];
const SPRITE = 96;

// Every shape is drawn once. Every flake is a turned and scaled copy of it.
function crystal(color, branches) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = SPRITE;
  const ctx = sprite.getContext('2d');
  const arm = SPRITE / 2 - 6;
  ctx.translate(SPRITE / 2, SPRITE / 2);
  ctx.strokeStyle = `rgb(${color})`;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -arm);
    ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    for (const [at, long] of branches) {
      for (const side of [-1, 1]) {
        ctx.moveTo(0, -arm * at);
        ctx.lineTo(side * arm * long * 0.8, -arm * (at + long * 0.6));
      }
    }
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  return sprite;
}

export default function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    if (reducedMotion()) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const sprites = { dark: SHAPES.map(b => crystal(COLORS.dark, b)), light: SHAPES.map(b => crystal(COLORS.light, b)) };
    const flakes = [], bursts = [];
    let from = null;                  // where the pointer was, so that a quick move misses nothing
    let w = 0, h = 0, raf = 0, last = 0, scrolled = window.scrollY;

    const make = top => {
      const radius = between(3.5, 7);
      return {
        shape: radius < 5 ? 0 : Math.floor(Math.random() * SHAPES.length),
        turn: Math.random() * Math.PI, spin: between(-0.012, 0.012),
        x: Math.random() * w, y: top ? between(-60, -10) : Math.random() * h,
        radius,
        speedY: between(0.4, 1.2), speedX: between(-0.2, 0.2),
        sway: between(0.2, 0.8), swaySpeed: between(0.01, 0.03), angle: Math.random() * Math.PI * 2,
        opacity: between(0.4, 0.9),
      };
    };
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
      const reach = e.pointerType === 'touch' ? REACH.touch : REACH.mouse;
      const dx = x - a.x, dy = y - a.y, long = dx * dx + dy * dy;
      for (const f of flakes) {
        const t = long ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.y - a.y) * dy) / long)) : 0;
        if (Math.hypot(f.x - a.x - t * dx, f.y - a.y - t * dy) > f.radius + reach) continue;
        bursts.push({ x: f.x, y: f.y, radius: f.radius, opacity: f.opacity, turn: f.turn, start: performance.now() });
        Object.assign(f, make(true));
      }
    };
    const leave = () => { from = null; };
    const frame = now => {
      raf = requestAnimationFrame(frame);
      const step = Math.min(3, (now - (last || now)) / 16.7);   // the same speed on a 60 and a 144 Hz screen
      last = now;
      // The flakes hang over the page, not over the screen: scrolling carries them along,
      // and those that leave at one edge come back at the other.
      const moved = window.scrollY - scrolled;
      scrolled += moved;
      if (moved) {
        const span = h + 70;
        for (const f of flakes) {
          const y = f.y - moved + 60;
          if (y < 0 || y > span) f.x = Math.random() * w;
          f.y = ((y % span) + span) % span - 60;
        }
        for (const b of bursts) b.y -= moved;
      }
      const dark = [...document.querySelectorAll(DARK)].map(el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < h);
      const under = y => (dark.some(r => y > r.top && y < r.bottom) ? 'dark' : 'light');
      const strength = (f, kind) => (kind === 'dark' ? f.opacity : Math.min(1, f.opacity * 1.2));
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.angle += f.swaySpeed * step;
        f.y += f.speedY * step;
        f.turn += f.spin * step;
        f.x += (Math.sin(f.angle) * f.sway + f.speedX) * step;
        if (f.y > h + 10) Object.assign(f, make(true));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
        const kind = under(f.y);
        ctx.globalAlpha = strength(f, kind);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.turn);
        ctx.drawImage(sprites[kind][f.shape], -f.radius, -f.radius, f.radius * 2, f.radius * 2);
        ctx.restore();
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i], t = Math.max(0, now - b.start) / BURST;
        if (t >= 1) { bursts.splice(i, 1); continue; }
        const out = 1 - (1 - t) ** 3, kind = under(b.y);
        ctx.globalAlpha = strength(b, kind) * (1 - t);
        ctx.strokeStyle = `rgb(${COLORS[kind]})`;
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.6 * (1 - t) + 0.4;
        ctx.beginPath();
        // The six arms break off and fly apart, a little downwards.
        for (let k = 0; k < 6; k++) {
          const angle = b.turn + (k * Math.PI) / 3, near = b.radius * 0.3 + 20 * out, far = near + b.radius * 0.7 * (1 - t * 0.6);
          ctx.moveTo(b.x + Math.cos(angle) * near, b.y + Math.sin(angle) * near + 8 * t * t);
          ctx.lineTo(b.x + Math.cos(angle) * far, b.y + Math.sin(angle) * far + 8 * t * t);
        }
        ctx.stroke();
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
