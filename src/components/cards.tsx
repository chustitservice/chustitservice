import type { CaseStudy, Member } from '../data/content';
import { useContent } from '../lib/content';
import { cld } from '../lib/cld';
import { DemoBadge } from './shared';
import { QALAMPIR } from './motifs';


/** Loyiha keysi: muammo → yechim → natija */
export function CaseCard({ c }: { c: CaseStudy }) {
  const { directions } = useContent();
  const serviceName = (k: CaseStudy['service']) => directions.find(d => d.key === k)?.short ?? '';
  return (
    <article className={`case case-${c.service}`}>
      <DemoBadge show={c.demo} />
      {c.image && <img className="case-img" src={cld(c.image, 900)} alt="" loading="lazy" />}
      <header className="case-head">
        <svg className="case-icon" viewBox="205 25 190 240" aria-hidden="true"><path d={QALAMPIR} /></svg>
        <p className="case-meta"><span className="case-tag">{serviceName(c.service)}</span><span>{c.client}</span></p>
        <h3>{c.title}</h3>
      </header>
      <dl className="case-body">
        <div><dt>Vazifa</dt><dd>{c.problem}</dd></div>
        <div><dt>Yechim</dt><dd>{c.solution}</dd></div>
        <div><dt>Natija</dt><dd>{c.result}</dd></div>
      </dl>
    </article>
  );
}

function initials(name: string) {
  return name.split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

/** Jamoa aʼzosi: rasm boʻlmasa doʻppi naqshli monogramma */
export function MemberCard({ m, large }: { m: Member; large?: boolean }) {
  return (
    <article className={`member${large ? ' member-lg' : ''}`}>
      <DemoBadge show={m.demo} />
      <div className="member-photo">
        {m.photo ? (
          <img src={cld(m.photo, 600)} alt={m.name} loading="lazy" />
        ) : (
          <>
            <svg viewBox="0 0 600 600" aria-hidden="true" className="member-pattern">
              {[0, 90, 180, 270].map(r => (
                <path key={r} d={QALAMPIR} transform={`rotate(${r} 300 300)`} />
              ))}
            </svg>
            <span className="member-initials" aria-hidden="true">{initials(m.name)}</span>
          </>
        )}
      </div>
      <h3>{m.name}</h3>
      <p className="member-role">{m.role}</p>
      <p className="member-focus">{m.focus}</p>
    </article>
  );
}
