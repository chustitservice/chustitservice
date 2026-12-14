import { useEffect, useRef, useState } from 'react';
import { gsap, SplitText, useGSAP, MOTION_OK } from '../lib/gsap';
import { TLink } from './TLink';
import { DoppiEmblem } from './motifs';
import { useContent } from '../lib/content';
import { TrustBadge } from './Documents';
import { ThreeStage } from '../three/ThreeStage';
import type { StageHandle } from '../three/types';

// Modul darajasida: ThreeStage effekti har renderda qayta ishga tushmasin
const loadDoppi = () => import('../three/scenes/doppi');

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const { hero, directions } = useContent();
  const scene3d = useRef<StageHandle | null>(null);
  // SVG 'tikilish' animatsiyasi tugagach 3D doʻppi uning oʻrnini egallaydi
  const [introDone, setIntroDone] = useState(false);

  // Toʻrt qalampir — toʻrt yoʻnalish (0 — yuqori, soat yoʻnalishida; Directions boʻlimidagi tartib bilan bir xil)
  const lobes = directions.slice(0, 4);
  const [focus, setFocus] = useState<number | null>(null);
  const touched = useRef(false); // foydalanuvchi oʻzi tanlagach avtomatik koʻrsatish toʻxtaydi
  const pick = (i: number | null) => { touched.current = true; setFocus(i); };
  const active = focus !== null ? lobes[focus] : undefined;

  useEffect(() => { scene3d.current?.set('focus', focus ?? -1); }, [focus]);

  // Qalampirlar maʼnosini koʻrsatish: kompyuterda intro'dan keyin bir marta navbatma-navbat yonadi,
  // telefonda (sichqoncha yoʻq) hero koʻrinib turganda sekin aylanib turadi
  useEffect(() => {
    if (!introDone || !lobes.length || !window.matchMedia(MOTION_OK).matches) return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let i = 0, timer = 0;
    const tick = () => {
      if (touched.current) return;
      if (!coarse && i >= lobes.length) { setFocus(null); return; }
      const r = root.current?.getBoundingClientRect();
      if (r && r.bottom > 0) setFocus(i % lobes.length);
      i++;
      timer = window.setTimeout(tick, coarse ? 2600 : 800);
    };
    timer = window.setTimeout(tick, 700);
    return () => clearTimeout(timer);
  }, [introDone, lobes.length]);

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
        .from('.dp-lobe-in', { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: .7, stagger: .1, ease: 'back.out(1.7)' }, 1.15)
        .from('.dp-dot', { scale: 0, transformOrigin: '50% 50%', duration: .35, stagger: .025 }, 1.4)
        .from('.dp-star', { scale: 0, rotation: -90, transformOrigin: '50% 50%', duration: .9, ease: 'back.out(2)' }, 1.45)
        .from(split.lines, { yPercent: 110, duration: 1.05, stagger: .1 }, .1)
        .from('.hero-lead, .hero-actions > *, .trust-badge', { y: 26, opacity: 0, duration: .8, stagger: .08 }, .55)
        .from('.hero-note', { opacity: 0, duration: .8 }, 1.6)
        .from('.nav', { y: -24, opacity: 0, duration: .7 }, .3);

      // Scrollda doʻppi sekin buriladi va kichrayadi
      gsap.to('.hero-emblem', {
        rotation: 18, scale: .9, yPercent: 8, ease: 'none',
        scrollTrigger: {
          trigger: root.current, start: 'top top', end: 'bottom top', scrub: true,
          onUpdate: self => scene3d.current?.set('scroll', self.progress), // 3D ham scroll bilan buriladi
        },
      });

      // Sichqoncha bilan yengil parallaks (faqat koʻrsatkichli qurilmalar)
      if (window.matchMedia('(pointer: fine)').matches) {
        const xTo = gsap.quickTo('.hero-emblem-box', 'x', { duration: .8 });
        const yTo = gsap.quickTo('.hero-emblem-box', 'y', { duration: .8 });
        const onMove = (e: PointerEvent) => {
          xTo((e.clientX / innerWidth - .5) * 24);
          yTo((e.clientY / innerHeight - .5) * 24);
        };
        root.current?.addEventListener('pointermove', onMove);
        return () => { root.current?.removeEventListener('pointermove', onMove); split.revert(); };
      }
      return () => split.revert();
    });
  }, { scope: root });

  return (
    <section className="hero" ref={root}>
      <div className="hero-copy">
        <h1 className="hero-title">{hero.title}</h1>
        <p className="hero-lead">
          {hero.lead}
        </p>
        <div className="hero-actions">
          <TLink to="/aloqa" className="btn btn-saffron">Loyiha haqida gaplashish</TLink>
          <TLink to="/akademiya" className="btn btn-ghost">Akademiya kurslari</TLink>
        </div>
        <TrustBadge />
      </div>

      <figure className="hero-figure">
        <div className="hero-emblem-box" data-active={focus ?? undefined}>
          <ThreeStage className="hero-emblem-wrap" load={loadDoppi} revealed={introDone} handleRef={scene3d}>
            <DoppiEmblem className="hero-emblem" />
          </ThreeStage>
          {/* Har bir qalampir ustida koʻrinmas havola: sichqoncha/fokusda yonadi, bosilganda xizmatga oʻtadi */}
          <nav className="hero-lobes" aria-label="Yoʻnalishlar" onPointerLeave={() => pick(null)}>
            {lobes.map((d, i) => (
              <TLink
                key={d.key}
                to={`/xizmatlar#${d.key}`}
                className="hero-lobe"
                data-i={i}
                aria-label={d.title}
                onPointerEnter={() => pick(i)}
                onFocus={() => pick(i)}
                onBlur={() => pick(null)}
              />
            ))}
          </nav>
        </div>
        <figcaption className="hero-note">
          {active ? (
            <TLink to={`/xizmatlar#${active.key}`} className="hero-note-link" tabIndex={-1}>
              {active.title} <span aria-hidden="true">→</span>
            </TLink>
          ) : (
            'Chust doʻppisining toʻrt qalampiri — kompaniyamizning toʻrt yoʻnalishi'
          )}
        </figcaption>
      </figure>
    </section>
  );
}
