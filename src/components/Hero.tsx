import { useRef, useState } from 'react';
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
  const { hero } = useContent();
  const scene3d = useRef<StageHandle | null>(null);
  // SVG 'tikilish' animatsiyasi tugagach 3D doʻppi uning oʻrnini egallaydi
  const [introDone, setIntroDone] = useState(false);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const split = SplitText.create('.hero-title', { type: 'lines,words,chars', mask: 'lines', linesClass: 'line', wordsClass: 'word', charsClass: 'char' });
      const lead = SplitText.create('.hero-lead', { type: 'words' });
      const chust = gsap.utils.toArray<HTMLElement>('.hero-chust .char');
      const tl = gsap.timeline({
        delay: .15,
        onComplete: () => {
          setIntroDone(true);
          // Kirish tugagach maska kerak emas: hover toʻlqinida harflar kesilmasin
          gsap.set(split.masks, { overflow: 'visible' });
        },
      });

      // Doʻppi "tikiladi": avval asos, keyin ramka, ravoqlar, qalampirlar
      tl.from('.dp-base', { scale: .6, opacity: 0, rotation: -12, transformOrigin: '50% 50%', duration: 1.1, ease: 'expo.out' }, 0)
        .from('.dp-frame', { drawSVG: '0%', duration: 1.2, stagger: .12, ease: 'power2.inOut' }, .25)
        .from('.dp-arch', { drawSVG: '0%', duration: 1.1, stagger: .1, ease: 'power1.inOut' }, .45)
        .from('.dp-lobe-out', { drawSVG: '0%', duration: 1.1, stagger: .14, ease: 'power2.inOut' }, .6)
        .from('.dp-lobe-in', { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: .7, stagger: .1, ease: 'back.out(1.7)' }, 1.15)
        .from('.dp-dot', { scale: 0, transformOrigin: '50% 50%', duration: .35, stagger: .025 }, 1.4)
        .from('.dp-star', { scale: 0, rotation: -90, transformOrigin: '50% 50%', duration: .9, ease: 'back.out(2)' }, 1.45)
        .from(split.lines, { yPercent: 110, duration: 1.05, stagger: .1 }, .1)
        // "Chust" harflari oqdan zaʼfaronga birma-bir boʻyaladi, ostidan kashta choki tikiladi
        .fromTo(chust, { color: '#fff' }, { color: 'var(--saffron)', duration: .5, stagger: .06, ease: 'power1.inOut' }, .75)
        .fromTo('.hero-stitch', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut' }, 1)
        .from(lead.words, { y: 14, opacity: 0, filter: 'blur(6px)', duration: .7, stagger: .022 }, .55)
        .from('.hero-actions > *, .trust-badge', { y: 26, opacity: 0, duration: .8, stagger: .08 }, .8)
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

      // "Chust" vaqti-vaqti bilan sokin yaltiraydi (kashtadagi ipak kabi)
      const shine = gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 4 })
        .to(chust, { color: '#fff1c9', duration: .28, stagger: .07, ease: 'sine.inOut' })
        .to(chust, { color: 'var(--saffron)', duration: .5, stagger: .07, ease: 'sine.inOut' }, .28);

      // Soʻz ustiga kelganda harflari bir marta yengil toʻlqin boʻlib koʻtariladi
      const off: Array<() => void> = [];
      (split.words as HTMLElement[]).forEach(word => {
        const chars = word.querySelectorAll('.char');
        let wave: gsap.core.Tween | null = null;
        const enter = () => {
          if (wave?.isActive()) return;
          wave = gsap.to(chars, { yPercent: -14, duration: .22, stagger: .035, ease: 'power2.out', yoyo: true, repeat: 1 });
          if (word.closest('.hero-chust')) gsap.fromTo('.hero-stitch', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .8, ease: 'power2.inOut' });
        };
        word.addEventListener('mouseenter', enter);
        off.push(() => word.removeEventListener('mouseenter', enter));
      });

      // Sichqoncha bilan siljitish yoʻq: 3D sahnaning oʻz burilishi bilan qoʻshilib, emblema titrab koʻrinardi
      return () => { off.forEach(f => f()); shine.kill(); lead.revert(); split.revert(); };
    });
  }, { scope: root });

  return (
    <section className="hero" ref={root}>
      <div className="hero-copy">
        <h1 className="hero-title">
          {hero.title.split(' ').map((w, i, all) => {
            const sep = i < all.length - 1 ? ' ' : '';
            if (!/^chust/i.test(w)) return w + sep;
            return (
              <span key={i}>
                <span className="hero-chust">
                  {w}
                  <svg className="hero-stitch" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M2 7 Q 27 1 52 7 T 102 7 T 152 7 T 198 7" />
                  </svg>
                </span>
                {sep}
              </span>
            );
          })}
        </h1>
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
        <ThreeStage className="hero-emblem-wrap" load={loadDoppi} revealed={introDone} handleRef={scene3d}>
          <DoppiEmblem className="hero-emblem" />
        </ThreeStage>
        <figcaption className="hero-note">
          Chust doʻppisining toʻrt qalampiri — kompaniyamizning toʻrt yoʻnalishi
        </figcaption>
      </figure>
    </section>
  );
}
