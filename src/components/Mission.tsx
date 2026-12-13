import { useRef } from 'react';
import { gsap, SplitText, useGSAP, MOTION_OK } from '../lib/gsap';
import { useContent } from '../lib/content';

export function Mission() {
  const root = useRef<HTMLElement>(null);
  const { mission } = useContent();

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const split = SplitText.create('.mission-text', { type: 'words', wordsClass: 'word' });
      gsap.fromTo(split.words, { opacity: .14 }, {
        opacity: 1, stagger: .05, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top 72%', end: 'bottom 62%', scrub: true },
      });
      return () => split.revert();
    });
  }, { scope: root });

  return (
    <section className="mission" ref={root} aria-label="Strategik maqsad">
      <p className="mission-text">
        {mission}
      </p>
    </section>
  );
}
