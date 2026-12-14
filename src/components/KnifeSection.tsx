import { useRef } from 'react';
import { useContent } from '../lib/content';
import { gsap, useGSAP, MOTION_OK, DESKTOP } from '../lib/gsap';
import { ChustKnife } from './motifs';
import { ThreeStage } from '../three/ThreeStage';
import type { StageHandle } from '../three/types';
import '../three/knife.css';

// Modul darajasida — ThreeStage effekti har renderda qayta ishga tushmasin
const loadKnife = () => import('../three/scenes/knife');

/** Chust pichogʻi qinidan sugʻuriladi — kiberxavfsizlikka yondashuvimiz metaforasi */
export function KnifeSection() {
  const root = useRef<HTMLElement>(null);
  const { principles: knifePrinciples } = useContent();
  const knife3d = useRef<StageHandle | null>(null);
  // 3D sahna uchun jarayon (0…1): 3D hali yuklanmagan boʻlsa ham shu yerda saqlanadi
  const progress = useRef({ p: 0 });

  useGSAP(() => {
    const mm = gsap.matchMedia();

    const build = (tl: gsap.core.Timeline) => {
      tl.from('.knife-title .kt-line', { yPercent: 105, duration: .8, stagger: .1 }, 0)
        .to('.kn-sheath', { x: 760, duration: 1.6, ease: 'power2.inOut' }, .3)
        .to('.kn-sheath', { opacity: 0, duration: .5 }, 1.4)
        .from('.kn-edge', { drawSVG: '0%', duration: 1, ease: 'power2.inOut' }, 1.1)
        .fromTo('.kn-gleam', { x: 0 }, { x: 820, duration: 1.1, ease: 'power1.inOut' }, 1.3)
        .from('.knife-lead', { y: 20, opacity: 0, duration: .6 }, 1.2)
        .from('.principle', { y: 40, opacity: 0, duration: .7, stagger: .15 }, 1.6)
        .from('.principle-line', { scaleX: 0, transformOrigin: 'left', duration: .7, stagger: .15 }, 1.6)
        // 3D: qindan sugʻurish → aks tigʻ boʻylab → uchida yaltirash (SVG bilan bir xil vaqt shkalasida)
        .to(progress.current, {
          p: 1, duration: 2.3, ease: 'none',
          onUpdate: () => knife3d.current?.set('progress', progress.current.p),
        }, .2);
    };

    // Desktop: mahkamlangan, scroll bilan boshqariladi
    mm.add(`${DESKTOP} and ${MOTION_OK}`, () => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=140%', pin: true, scrub: .8, anticipatePin: 1 },
      });
      build(tl);
    });

    // Mobil: koʻringanda bir marta oʻynaydi
    mm.add(`(max-width: 960px) and ${MOTION_OK}`, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.knife-stage', start: 'top 75%' } });
      build(tl);
    });

    // Harakatsiz rejim: pichoq qinsiz koʻrinadi
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set('.kn-sheath', { opacity: 0 });
      progress.current.p = 1;
    });
  }, { scope: root });

  return (
    <section className="knife" ref={root} aria-labelledby="knife-title">
      <div className="knife-head">
        <h2 className="knife-title section-title" id="knife-title">
          <span className="kt-mask"><span className="kt-line">Chust pichogʻidek</span></span>
          <span className="kt-mask"><span className="kt-line">oʻtkir himoya</span></span>
        </h2>
        <p className="knife-lead">
          Chust pichogʻi asrlar davomida aniqligi va mustahkamligi bilan tanilgan. Axborot tizimlaringiz xavfsizligiga biz ham shunday yondashamiz.
        </p>
      </div>

      <ThreeStage
        className="knife-stage" load={loadKnife} handleRef={knife3d}
        onReady={h => h.set('progress', progress.current.p)}
      >
        <ChustKnife className="knife-svg" />
      </ThreeStage>

      <ul className="principles">
        {knifePrinciples.map(p => (
          <li key={p.title} className="principle">
            <span className="principle-line" aria-hidden="true" />
            <h3>{p.title}</h3>
            <p>{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
