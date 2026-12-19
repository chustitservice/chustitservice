import { navLinks } from '../data/content';
import { useContent } from '../lib/content';
import { DoppiMark, ChustKnife } from './motifs';
import { TLink } from './TLink';

export function Footer() {
  const { company, directions, socials } = useContent();
  const links = socials.filter(s => s.url);
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <TLink to="/" className="brand">
            <DoppiMark className="brand-mark" />
            <span>{company.name}</span>
          </TLink>
          <p>IT taʼlim, kiberxavfsizlik, dasturiy mahsulotlar va avtomatlashtirilgan axborot tizimlari — Chustdan butun Oʻzbekiston uchun.</p>
          <TLink to="/aloqa" className="btn btn-saffron btn-small">Soʻrov qoldirish</TLink>
        </div>

        <nav className="footer-col" aria-label="Sahifalar">
          <h2>Kompaniya</h2>
          {navLinks.map(l => <TLink key={l.to} to={l.to}>{l.label}</TLink>)}
          <TLink to="/hamkorlik">Davlat dasturlari</TLink>
          <TLink to="/sertifikat">Sertifikatni tekshirish</TLink>
          <TLink to="/aloqa">Aloqa</TLink>
        </nav>

        <nav className="footer-col" aria-label="Xizmatlar">
          <h2>Xizmatlar</h2>
          {directions.map(d => <TLink key={d.key} to={`/xizmatlar#${d.key}`}>{d.short}</TLink>)}
        </nav>

        <div className="footer-col">
          <h2>Bogʻlanish</h2>
          <a href={company.phoneHref}>{company.phone}</a>
          <a href={`mailto:${company.email}`}>{company.email}</a>
          <span>{company.address}</span>
          <span>{company.hours}</span>
          {links.length > 0 && (
            <div className="footer-socials">
              {links.map(s => <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}
            </div>
          )}
        </div>
      </div>

      <ChustKnife className="footer-knife" />

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} {company.legal}. Barcha huquqlar himoyalangan.{company.stir && ` STIR ${company.stir}.`}</p>
        <p>Naqshlar Chust doʻppisi va Chust pichogʻidan ilhomlangan.</p>
      </div>
    </footer>
  );
}
