import { CTABand, PageHero, usePageTitle, useReveal } from '../components/shared';
import { TLink } from '../components/TLink';
import { partnership as P } from '../data/content';

/**
 * Davlat tashkilotlari bilan hamkorlik: vaucher asosida oʻqitish, PQ-49 qarori ijrosi,
 * Yoshlar ishlari agentligi, Raqamli taʼlim markazi, hokimlik va mahallalar.
 */
export default function Partnership() {
  usePageTitle('Davlat dasturlari', 'Chust IT Servis bandlik organlari, Yoshlar ishlari agentligi, hokimlik va mahallalar bilan hamkorlikda aholini vaucher asosida zamonaviy IT kasblariga oʻqitadi.');
  const reveal = useReveal<HTMLDivElement>('.reveal-group');

  return (
    <>
      <PageHero
        title={P.title}
        lead={P.lead}
        crumbs={[{ to: '/hamkorlik', label: 'Davlat dasturlari' }]}
      >
        <TLink to="/aloqa?xizmat=talim" className="btn btn-saffron">Oʻqish haqida maslahat olish</TLink>
      </PageHero>

      <div ref={reveal}>
        <section className="pt-who" aria-labelledby="pt-who-title">
          <h2 className="section-title" id="pt-who-title">Kimlar oʻqishi mumkin</h2>
          <ul className="sector-list reveal-group">
            {P.audiences.map(a => <li key={a}>{a}</li>)}
          </ul>
          <p className="pt-who-note">
            Mahallangiz, bandlik organi yoki Yoshlar ishlari agentligi orqali yoʻllanma olgan boʻlsangiz yoxud dasturlarga
            qanday qoʻshilishni bilmasangiz, <TLink to="/aloqa?xizmat=talim">bizga yozing</TLink> — qaysi dastur sizga mosligini tushuntirib beramiz.
          </p>
        </section>

        <section className="pt-partners" aria-labelledby="pt-partners-title">
          <h2 className="section-title" id="pt-partners-title">Kim bilan va qanday ishlaymiz</h2>
          <ul className="pt-list reveal-group">
            {P.partners.map(p => (
              <li key={p.name} className="pt-item">
                <p className="pt-name">{p.name}</p>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="pt-programs" aria-labelledby="pt-programs-title">
          <div className="pt-programs-head">
            <h2 className="section-title" id="pt-programs-title">Qaysi kasblarga oʻqitamiz</h2>
            <TLink to="/akademiya" className="btn btn-ghost">Kurslar haqida batafsil</TLink>
          </div>
          <ul className="pt-program-list reveal-group">
            {P.programs.map(p => <li key={p}>{p}</li>)}
          </ul>
        </section>

        <section className="pt-results" aria-labelledby="pt-results-title">
          <h2 className="section-title" id="pt-results-title">Kutilayotgan natija</h2>
          <p className="pt-results-text">{P.results}</p>
          <p className="pt-mission">{P.mission}</p>
        </section>
      </div>

      <CTABand
        title={P.slogan}
        text="Dasturlarga qanday qoʻshilish, hujjatlar va oʻqish muddati haqida soʻrov qoldiring — bir ish kuni ichida bogʻlanamiz."
        to="/aloqa?xizmat=talim"
        label="Soʻrov qoldirish"
      />
    </>
  );
}
