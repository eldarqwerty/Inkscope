import { useEffect } from 'react';
import { reducedMotion } from '../lib/motion.js';

// Seasonal snow. Every block of the page (each landing section, an inner page,
// the footer) gets its own canvas: small white "*" flakes fall from the top of
// that block to its bottom and scroll with the page. A block's canvas runs
// only while the block is on screen.

const TARGETS = 'main:not(.page) > section, main.page, footer.footer';
const AREA_PER_FLAKE = 44000;   // px² of block per flake
const MAX_FLAKES = 42;
// blue-white: from pure white to a pale ice blue
const TINTS = ['255, 255, 255', '228, 240, 255', '206, 228, 255', '186, 216, 252'];
const DARK = '.final, .lawbase, footer.footer';

function attach(host, color) {
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const canvas = document.createElement('canvas');
  canvas.className = 'snow snow-block';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const mobile = window.innerWidth < 640;
  const dark = host.matches(DARK);
  let w = 0, h = 0, raf = 0, visible = false, last = 0, flakes = [];

  const make = top => ({
    x: Math.random() * w, y: top ? -10 - Math.random() * 40 : Math.random() * h,
    r: 0.8 + Math.random() * 1.6,
    vy: 18 + Math.random() * 30,                 // px per second
    sway: 3 + Math.random() * 7, phase: Math.random() * Math.PI * 2,
    a: 0.55 + Math.random() * 0.4, tint: TINTS[Math.floor(Math.random() * TINTS.length)], rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.8,
  });
  const size = () => {
    w = host.clientWidth; h = host.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(MAX_FLAKES, Math.round((w * h) / AREA_PER_FLAKE * (mobile ? 0.6 : 1)));
    while (flakes.length < n) flakes.push(make(false));
    flakes.length = n;
  };
  const frame = t => {
    raf = 0;
    if (!visible || !host.isConnected) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (const f of flakes) {
      f.y += f.vy * dt; f.phase += dt * 0.9; f.rot += f.spin * dt;
      if (f.y > h + 10) Object.assign(f, make(true));
      const x = f.x + Math.sin(f.phase) * f.sway, y = f.y, arm = 2.2 + f.r * 1.1;
      const lw = f.r > 1.8 ? 1.15 : 0.95;
      ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3, cx = Math.cos(a) * arm, sy = Math.sin(a) * arm;
        ctx.moveTo(-cx, -sy); ctx.lineTo(cx, sy);
      }
      if (!dark) {  // soft blue-grey outline so a white star shows on the light page
        ctx.strokeStyle = `rgba(${color}, ${f.a * 0.6})`; ctx.lineWidth = lw + 1.6; ctx.stroke();
      }
      ctx.strokeStyle = `rgba(${f.tint}, ${dark ? f.a : 1})`; ctx.lineWidth = lw; ctx.stroke();
      ctx.restore();
    }
  };
  const start = () => { if (visible && !raf) raf = requestAnimationFrame(frame); };

  size();
  const ro = new ResizeObserver(size); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); });
  io.observe(host);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); canvas.remove(); };
}

export default function Snow({ color = '96, 112, 140' }) {
  useEffect(() => {
    if (reducedMotion()) return;
    const live = new Map();   // host element -> cleanup
    const scan = () => {
      for (const [host, stop] of live) if (!host.isConnected) { stop(); live.delete(host); }
      document.querySelectorAll(TARGETS).forEach(host => { if (!live.has(host)) live.set(host, attach(host, color)); });
    };
    let pending = 0;
    const mo = new MutationObserver(() => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; scan(); }); });
    mo.observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
    scan();
    return () => { mo.disconnect(); cancelAnimationFrame(pending); for (const stop of live.values()) stop(); };
  }, [color]);
  return null;
}
