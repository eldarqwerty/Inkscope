import { useEffect, useRef, useState } from 'react';

// A string of multicoloured lights hanging in shallow swags across its container.
// On load the wire is drawn left to right and the bulbs drop on and swing.
// Bulbs twinkle out of step; the twinkle is off for "reduce motion".
const COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316'];

export default function Garland({ className = '', swag = 150, drop = 16, dark = false }) {
  const ref = useRef(null);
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
  let d = '';
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const x0 = i * sw, x2 = x0 + sw, cx = x0 + sw / 2, cy = top + drop * 2;
    d += `${i ? '' : `M${x0},${top}`} Q${cx},${cy} ${x2},${top}`;
    for (const t of [0.22, 0.5, 0.78]) {
      const u = 1 - t;
      const bx = u * u * x0 + 2 * u * t * cx + t * t * x2;
      const by = u * u * top + 2 * u * t * cy + t * t * top;
      bulbs.push({ x: bx, y: by, k: bulbs.length });
    }
  }

  return (
    <div ref={ref} className={`garland ${dark ? 'is-dark' : ''} ${className}`} aria-hidden="true">
      {w > 0 && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <path d={d} fill="none" pathLength="1" className="garland-wire" />
          {bulbs.map(b => (
            <g key={b.k} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`}>
              {/* each bulb drops onto the wire once it is drawn, then swings to rest */}
              <g className="garland-hang" style={{ animationDelay: `${(0.35 + (b.x / w) * 1.3).toFixed(2)}s` }}>
                <rect x="-2" y="0" width="4" height="4" rx="1" className="garland-cap" />
                <ellipse
                  cx="0" cy="9" rx="3.6" ry="5.4"
                  className="garland-bulb"
                  style={{ '--c': COLORS[b.k % COLORS.length], animationDelay: `${-((b.k * 0.73) % 3.2).toFixed(2)}s`, animationDuration: `${2.4 + (b.k % 5) * 0.35}s` }}
                />
              </g>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
