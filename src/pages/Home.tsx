import { Hero } from '../components/Hero';
import { ArchBand } from '../components/ArchBand';
import { Directions } from '../components/Directions';
import { KnifeSection } from '../components/KnifeSection';
import { Mission } from '../components/Mission';
import { Courses } from '../components/Courses';
import { Process } from '../components/Process';
import { CaseCard, MemberCard } from '../components/cards';
import { CTABand, Stats, usePageTitle, useReveal } from '../components/shared';
import { TLink } from '../components/TLink';
import { useContent } from '../lib/content';
import { useGo } from '../lib/transition';
import { Documents } from '../components/Documents';

export default function Home() {
  usePageTitle('');
  const go = useGo();
  const { stats, cases, leadership, team } = useContent();
  // Bosh sahifada avval rahbariyat, ular boʻlmasa mutaxassislar koʻrinadi
  const people = (leadership.length ? leadership : team).slice(0, 4);
  const shownStats = stats;
  const shownCases = cases.slice(0, 2);
  const reveal = useReveal('.reveal-group', [shownCases.length]);
  const revealTeam = useReveal<HTMLElement>('.reveal-group', [people.length]);

  return (
    <>
      <Hero />
      <ArchBand />
      <Directions />
      <KnifeSection />

      {shownStats.length > 0 && (
        <section className="home-stats" aria-labelledby="stats-title">
          <h2 className="section-title" id="stats-title">Raqamlarda</h2>
          <Stats items={shownStats} />
        </section>
      )}

      <Mission />

      <Courses
        heading="Akademiya"
        lead="Hududimiz yoshlarini zamonaviy IT kasblariga tayyorlaymiz. Kursni tanlang va mavzular bilan tanishing."
        onEnroll={c => go(`/aloqa?xizmat=talim&kurs=${encodeURIComponent(c.name)}`)}
        footer={<TLink to="/akademiya" className="btn btn-ghost">Akademiya haqida batafsil</TLink>}
      />

      {shownCases.length > 0 && (
        <section className="home-cases" ref={reveal} aria-labelledby="cases-title">
          <div className="section-head">
            <h2 className="section-title" id="cases-title">Soʻnggi loyihalar</h2>
            <TLink to="/natijalar" className="link-arrow">Barcha natijalar</TLink>
          </div>
          <div className="cases-grid reveal-group">
            {shownCases.map(c => <CaseCard key={c.title} c={c} />)}
          </div>
        </section>
      )}

      {people.length > 0 && (
        <section className="home-team" ref={revealTeam} aria-labelledby="home-team-title">
          <div className="section-head">
            <h2 className="section-title" id="home-team-title">Jamoamiz</h2>
            <TLink to="/jamoa" className="link-arrow">Butun jamoa</TLink>
          </div>
          <div className="team-grid team-grid-lg reveal-group">
            {people.map((m, i) => <MemberCard key={m.name + i} m={m} large />)}
          </div>
        </section>
      )}

      <Documents />
      <Process />
      <CTABand />
    </>
  );
}
