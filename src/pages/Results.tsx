import { useMemo, useRef, useState } from 'react';
import type { ServiceKey } from '../data/content';
import { useContent } from '../lib/content';
import { CTABand, PageHero, Stats, usePageTitle } from '../components/shared';
import { CaseCard } from '../components/cards';
import { gsap, ScrollTrigger, MOTION_OK } from '../lib/gsap';

type Filter = 'all' | ServiceKey;

export default function Results() {
  usePageTitle('Natijalar', 'Chust IT Servis loyihalari: axborot tizimlari, kiberxavfsizlik auditi, dasturiy mahsulotlar va taʼlim.');
  const { cases, directions, sectors, stats } = useContent();
  const allCases = cases;
  const shownStats = stats;
  const [filter, setFilter] = useState<Filter>('all');
  const grid = useRef<HTMLDivElement>(null);

  const list = useMemo(() => (filter === 'all' ? allCases : allCases.filter(c => c.service === filter)), [filter, allCases]);
  const available = directions.filter(d => allCases.some(c => c.service === d.key));

  // Filtr almashganda kartochkalar yangidan joylashadi (Flip oʻrniga yengil animatsiya)
  const choose = (f: Filter) => {
    if (f === filter) return;
    const run = () => setFilter(f);
    if (!grid.current || !window.matchMedia(MOTION_OK).matches) { run(); return; }
    gsap.to(grid.current.children, {
      opacity: 0, y: 16, duration: .2, stagger: .03,
      onComplete: () => {
        run();
        requestAnimationFrame(() => {
          if (!grid.current) return;
          gsap.fromTo(grid.current.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, stagger: .06 });
          ScrollTrigger.refresh();
        });
      },
    });
  };

  return (
    <>
      <PageHero
        title="Ishimiz natijasi — raqamlar va loyihalarda"
        lead="Har bir loyihani vazifa, yechim va olingan natija orqali koʻrsatamiz."
        crumbs={[{ to: '/natijalar', label: 'Natijalar' }]}
      />

      {shownStats.length > 0 && (
        <section className="results-stats" aria-label="Asosiy koʻrsatkichlar">
          <Stats items={shownStats} tone="ink" />
        </section>
      )}

      <section className="results" aria-labelledby="cases-h">
        <div className="section-head">
          <h2 className="section-title" id="cases-h">Loyihalar</h2>
          {available.length > 1 && (
            <div className="filters" role="group" aria-label="Yoʻnalish boʻyicha saralash">
              <button type="button" aria-pressed={filter === 'all'} onClick={() => choose('all')}>Barchasi</button>
              {available.map(d => (
                <button key={d.key} type="button" aria-pressed={filter === d.key} onClick={() => choose(d.key)}>{d.short}</button>
              ))}
            </div>
          )}
        </div>

        {list.length > 0 ? (
          <div className="cases-grid" ref={grid}>
            {list.map(c => <CaseCard key={c.title} c={c} />)}
          </div>
        ) : (
          <p className="empty-note">Loyihalar roʻyxati tez orada eʼlon qilinadi. Tajribamiz haqida soʻrov orqali batafsil soʻzlab beramiz.</p>
        )}
      </section>

      <section className="sectors" aria-labelledby="sectors-h">
        <h2 className="section-title" id="sectors-h">Sohalar</h2>
        <ul className="sector-list">
          {sectors.map(s => <li key={s}>{s}</li>)}
        </ul>
      </section>

      <CTABand title="Keyingi natija — sizning loyihangiz" />
    </>
  );
}
