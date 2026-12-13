import { useContent } from '../lib/content';
import { CTABand, PageHero, usePageTitle, useReveal } from '../components/shared';
import { MemberCard } from '../components/cards';

export default function Team() {
  usePageTitle('Jamoa', 'Chust IT Servis jamoasi: dasturchilar, kiberxavfsizlik mutaxassislari, dizaynerlar va mentorlar.');
  const { leadership, team, values } = useContent();
  const leaders = leadership;
  const members = team;
  const reveal = useReveal<HTMLDivElement>('.reveal-group', [leaders.length, members.length]);

  return (
    <>
      <PageHero
        title="Ustalar jamoasi"
        lead="Dasturchilar, xavfsizlik mutaxassislari, dizaynerlar va mentorlar — har biri oʻz ishining ustasi."
        crumbs={[{ to: '/jamoa', label: 'Jamoa' }]}
      />

      <div ref={reveal}>
        {leaders.length > 0 && (
          <section className="team-section" aria-labelledby="lead-h">
            <h2 className="section-title" id="lead-h">Rahbariyat</h2>
            <div className="team-grid team-grid-lg reveal-group">
              {leaders.map((m, i) => <MemberCard key={i} m={m} large />)}
            </div>
          </section>
        )}

        {members.length > 0 && (
          <section className="team-section" aria-labelledby="team-h">
            <h2 className="section-title" id="team-h">Mutaxassislar va mentorlar</h2>
            <div className="team-grid reveal-group">
              {members.map((m, i) => <MemberCard key={i} m={m} />)}
            </div>
          </section>
        )}

        <section className="values" aria-labelledby="values-h">
          <h2 className="section-title" id="values-h">Bizni nima birlashtiradi</h2>
          <ul className="values-grid reveal-group">
            {values.map(v => (
              <li key={v.title} className="value">
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <CTABand
        title="Jamoamizga qoʻshilmoqchimisiz?"
        text="Dasturchi, xavfsizlik mutaxassisi yoki mentor boʻlsangiz — rezyumengizni yuboring, suhbatga taklif qilamiz."
        to="/aloqa?xizmat=ish"
        label="Rezyume yuborish"
      />
    </>
  );
}
