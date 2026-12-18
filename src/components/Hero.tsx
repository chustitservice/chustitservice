import { useRef, useState } from 'react';
import { gsap, SplitText, useGSAP, MOTION_OK } from '../lib/gsap';
import { TLink } from './TLink';
import { DoppiEmblem, QALAMPIR } from './motifs';
import { useContent } from '../lib/content';
import { TrustBadge } from './Documents';
import { ThreeStage } from '../three/ThreeStage';
import type { StageHandle } from '../three/types';

// Modul darajasida: ThreeStage effekti har renderda qayta ishga tushmasin
const loadDoppi = () => import('../three/scenes/doppi');

/**
 * Bosh sahifa kirish qismi — "Qora baxmal, oq ipak":
 * tun koʻki fon, oq ipak kashtali doʻppi, sokin sarlavha va pastda toʻrt yoʻnalish tasmasi.
 * Harakat — faqat sahifa ochilgandagi bitta ketma-ketlik (doʻppi tikiladi → sarlavha → ip).
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const { hero, directions } = useContent();
  const scene3d = useRef<StageHandle | null>(null);
  // SVG 'tikilish' animatsiyasi tugagach 3D doʻppi uning oʻrnini egallaydi
  const [introDone, setIntroDone] = useState(false);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const split = SplitText.create('.hero-title', { type: 'lines', mask: 'lines', linesClass: 'line' });
      const tl = gsap.timeline({ delay: .15, onComplete: () => setIntroDone(true) });

      // Doʻppi "tikiladi": avval asos, keyin ramka, ravoqlar, qalampirlar
      tl.from('.dp-base', { scale: .6, opacity: 0, rotation: -12, transformOrigin: '50% 50%', duration: 1.1, ease: 'expo.out' }, 0)
        .from('.dp-frame', { drawSVG: '0%', duration: 1.2, stagger: .12, ease: 'power2.inOut' }, .25)
        .from('.dp-arch', { drawSVG: '0%', duration: 1.1, stagger: .1, ease: 'power1.inOut' }, .45)
        .from('.dp-lobe-out', { drawSVG: '0%', duration: 1.1, stagger: .14, ease: 'power2.inOut' }, .6)
        .from('.dp-lobe-in', { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: .7, stagger: .1, ease: 'back.out(1.4)' }, 1.15)
        .from('.dp-dot', { scale: 0, transformOrigin: '50% 50%', duration: .35, stagger: .025 }, 1.4)
        .from('.dp-star', { scale: 0, rotation: -90, transformOrigin: '50% 50%', duration: .9, ease: 'back.out(1.6)' }, 1.45)
        .from(split.lines, { yPercent: 110, duration: 1.05, stagger: .1 }, .1)
        // "Chust" ostidagi zaʼfaron ip bir marta tikiladi
        .fromTo('.hero-stitch', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut' }, .9)
        .from('.hero-lead, .hero-actions > *, .hero-trust', { y: 16, opacity: 0, duration: .8, stagger: .08 }, .55)
        .from('.hero-dirs > *', { opacity: 0, duration: .9, stagger: .06, ease: 'power1.out' }, 1.1)
        .from('.nav', { y: -24, opacity: 0, duration: .7 }, .3);

      // Scrollda doʻppi sekin buriladi va kichrayadi
      gsap.to('.hero-emblem', {
        rotation: 18, scale: .9, yPercent: 8, ease: 'none',
        scrollTrigger: {
          trigger: root.current, start: 'top top', end: 'bottom top', scrub: true,
          onUpdate: self => scene3d.current?.set('scroll', self.progress), // 3D ham scroll bilan buriladi
        },
      });

      return () => split.revert();
    });
  }, { scope: root });

  return (
    <section className="hero" ref={root} aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 className="hero-title" id="hero-title">
          {hero.title.split(' ').map((w, i, all) => {
            const sep = i < all.length - 1 ? ' ' : '';
            if (!/^chust/i.test(w)) return w + sep;
            return (
              <span key={i}>
                <span className="hero-chust">
                  {w}
                  <svg className="hero-stitch" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M2 6 H 198" />
                  </svg>
                </span>
                {sep}
              </span>
            );
          })}
        </h1>
        <p className="hero-lead">{hero.lead}</p>
        <div className="hero-actions">
          <TLink to="/aloqa" className="hero-cta">Loyiha haqida gaplashish</TLink>
          <TLink to="/akademiya" className="hero-link">Akademiya kurslari</TLink>
        </div>
        <div className="hero-trust"><TrustBadge /></div>
      </div>

      <figure className="hero-figure" aria-label="Chust doʻppisi — toʻrt qalampir, toʻrt yoʻnalish">
        <ThreeStage className="hero-emblem-wrap" load={loadDoppi} revealed={introDone} handleRef={scene3d}>
          <DoppiEmblem className="hero-emblem" />
        </ThreeStage>
      </figure>

      {/* Toʻrt yoʻnalish — doʻppining toʻrt qalampiri; belgi qaysi qalampir ekanini koʻrsatadi */}
      <nav className="hero-dirs" aria-label="Yoʻnalishlar">
        {directions.map((d, i) => (
          <TLink key={d.key} to={`/xizmatlar#${d.key}`} className="hero-dir">
            <span className="hero-dir-head">
              <svg viewBox="180 25 240 240" aria-hidden="true"><path d={QALAMPIR} transform={`rotate(${i * 90} 300 145)`} /></svg>
              {d.short}
            </span>
            <span className="hero-dir-text">{d.lead}</span>
          </TLink>
        ))}
      </nav>
    </section>
  );
}
