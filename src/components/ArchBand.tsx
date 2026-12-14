import { useRef } from 'react';
import { gsap, useGSAP, MOTION_OK } from '../lib/gsap';
import '../styles/trim.css';

/**
 * Doʻppi chetidagi mehrob ravoqlari jiyagi — sahifa scroll qilinganda yonga suriladi.
 * Naqsh Three.js'da kashta sifatida oldindan render qilingan tekstura (src/three/bake/trim.ts):
 * zanjir chok, tilla munchoqlar, eshilgan kordon. Scroll bilan iplar ustidan jilo oʻtadi.
 */
export function ArchBand({ reverse = false, tone = 'ink' }: { reverse?: boolean; tone?: 'ink' | 'paper' }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const scrollTrigger = { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.fromTo('.arch-track', { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, ease: 'none', scrollTrigger });
      // Jilo: chiziq ekranni kesib oʻtguncha yorugʻlik iplar boʻylab bir marta yuguradi
      gsap.fromTo(root.current, { '--sheen': reverse ? '-60%' : '160%' }, { '--sheen': reverse ? '160%' : '-60%', ease: 'none', scrollTrigger });
    });
  }, { scope: root });

  return (
    <div className={`arch-band arch-band-${tone}`} ref={root} aria-hidden="true">
      <div className="arch-track">
        <div className={`trim trim-${tone}`} />
      </div>
    </div>
  );
}
