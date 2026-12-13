import { usePageTitle } from '../components/shared';
import { TLink } from '../components/TLink';
import { ChustKnife } from '../components/motifs';

export default function NotFound() {
  usePageTitle('Sahifa topilmadi');
  return (
    <section className="notfound">
      <p className="nf-code">404</p>
      <h1>Bu sahifa kesib tashlangan yoki hech qachon boʻlmagan</h1>
      <p>Manzilni tekshiring yoki bosh sahifaga qayting.</p>
      <ChustKnife className="nf-knife" />
      <div className="nf-actions">
        <TLink to="/" className="btn btn-saffron">Bosh sahifaga qaytish</TLink>
        <TLink to="/aloqa" className="btn btn-ghost-ink">Bogʻlanish</TLink>
      </div>
    </section>
  );
}
