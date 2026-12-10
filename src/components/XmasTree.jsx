// A small decorative Christmas tree: three faceted tiers, a gold star,
// a bead garland, twinkling lights, two gifts and a snow drift. Purely visual.
const LIGHTS = [
  [100, 54, '#ffd24a'], [89, 72, '#ef4444'], [112, 68, '#3b82f6'],
  [90, 96, '#22d3ee'], [80, 114, '#facc15'], [106, 120, '#ec4899'], [124, 106, '#22c55e'],
  [78, 144, '#3b82f6'], [122, 142, '#ef4444'], [100, 152, '#facc15'],
  [64, 172, '#ec4899'], [88, 178, '#22c55e'], [114, 176, '#f97316'], [138, 166, '#22d3ee'],
];

export default function XmasTree({ className = '' }) {
  return (
    <svg className={`xmas-tree ${className}`} viewBox="0 0 200 240" aria-hidden="true">
      <defs>
        <radialGradient id="xt-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe08a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffc83d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="xt-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef4ff" />
          <stop offset="0.55" stopColor="#d6e3f5" />
          <stop offset="1" stopColor="#c9d8ee" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="91" y="192" width="18" height="26" rx="2" fill="#6b4423" />
      <rect x="91" y="192" width="8" height="26" rx="2" fill="#7d5130" />

      {/* tiers: light left half, dark right half */}
      <path d="M100 100 L28 190 Q64 202 100 203 Z" fill="#23824f" />
      <path d="M100 100 L172 190 Q136 202 100 203 Z" fill="#165c37" />
      <path d="M100 58 L50 130 Q75 140 100 141 Z" fill="#2a9158" />
      <path d="M100 58 L150 130 Q125 140 100 141 Z" fill="#1a6a40" />
      <path d="M100 28 L68 82 Q84 89 100 90 Z" fill="#32a064" />
      <path d="M100 28 L132 82 Q116 89 100 90 Z" fill="#1f7646" />

      {/* bead garland */}
      <g className="xt-beads">
        <path d="M76 80 Q102 92 128 76" />
        <path d="M60 126 Q102 142 142 120" />
        <path d="M42 184 Q100 204 162 176" />
      </g>

      {LIGHTS.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="4.2" className="xt-light"
          style={{ '--c': c, animationDelay: `${-((i * 0.61) % 2.6).toFixed(2)}s` }} />
      ))}

      {/* snow drift the tree stands in */}
      <path d="M0 240 C24 208 70 210 100 212 C132 208 176 206 200 240 Z" fill="url(#xt-snow)" />
      <path d="M40 212 C60 206 80 208 96 211" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.9" />

      {/* gifts */}
      <rect x="40" y="196" width="32" height="22" rx="2" fill="#d7263d" />
      <rect x="53" y="196" width="6" height="22" fill="#ffc83d" />
      <path d="M56 196 q-9 -9 -12 -2 q4 4 12 2 q9 -9 12 -2 q-4 4 -12 2" fill="none" stroke="#ffc83d" strokeWidth="2" />
      <rect x="128" y="198" width="28" height="18" rx="2" fill="#2563eb" />
      <rect x="139" y="198" width="6" height="18" fill="#f8fafc" />
      <rect x="128" y="204" width="28" height="5" fill="#f8fafc" />

      {/* star */}
      <circle cx="100" cy="24" r="20" fill="url(#xt-glow)" className="xt-halo" />
      <path className="xt-star" fill="#ffc83d"
        d="M100 10 L104.1 19.4 L114.3 20.4 L106.6 27.2 L108.8 37.2 L100 32 L91.2 37.2 L93.4 27.2 L85.7 20.4 L95.9 19.4 Z" />
    </svg>
  );
}

// Soft out-of-focus lights drifting up behind the tree, like a photo of a lit tree at night.
const BOKEH = [
  [8, 70, 34, '#ffc83d', 0], [22, 38, 18, '#ef4444', 1.6], [30, 82, 24, '#22d3ee', 3.1],
  [70, 30, 26, '#ec4899', 0.8], [84, 64, 36, '#ffc83d', 2.4], [92, 22, 16, '#22c55e', 4.2],
  [14, 18, 14, '#3b82f6', 5.1], [78, 86, 20, '#f97316', 3.7], [50, 14, 12, '#ffe08a', 1.1],
  [62, 52, 14, '#3b82f6', 4.8], [40, 60, 12, '#ffe08a', 2.9],
];
// Four-point glints around the star.
const GLINTS = [[-58, -20, 12, 0], [52, -36, 9, 0.9], [66, 18, 7, 1.7], [-44, 30, 8, 2.4], [8, -64, 10, 1.3]];

export function TreeScene({ className = '' }) {
  return (
    <div className={`tree-scene ${className}`} aria-hidden="true">
      {BOKEH.map(([x, y, d, c, delay], i) => (
        <span key={i} className="ts-bokeh" style={{ left: `${x}%`, top: `${y}%`, width: d, height: d, '--c': c, animationDelay: `${delay}s`, animationDuration: `${7 + (i % 4)}s` }} />
      ))}
      <div className="ts-tree">
        <div className="ts-rays" />
        <div className="ts-halo" />
        {GLINTS.map(([x, y, sz, delay], i) => (
          <svg key={i} className="ts-glint" viewBox="0 0 20 20" style={{ '--x': `${x}px`, '--y': `${y}px`, width: sz * 2, height: sz * 2, animationDelay: `${delay}s` }}>
            <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0 Z" fill="#fff4c7" />
          </svg>
        ))}
        <XmasTree />
      </div>
    </div>
  );
}
