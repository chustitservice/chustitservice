import { useRef } from 'react';
import { useContent } from '../lib/content';
import { gsap, useGSAP, MOTION_OK } from '../lib/gsap';

export function Process() {
  const root = useRef<HTMLElement>(null);
  const { steps } = useContent();

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.fromTo('.steps', { '--progress': 0 }, {
        '--progress': 1, ease: 'none',
        scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'top 30%', scrub: true },
      });
      gsap.utils.toArray<HTMLElement>('.step').forEach((s, i) => {
        gsap.from(s.querySelector('.step-n'), {
          scale: 0, rotation: -45, duration: .6, ease: 'back.out(2)',
          scrollTrigger: { trigger: '.steps', start: `top ${80 - i * 12}%` },
        });
      });
    });
  }, { scope: root });

  return (
    <section className="process" id="jarayon" ref={root} aria-labelledby="process-title">
      <h2 className="section-title" id="process-title">Loyiha qanday amalga oshadi</h2>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.title} className="step">
            <span className="step-n" aria-hidden="true">{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
