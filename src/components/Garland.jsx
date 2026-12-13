import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../lib/motion.js';

// A string of multicoloured lights hanging in shallow swags across its container.
// On load the wire is drawn left to right and the bulbs drop on and swing.
// Bulbs twinkle out of step; the twinkle is off for "reduce motion".
// With a mouse, the cursor brushes the lights: bulbs it passes swing and the wire dips a little.
// Not on touch screens: there is no cursor, and a finger on the page means scrolling.
const COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316'];
const TS = [0.22, 0.5, 0.78];

export default function Garland({ className = '', swag = 150, drop = 16, dark = false }) {
  const ref = useRef(null);
  const svgRef = useRef(null);
  const wireRef = useRef(null);
  const bulbRefs = useRef([]);
  const swingRefs = useRef([]);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = Math.max(1, Math.round(w / swag));
  const sw = w / n;
  const top = 3;
  const h = top + drop + 16;
  const cy = top + drop * 2;
  const wirePath = dips => {
    let d = `M0,${top}`;
    for (let i = 0; i < n; i++) d += ` Q${i * sw + sw / 2},${cy + (dips ? dips[i] : 0)} ${(i + 1) * sw},${top}`;
    return d;
  };
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const x0 = i * sw, x2 = x0 + sw, cx = x0 + sw / 2;
    for (const t of TS) {
      const u = 1 - t;
      bulbs.push({
        x: u * u * x0 + 2 * u * t * cx + t * t * x2,
        y: u * u * top + 2 * u * t * cy + t * t * top,
        dipShare: 2 * u * t,      // how much of the swag's dip reaches this bulb
        swag: i, k: bulbs.length,
      });
    }
  }

  // Cursor physics: a damped spring per bulb (swing angle) and per swag (dip of the wire).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !w || reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const angle = bulbs.map(() => 0), spin = bulbs.map(() => 0);
    const dip = Array(n).fill(0), dipV = Array(n).fill(0);
    let raf = 0, last = 0, px = null, py = null;

    const step = t => {
      const dt = Math.min(0.033, (t - (last || t)) / 1000); last = t;
      let moving = false;
      for (let i = 0; i < bulbs.length; i++) {
        spin[i] += (-70 * angle[i] - 3.2 * spin[i]) * dt;
        angle[i] += spin[i] * dt;
        if (Math.abs(angle[i]) > 0.05 || Math.abs(spin[i]) > 0.05) moving = true;
      }
      for (let s = 0; s < n; s++) {
        dipV[s] += (-110 * dip[s] - 7 * dipV[s]) * dt;
        dip[s] += dipV[s] * dt;
        if (Math.abs(dip[s]) > 0.03 || Math.abs(dipV[s]) > 0.03) moving = true;
      }
      wireRef.current?.setAttribute('d', wirePath(dip));
      for (const b of bulbs) {
        bulbRefs.current[b.k]?.setAttribute('transform', `translate(${b.x.toFixed(1)} ${(b.y + b.dipShare * dip[b.swag]).toFixed(1)})`);
        swingRefs.current[b.k]?.setAttribute('transform', `rotate(${angle[b.k].toFixed(2)})`);
      }
      raf = moving ? requestAnimationFrame(step) : 0;
      if (!moving) last = 0;
    };

    const onMove = e => {
      const r = svg.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const vx = px === null ? 0 : x - px, vy = py === null ? 0 : y - py;
      px = x; py = y;
      if (y < -24 || y > h + 36 || (!vx && !vy)) return;
      let hit = false;
      for (const b of bulbs) {
        const dx = x - b.x, dy = y - (b.y + 9);
        const dist = Math.hypot(dx, dy);
        if (dist > 46) continue;
        const f = 1 - dist / 46;
        // push the bulb the way the cursor moves; a stronger flick swings it further
        spin[b.k] = Math.max(-260, Math.min(260, spin[b.k] - vx * 9 * f));
        hit = true;
      }
      const s = Math.floor(x / sw);
      if (s >= 0 && s < n && y > -10 && y < cy + 14) {
        dipV[s] += Math.min(40, Math.hypot(vx, vy) * 2.2);
        hit = true;
      }
      if (hit && !raf) raf = requestAnimationFrame(step);
    };
    const onLeave = () => { px = null; py = null; };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [w, n, sw]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={ref} className={`garland ${dark ? 'is-dark' : ''} ${className}`} aria-hidden="true">
      {w > 0 && (
        <svg ref={svgRef} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <path ref={wireRef} d={wirePath(null)} fill="none" pathLength="1" className="garland-wire" />
          {bulbs.map(b => (
            <g key={b.k} ref={el => { bulbRefs.current[b.k] = el; }} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`}>
              {/* each bulb drops onto the wire once it is drawn, then swings to rest */}
              <g className="garland-hang" style={{ animationDelay: `${(0.35 + (b.x / w) * 1.3).toFixed(2)}s` }}>
                <g ref={el => { swingRefs.current[b.k] = el; }}>
                  <rect x="-2" y="0" width="4" height="4" rx="1" className="garland-cap" />
                  <ellipse
                    cx="0" cy="9" rx="3.6" ry="5.4"
                    className="garland-bulb"
                    style={{ '--c': COLORS[b.k % COLORS.length], animationDelay: `${-((b.k * 0.73) % 3.2).toFixed(2)}s`, animationDuration: `${2.4 + (b.k % 5) * 0.35}s` }}
                  />
                </g>
              </g>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
