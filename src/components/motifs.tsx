/**
 * Chust motiflari:
 *  - qalampir: Chust doʻppisining toʻrt tomonidagi qalampir (bodom) naqshi
 *  - mehrob ravoqlari: doʻppi chetidagi ravoqsimon bezak
 *  - pichoq: Chust pichogʻi — tigʻ, guldasta (gulband) va naqshli dasta
 */

export const QALAMPIR =
  'M300 250C240 230 215 170 235 120C252 78 300 55 330 40C318 70 330 90 350 110C380 140 378 200 345 232C332 245 316 251 300 250Z';
export const QALAMPIR_IN =
  'M300 222C262 208 250 168 262 135C272 110 298 95 315 88C310 108 318 122 332 138C350 160 348 196 328 212C320 219 310 223 300 222Z';

/** Mehrob (uchli ravoq) qatori: x0..x1 oraligʻida, asos chizigʻi y, choʻqqisi yuqoriga */
export function archRow(x0: number, x1: number, y: number, count: number, h: number) {
  const w = (x1 - x0) / count;
  let d = `M${x0} ${y}`;
  for (let i = 0; i < count; i++) {
    const x = x0 + i * w;
    d += ` Q${x} ${y - h * 0.95} ${x + w / 2} ${y - h} Q${x + w} ${y - h * 0.95} ${x + w} ${y}`;
  }
  return d;
}

/** 8 qirrali yulduz (ikki kvadrat) */
export function star(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.62;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const SIDES = [0, 90, 180, 270];

type EmblemProps = { className?: string; id?: string; title?: string };

/** Chust doʻppisi — yuqoridan koʻrinish: toʻrt burchakli qora doʻppi, toʻrt qalampir, chetida mehrob ravoqlari */
export function DoppiEmblem({ className, id, title }: EmblemProps) {
  const arch = archRow(92, 508, 100, 9, 30);
  return (
    <svg className={className} id={id} viewBox="0 0 600 600" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <rect className="dp-base" x="24" y="24" width="552" height="552" rx="72" />
      <rect className="dp-frame" x="52" y="52" width="496" height="496" rx="50" />
      <rect className="dp-frame dp-frame-in" x="96" y="96" width="408" height="408" rx="26" />
      <g className="dp-arches">
        {SIDES.map(r => (
          <path key={r} className="dp-arch" d={arch} transform={`rotate(${r} 300 300)`} />
        ))}
      </g>
      <g className="dp-lobes">
        {SIDES.map((r, i) => (
          <g key={r} className="dp-lobe" data-i={i} transform={`rotate(${r} 300 300) translate(300 300) scale(.74) translate(-300 -300)`}>
            <path className="dp-lobe-out" d={QALAMPIR} />
            <path className="dp-lobe-in" d={QALAMPIR_IN} />
            <circle className="dp-dot" cx="300" cy="186" r="10" />
            <circle className="dp-dot" cx="318" cy="150" r="7" />
            <circle className="dp-dot" cx="287" cy="148" r="6" />
          </g>
        ))}
      </g>
      <polygon className="dp-star" points={star(300, 300, 34)} />
      <circle className="dp-core" cx="300" cy="300" r="9" />
    </svg>
  );
}

/** Kichik belgi — logotip va favicon uchun */
export function DoppiMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 600 600" aria-hidden="true">
      <rect x="24" y="24" width="552" height="552" rx="120" fill="currentColor" />
      <g fill="none" stroke="#fff" strokeWidth="30" strokeLinejoin="round">
        {SIDES.map(r => (
          <path key={r} d={QALAMPIR} transform={`rotate(${r} 300 300) translate(300 300) scale(.78) translate(-300 -300)`} />
        ))}
      </g>
      <circle cx="300" cy="300" r="26" fill="#ffb22e" />
    </svg>
  );
}

/** Chust pichogʻi: qin (gʻilof), tigʻ, gulband va naqshli dasta */
export function ChustKnife({ className }: { className?: string }) {
  const sheathStamps = archRow(560, 960, 128, 8, 26);
  return (
    <svg className={className} viewBox="0 0 1220 220" aria-hidden="true">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f6fd" />
          <stop offset=".45" stopColor="#c7cee3" />
          <stop offset=".55" stopColor="#a8b2cf" />
          <stop offset="1" stopColor="#e9edf8" />
        </linearGradient>
        <linearGradient id="gleam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="blade-clip">
          <path d="M470 78L990 78C1070 78 1135 92 1172 112C1128 128 1060 140 985 142L470 142Z" />
        </clipPath>
        <clipPath id="handle-clip">
          <path d="M420 76C330 74 220 72 130 76C80 78 46 92 36 110C46 128 80 142 130 144C220 148 330 146 420 144Z" />
        </clipPath>
        <symbol id="q-mini" viewBox="0 0 600 600">
          <g fill="none" stroke="currentColor" strokeWidth="26" strokeLinejoin="round">
            {SIDES.map(r => (
              <path key={r} d={QALAMPIR} transform={`rotate(${r} 300 300)`} />
            ))}
          </g>
        </symbol>
      </defs>

      {/* Tigʻ */}
      <g className="kn-blade">
        <path d="M470 78L990 78C1070 78 1135 92 1172 112C1128 128 1060 140 985 142L470 142Z" fill="url(#steel)" />
        <path className="kn-spine" d="M470 85L990 85C1062 85 1122 97 1160 112" />
        <path className="kn-fuller" d="M500 101L930 101" />
        <use href="#q-mini" className="kn-engrave" x="520" y="89" width="34" height="34" />
        <text className="kn-stamp" x="572" y="112">CHUST</text>
        <g clipPath="url(#blade-clip)">
          <rect className="kn-gleam" x="400" y="60" width="90" height="110" fill="url(#gleam)" />
        </g>
        <path className="kn-edge" d="M470 140L985 140C1060 138 1128 126 1170 113" />
      </g>

      {/* Gulband */}
      <g className="kn-bolster">
        <path d="M418 68L472 73L472 147L418 152Z" />
        <path className="kn-ring" d="M430 70L430 150M444 71L444 149M458 72L458 148" />
      </g>

      {/* Dasta */}
      <g className="kn-handle">
        <g clipPath="url(#handle-clip)">
          <rect x="30" y="60" width="400" height="100" className="kn-h-base" />
          <rect x="380" y="60" width="14" height="100" className="kn-h-brass" />
          <rect x="356" y="60" width="18" height="100" className="kn-h-cobalt" />
          <rect x="340" y="60" width="8" height="100" className="kn-h-brass" />
          <rect x="130" y="60" width="10" height="100" className="kn-h-brass" />
          <rect x="30" y="60" width="96" height="100" className="kn-h-cobalt" />
          <path className="kn-h-pattern" d={archRow(160, 330, 112, 6, 18)} />
          <path className="kn-h-pattern" d={archRow(160, 330, 112, 6, -18)} />
        </g>
        <circle className="kn-rivet" cx="250" cy="110" r="4.5" />
        <circle className="kn-rivet" cx="190" cy="110" r="3.5" />
        <circle className="kn-rivet" cx="310" cy="110" r="3.5" />
      </g>

      {/* Qin */}
      <g className="kn-sheath">
        <path className="kn-sheath-body" d="M462 68L995 68C1082 68 1152 87 1194 112C1148 133 1072 152 990 152L462 152Z" />
        <path className="kn-stitch" d="M478 80L992 80C1068 80 1128 95 1166 112C1126 128 1062 140 990 140L478 140" />
        <path className="kn-sheath-stamp" d={sheathStamps} />
        <rect className="kn-sheath-mouth" x="458" y="62" width="22" height="96" rx="4" />
      </g>
    </svg>
  );
}

/** Doʻppi chetidagi ravoqlar tasmasi */
export function ArchStrip({ className }: { className?: string }) {
  const W = 2400;
  const count = 60;
  return (
    <svg className={className} viewBox={`0 0 ${W} 80`} preserveAspectRatio="none" aria-hidden="true">
      <path className="as-line" d={`M0 14H${W}M0 66H${W}`} />
      <path className="as-arch" d={archRow(0, W, 58, count, 34)} />
      <path className="as-arch as-arch-in" d={archRow(0, W, 58, count, 20)} />
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} className="as-dot" cx={(i + 0.5) * (W / count)} cy="50" r="2.6" />
      ))}
    </svg>
  );
}
