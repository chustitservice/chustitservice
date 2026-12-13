import { useRef, useState } from 'react';
import { useContent } from '../lib/content';
import { gsap, useGSAP, MOTION_OK, DESKTOP } from '../lib/gsap';
import { DoppiEmblem } from './motifs';
import { TLink } from './TLink';

export function Directions() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { directions } = useContent();
  
  useGSAP(() => {
    const mm = gsap.matchMedia();

    // Desktop: boʻlim mahkamlanadi, doʻppi har yoʻnalishda 90° buriladi
    mm.add(`${DESKTOP} and ${MOTION_OK}`, () => {
      root.current?.classList.add('is-pinned');
      const panels = gsap.utils.toArray<HTMLElement>('.panel');
      gsap.set(panels.slice(1), { yPercent: 108, rotation: 3, opacity: 0 });

      const n = panels.length - 1;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => '+=' + window.innerHeight * n,
          pin: true,
          scrub: .7,
          anticipatePin: 1,
          snap: { snapTo: 1 / n, duration: { min: .2, max: .5 }, ease: 'power1.inOut' },
          onUpdate: self => setActive(Math.round(self.progress * n)),
        },
      });
      panels.slice(1).forEach((p, i) => {
        tl.to(panels[i], { yPercent: -10, scale: .92, opacity: 0, duration: 1, ease: 'power2.in' }, i)
          .to(p, { yPercent: 0, rotation: 0, opacity: 1, duration: 1, ease: 'power2.out' }, i)
          .to('.dirs-emblem svg', { rotation: -(i + 1) * 90, duration: 1, ease: 'power2.inOut' }, i);
      });

      return () => root.current?.classList.remove('is-pinned');
    });

  }, { scope: root });

  return (
    <section className="dirs" id="yonalishlar" ref={root} aria-labelledby="dirs-title">
      <div className="dirs-inner">
        <div className="dirs-side">
          <h2 className="section-title" id="dirs-title">Toʻrt yoʻnalish, bitta jamoa</h2>
          <div className="dirs-emblem" data-active={active}>
            <DoppiEmblem />
          </div>
          <ol className="dirs-index">
            {directions.map((d, i) => (
              <li key={d.short} className={i === active ? 'is-active' : undefined}>
                <span className="dirs-index-n">{i + 1}</span>{d.short}
              </li>
            ))}
          </ol>
        </div>

        <div className="dirs-panels">
          {directions.map(d => (
            <article key={d.title} className={`panel panel-${d.tone}`}>
              <TLink to={`/xizmatlar#${d.key}`} className="panel-more">Batafsil</TLink>
              <h3>{d.title}</h3>
              <p>{d.lead}</p>
              <ul>
                {d.items.map(it => <li key={it}>{it}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
