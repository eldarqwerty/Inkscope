import { useEffect, useRef } from 'react';

// The nib rests at the end of the ink stroke. Draw the line once on entry.
export default function Signature() {
  const art = useRef(null);
  useEffect(() => {
    const el = art.current;
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.classList.add('signed');
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <svg ref={art} className="signature" viewBox="0 0 660 420" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="ink-gold" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#9b5f1e"/><stop offset=".07" stopColor="#ffe7a5"/>
          <stop offset=".2" stopColor="#d59833"/><stop offset=".39" stopColor="#ffda71"/>
          <stop offset=".49" stopColor="#fff3be"/><stop offset=".55" stopColor="#f7bf45"/>
          <stop offset=".8" stopColor="#925316"/><stop offset=".94" stopColor="#ffd879"/>
          <stop offset="1" stopColor="#82511a"/>
        </linearGradient>
        <linearGradient id="ink-lacquer" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#624520"/><stop offset=".055" stopColor="#151414"/>
          <stop offset=".16" stopColor="#292826"/><stop offset=".22" stopColor="#53504a"/>
          <stop offset=".28" stopColor="#292929"/><stop offset=".5" stopColor="#101011"/>
          <stop offset=".85" stopColor="#030305"/><stop offset=".96" stopColor="#392911"/>
          <stop offset="1" stopColor="#100e0c"/>
        </linearGradient>
        <linearGradient id="ink-line">
          <stop stopColor="#b4741d" stopOpacity="0"/><stop offset=".22" stopColor="#ffdc7a"/>
          <stop offset=".58" stopColor="#ffbf37"/><stop offset="1" stopColor="#fff0ac"/>
        </linearGradient>
        <radialGradient id="ink-halo">
          <stop stopColor="#ffa900" stopOpacity=".36"/><stop offset="1" stopColor="#eb8800" stopOpacity="0"/>
        </radialGradient>
        <path id="ink-script" pathLength="1" d="M-60 312 C78 295 230 214 249 124 C265 47 101 204 121 268 C139 326 294 121 249 155 C222 175 144 370 178 350 C202 337 275 134 289 153 C299 166 223 293 256 267 C277 251 316 192 303 221 C277 276 323 216 338 220 S312 260 365 229 C424 195 516 174 506 198 C494 229 159 309 112 339 C89 356 205 302 376 282"/>
      </defs>
      <ellipse cx="400" cy="246" rx="342" ry="218" fill="url(#ink-halo)" opacity=".46"/>
      <g stroke="url(#ink-line)" strokeWidth=".85" opacity=".29">
        {Array.from({length:32}, (_,i) => (
          <path key={i} d={`M-160 ${302+i*4} C 70 ${-50+i*9} 396 ${650-i*8} 565 ${297+i*1.5} S 877 ${116+i*8} 1040 ${102+i*9}`}/>
        ))}
      </g>
      <g className="signature-ink" strokeLinecap="round" strokeLinejoin="round">
        <use href="#ink-script" stroke="#f8ae28" strokeWidth="6" opacity=".38" style={{filter:'blur(5px)'}}/>
        <use href="#ink-script" stroke="url(#ink-line)" strokeWidth="2.7"/>
      </g>
      <g transform="translate(376 282) rotate(-40)">
        <path fill="url(#ink-gold)" stroke="#edb854" strokeWidth=".8" d="M0 0 Q44 -9 103 -51 L161 -38 V38 L103 51 Q44 9 0 0Z"/>
        <path fill="#fff2b8" opacity=".38" d="M0 0 L104 -50 L101 -30Z"/>
        <path d="M29 -6 Q70 -17 104 -44 L145 -35 M29 6 Q70 17 104 44 L145 35" stroke="#794810" strokeWidth="1.2"/>
        <path d="M0 0 H76" stroke="#34230c" strokeWidth="1.8"/>
        <circle cx="76" r="5.5" fill="#171008" stroke="#ffe19c"/>
        <g transform="translate(116) rotate(-90)" stroke="#75420c" strokeWidth="2.3">
          <path d="M0 -20 Q-14 -4 -14 5 A14 14 0 1 0 14 5 Q14 -4 0 -20Z"/>
          <circle cy="5" r="6"/><path d="M0 -6 V-1 M0 11 V16 M-11 5 H-6 M6 5 H11"/>
        </g>
        <rect x="149" y="-46" width="18" height="92" fill="url(#ink-gold)" rx="5"/>
        <path d="M163 -43 Q213 -33 304 -56 V56 Q213 33 163 43Z" fill="url(#ink-lacquer)"/>
        <rect x="299" y="-57" width="23" height="114" rx="4" fill="url(#ink-gold)"/>
        <rect x="304" y="-57" width="3" height="114" fill="#221913"/>
        <rect x="319" y="-58" width="350" height="116" rx="4" fill="url(#ink-lacquer)"/>
        <rect x="330" y="-58" width="4" height="116" fill="url(#ink-gold)"/>
      </g>
      <circle cx="376" cy="282" r="52" fill="url(#ink-halo)"/>
      <path d="M376 261 Q377 281 397 282 Q377 283 376 303 Q375 283 355 282 Q375 281 376 261" fill="#fff4c6"/>
    </svg>
  );
}
