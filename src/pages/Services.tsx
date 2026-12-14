import { useEffect, useRef, useState } from 'react';
import { useContent } from '../lib/content';
import { CTABand, Faq, PageHero, usePageTitle, useReveal } from '../components/shared';
import { KnifeSection } from '../components/KnifeSection';
import { Process } from '../components/Process';
import { TLink } from '../components/TLink';
import { QALAMPIR } from '../components/motifs';
import { ScrollTrigger, useGSAP } from '../lib/gsap';
import { scrollToId } from '../lib/scroll';

export default function Services() {
  usePageTitle('Xizmatlar', 'IT taʼlim, kiberxavfsizlik, dasturiy mahsulotlar va avtomatlashtirilgan axborot tizimlari.');
  const reveal = useReveal<HTMLDivElement>('.reveal-group');
  const subnav = useRef<HTMLDivElement>(null);
  const { directions, faqProjects, sectors } = useContent();
  const [active, setActive] = useState(directions[0]?.key ?? '');

  // Ichki menyu: qaysi xizmat ekranda ekanini koʻrsatadi
  useGSAP(() => {
    directions.forEach(d => {
      ScrollTrigger.create({
        trigger: `#${d.key}`, start: 'top 50%', end: 'bottom 50%',
        onToggle: self => self.isActive && setActive(d.key),
      });
    });
  }, { scope: subnav });

  // Telefonda tab-menyu gorizontal skroll qilinadi: faol tab doim koʻrinib tursin
  useEffect(() => {
    const nav = subnav.current?.querySelector<HTMLElement>('.svc-nav');
    const link = nav?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (!nav || !link || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2, behavior: 'smooth' });
  }, [active]);

  return (
    <>
      <PageHero
        title="Toʻrt yoʻnalishda toʻliq xizmat"
        lead="Kadr tayyorlashdan tortib davlat idoralari uchun axborot tizimlarigacha — barcha IT ehtiyojlaringizni bir jamoa hal qiladi."
        crumbs={[{ to: '/xizmatlar', label: 'Xizmatlar' }]}
      />

      <div className="services" ref={subnav}>
        <nav className="svc-nav" aria-label="Xizmatlar boʻyicha">
          {directions.map(d => (
            <a key={d.key} href={`#${d.key}`} aria-current={active === d.key ? 'true' : undefined}
              onClick={e => { e.preventDefault(); scrollToId(d.key); }}>
              <svg viewBox="205 25 190 240" aria-hidden="true"><path d={QALAMPIR} /></svg>
              {d.short}
            </a>
          ))}
        </nav>

        <div className="svc-list" ref={reveal}>
          {directions.map(d => (
            <section key={d.key} id={d.key} className={`svc svc-${d.tone}`} aria-labelledby={`${d.key}-t`}>
              <div className="svc-main reveal-group">
                <h2 id={`${d.key}-t`}>{d.title}</h2>
                <p className="svc-lead">{d.lead}</p>
                <ul className="svc-items">
                  {d.items.map(it => <li key={it}>{it}</li>)}
                </ul>
              </div>
              <aside className="svc-side">
                <div>
                  <h3>Kimlar uchun</h3>
                  <p>{d.forWhom}</p>
                </div>
                <div>
                  <h3>Natijada olasiz</h3>
                  <p>{d.outcome}</p>
                </div>
                <TLink to={`/aloqa?xizmat=${d.key}`} className="btn btn-saffron">
                  {d.key === 'talim' ? 'Kursga yozilish' : 'Soʻrov qoldirish'}
                </TLink>
              </aside>
            </section>
          ))}
        </div>
      </div>

      <KnifeSection />

      <section className="sectors" aria-labelledby="sectors-title">
        <h2 className="section-title" id="sectors-title">Kimlar uchun ishlaymiz</h2>
        <ul className="sector-list">
          {sectors.map(s => <li key={s}>{s}</li>)}
        </ul>
      </section>

      <Process />

      <section className="faq-section" aria-labelledby="faq-title">
        <h2 className="section-title" id="faq-title">Koʻp soʻraladigan savollar</h2>
        <Faq items={faqProjects} />
      </section>

      <CTABand />
    </>
  );
}
