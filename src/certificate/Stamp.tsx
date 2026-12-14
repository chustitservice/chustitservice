/**
 * "CHUST IT SERVIS" MCHJ muhri — kompaniyaning haqiqiy muhridan vektor nusxa:
 * ikki tashqi halqa, aylana boʻylab rasmiy nom, ichki halqa, markazda «CHUST IT SERVIS».
 * Koʻk siyoh, biroz notekis iz (qogʻozga bosilgandek) va yengil qiyshiqlik.
 * Oʻlchamlar 100 birlikli radius uchun; joylashuv transform orqali.
 */

const RING_TEXT = 'O\'ZBEKISTON RESPUBLIKASI NAMANGAN VILOYATI CHUST TUMANI MAS\'ULYATI CHEKLANGAN JAMIYATI';
const INK = '#2a39cf';

/** Markazi (0,0) boʻlgan, θ burchakdan soat yoʻnalishida toʻliq aylana (matn yoʻli) */
function circlePath(r: number, startDeg: number) {
  const a = (startDeg * Math.PI) / 180;
  const x = r * Math.cos(a), y = r * Math.sin(a);
  return `M ${x.toFixed(2)} ${y.toFixed(2)} A ${r} ${r} 0 1 1 ${(-x).toFixed(2)} ${(-y).toFixed(2)} A ${r} ${r} 0 1 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}

export function CompanyStamp({ uid, cx, cy, r, rotate = -12 }: { uid: string; cx: number; cy: number; r: number; rotate?: number }) {
  const textR = 82;
  // Matn ★ belgisidan keyin (soat 8 atrofida) boshlanadi va aylanani deyarli toʻliq egallaydi
  const start = 160;
  const circumference = 2 * Math.PI * textR;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate}) scale(${r / 100})`} aria-label="Chust IT Servis muhri">
      <defs>
        <path id={`stampRing${uid}`} d={circlePath(textR, start)} />
        {/* Siyoh izi: chetlari biroz titroq, ichida mayda boʻshliqlar */}
        <filter id={`ink${uid}`} x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.42" result="speck" />
          <feComposite in="rough" in2="speck" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#ink${uid})`} fill={INK} stroke={INK} opacity="0.95" style={{ mixBlendMode: 'multiply' }}>
        <circle r="99" fill="none" strokeWidth="3.6" />
        <circle r="93.5" fill="none" strokeWidth="1.5" />
        <circle r="70" fill="none" strokeWidth="2.6" />
        <text strokeWidth=".35" fontFamily="Onest, Arial, sans-serif" fontWeight="700" fontSize="11.2" letterSpacing=".2">
          <textPath href={`#stampRing${uid}`} textLength={(circumference * 0.93).toFixed(1)} lengthAdjust="spacingAndGlyphs">{RING_TEXT}</textPath>
        </text>
        {/* ★ — matn boshi va oxiri orasida */}
        <polygon
          stroke="none"
          transform={`rotate(${start - 12.5}) translate(${textR + 4} 0) rotate(90)`}
          points="0,-5.2 1.3,-1.6 5,-1.6 2,0.6 3.1,4.2 0,2.1 -3.1,4.2 -2,0.6 -5,-1.6 -1.3,-1.6"
        />
        <g strokeWidth=".5" fontFamily="Onest, Arial, sans-serif" fontWeight="700" fontSize="27" textAnchor="middle" transform="scale(.74 1.08)">
          <text x="0" y="-4">«CHUST IT</text>
          <text x="0" y="24">SERVIS»</text>
        </g>
      </g>
    </g>
  );
}
