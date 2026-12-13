import { useRef } from 'react';
import { useContent } from '../lib/content';
import { CTABand, DemoBadge, PageHero, usePageTitle } from '../components/shared';
import { Mission } from '../components/Mission';
import { ArchBand } from '../components/ArchBand';
import { DoppiEmblem } from '../components/motifs';
import { TLink } from '../components/TLink';
import { Documents } from '../components/Documents';
import { gsap, useGSAP, MOTION_OK } from '../lib/gsap';

export default function About() {
  usePageTitle('Biz haqimizda', 'Chust IT Servis MCHJ — Chustdagi IT taʼlim markazi va raqamli yechimlar yaratuvchi IT-kompaniya.');
  const { directions, milestones, values, company } = useContent();
  const items = milestones;
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      // Vaqt chizigʻi pichoq tigʻidek chiziladi
      gsap.fromTo('.timeline', { '--line': 0 }, {
        '--line': 1, ease: 'none',
        scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: true },
      });
      gsap.utils.toArray<HTMLElement>('.tl-item').forEach(el => {
        gsap.from(el, { x: -30, opacity: 0, duration: .7, scrollTrigger: { trigger: el, start: 'top 80%' } });
      });
      gsap.from('.story-emblem', {
        rotation: -90, scale: .8, opacity: 0, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: '.story', start: 'top 70%' },
      });
    });
  }, { scope: root, dependencies: [items.length] });

  return (
    <div ref={root}>
      <PageHero
        title="Chustdan raqamli kelajakka"
        lead="Biz IT taʼlim markazi sifatida boshlangan va bugun dasturiy mahsulotlar, axborot xavfsizligi hamda axborot tizimlari bilan shugʻullanadigan kompaniyamiz."
        crumbs={[{ to: '/haqida', label: 'Biz haqimizda' }]}
      />

      <section className="story" aria-labelledby="story-h">
        <div className="story-copy">
          <h2 className="section-title" id="story-h">Nega doʻppi va pichoq?</h2>
          <p>
            Chust azaldan ikki narsasi bilan mashhur: toʻrt qirrali qora doʻppisi va oʻtkir pichogʻi. Ikkalasini ham ustalar sabr bilan, har bir chokini va har bir zarbini oʻylab yasaydi.
          </p>
          <p>
            Doʻppining toʻrt qalampiri — bizning toʻrt yoʻnalishimiz: taʼlim, xavfsizlik, dasturlar va axborot tizimlari. Pichoq — xavfsizlikka boʻlgan yondashuvimiz: aniq, mustahkam va oʻz vaqtida.
          </p>
          <ul className="story-dirs">
            {directions.map(d => <li key={d.key}><TLink to={`/xizmatlar#${d.key}`}>{d.short}</TLink></li>)}
          </ul>
        </div>
        <DoppiEmblem className="story-emblem" />
      </section>

      <ArchBand />
      <Mission />

      {items.length > 0 && (
        <section className="history" aria-labelledby="hist-h">
          <h2 className="section-title" id="hist-h">Rivojlanish yoʻlimiz</h2>
          <ol className="timeline">
            {items.map((m, i) => (
              <li key={i} className="tl-item">
                <DemoBadge show={m.demo} />
                <span className="tl-year">{m.year}</span>
                <div>
                  <h3>{m.title}</h3>
                  <p>{m.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <Documents title="Hujjatlar va rekvizitlar" lead="Kompaniyamiz qonuniy roʻyxatdan oʻtgan va IT Park rezidenti. Hamkorlik yoki shartnoma uchun rekvizitlar quyida." />

      <section className="requisites" aria-labelledby="req-h">
        <h2 className="sr-only" id="req-h">Rekvizitlar</h2>
        <dl className="req-list">
          <div><dt>Toʻliq nomi</dt><dd>{company.legal}</dd></div>
          {company.stir && <div><dt>STIR</dt><dd>{company.stir}</dd></div>}
          {company.legalAddress && <div><dt>Yuridik manzil</dt><dd>{company.legalAddress}</dd></div>}
          <div><dt>Telefon</dt><dd><a href={company.phoneHref}>{company.phone}</a></dd></div>
          <div><dt>Elektron pochta</dt><dd><a href={`mailto:${company.email}`}>{company.email}</a></dd></div>
        </dl>
      </section>

      <section className="values values-ink" aria-labelledby="av-h">
        <h2 className="section-title" id="av-h">Qadriyatlarimiz</h2>
        <ul className="values-grid">
          {values.map(v => (
            <li key={v.title} className="value">
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <CTABand />
    </div>
  );
}
