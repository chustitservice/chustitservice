import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Course } from '../data/content';
import { useContent } from '../lib/content';
import { cld } from '../lib/cld';
import { gsap, useGSAP, MOTION_OK } from '../lib/gsap';
import { lockScroll } from '../lib/scroll';
import { DoppiMark } from './motifs';

type Props = { onEnroll: (course: Course) => void; heading?: string; lead?: string; footer?: ReactNode; id?: string };

export function Courses({ onEnroll, heading = 'Kurslar', lead, footer, id = 'kurslar' }: Props) {
  const root = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<Course | null>(null);
  const { courses } = useContent();

  // Roʻyxat qatorlari pichoq kesgandek chiziq bilan ochiladi
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.from('.course-rule', {
        scaleX: 0, transformOrigin: 'left', duration: 1, stagger: .08, ease: 'expo.out',
        scrollTrigger: { trigger: '.course-list', start: 'top 80%' },
      });
    });
  }, { scope: root });

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (current && !d.open) {
      d.showModal();
      lockScroll(true);
      if (window.matchMedia(MOTION_OK).matches) {
        gsap.fromTo(d, { xPercent: 100 }, { xPercent: 0, duration: .6, ease: 'expo.out' });
        gsap.from(d.querySelectorAll('.drawer-anim'), { y: 20, opacity: 0, stagger: .05, duration: .5, delay: .15 });
      }
    }
  }, [current]);

  const close = () => {
    const d = dialogRef.current;
    if (!d) return;
    const finish = () => { d.close(); setCurrent(null); lockScroll(false); };
    if (window.matchMedia(MOTION_OK).matches) gsap.to(d, { xPercent: 100, duration: .4, ease: 'power3.in', onComplete: finish });
    else finish();
  };

  return (
    <section className="courses" id={id} ref={root} aria-labelledby="courses-title">
      <div className="courses-head">
        <h2 className="section-title" id="courses-title">{heading}</h2>
        <p>{lead ?? 'Guruhlar yil davomida ochiladi. Kursni tanlang — mavzular bilan tanishing va yoziling, biz jadval hamda narxni aytamiz.'}</p>
      </div>

      <ul className="course-list">
        {courses.map(c => (
          <li key={c.name} className="course">
            <span className="course-rule" aria-hidden="true" />
            <button type="button" className="course-row" onClick={() => setCurrent(c)} aria-haspopup="dialog">
              <span className="c-name">{c.name}</span>
              <span className="c-for">{c.audience}</span>
              <span className="c-go">Batafsil</span>
            </button>
          </li>
        ))}
        <li className="course" aria-hidden="true"><span className="course-rule" /></li>
      </ul>
      {footer && <div className="courses-foot">{footer}</div>}

      <dialog
        ref={dialogRef}
        className="drawer"
        aria-labelledby="drawer-title"
        onCancel={e => { e.preventDefault(); close(); }}
        onClick={e => { if (e.target === dialogRef.current) close(); }}
      >
        {current && (
          <div className="drawer-body">
            <button type="button" className="drawer-close" onClick={close} aria-label="Yopish">
              <span /><span />
            </button>
            {current.image
              ? <img className="drawer-img drawer-anim" src={cld(current.image, 900)} alt="" />
              : <DoppiMark className="drawer-mark drawer-anim" />}
            <h3 id="drawer-title" className="drawer-anim">{current.name}</h3>
            <p className="drawer-for drawer-anim">{current.audience}</p>
            <p className="drawer-about drawer-anim">{current.about}</p>
            <h4 className="drawer-anim">Nimalarni oʻrganasiz</h4>
            <ul className="drawer-topics">
              {current.topics.map(t => <li key={t} className="drawer-anim">{t}</li>)}
            </ul>
            <button
              type="button"
              className="btn btn-saffron drawer-anim"
              onClick={() => { const c = current; close(); onEnroll(c); }}
            >
              Kursga yozilish
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
