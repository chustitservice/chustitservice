import { useRef } from 'react';
import { gsap, useGSAP, MOTION_OK } from '../lib/gsap';
import { ArchStrip } from './motifs';

/** Doʻppi chetidagi mehrob ravoqlari — sahifa scroll qilinganda yonga suriladi */
export function ArchBand({ reverse = false, tone = 'ink' }: { reverse?: boolean; tone?: 'ink' | 'paper' }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.fromTo('.arch-track', { xPercent: reverse ? -50 : 0 }, {
        xPercent: reverse ? 0 : -50, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }, { scope: root });

  return (
    <div className={`arch-band arch-band-${tone}`} ref={root} aria-hidden="true">
      <div className="arch-track">
        <ArchStrip className="arch-strip" />
        <ArchStrip className="arch-strip" />
      </div>
    </div>
  );
}
