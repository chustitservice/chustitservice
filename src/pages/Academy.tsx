import { useContent } from '../lib/content';
import { Courses } from '../components/Courses';
import { CTABand, Faq, PageHero, usePageTitle, useReveal } from '../components/shared';
import { DoppiMark } from '../components/motifs';
import { useGo } from '../lib/transition';
import { scrollToId } from '../lib/scroll';
import { TLink } from '../components/TLink';

export default function Academy() {
  usePageTitle('Akademiya', 'Kompyuter savodxonligi, dasturlash, kiberxavfsizlik, grafika, sunʼiy intellekt va robototexnika kurslari Chustda.');
  const go = useGo();
  const { faqAcademy, teaching } = useContent();
  const reveal = useReveal('.reveal-group');

  return (
    <>
      <PageHero
        title="Chust IT Akademiyasi"
        lead="Kompyuter savodxonligidan kiberxavfsizlik va sunʼiy intellektgacha. Amaliy loyihalar, tajribali mentorlar va kichik guruhlar."
        crumbs={[{ to: '/akademiya', label: 'Akademiya' }]}
      >
        <button type="button" className="btn btn-saffron" onClick={() => scrollToId('kurslar')}>Kursni tanlash</button>
      </PageHero>

      <section className="teaching" ref={reveal} aria-labelledby="teach-title">
        <h2 className="section-title" id="teach-title">Qanday oʻqitamiz</h2>
        <ul className="teach-grid reveal-group">
          {teaching.map(t => (
            <li key={t.title} className="teach">
              <DoppiMark className="teach-mark" />
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Davlat dasturlari: vaucher va PQ-49 asosida oʻqish */}
      <section className="ac-gov" aria-labelledby="ac-gov-title">
        <div>
          <h2 id="ac-gov-title">Vaucher va davlat dasturlari asosida oʻqish</h2>
          <p>Ishsiz fuqarolar, yoshlar va xotin-qizlar bandlik organlari, Yoshlar ishlari agentligi va mahallalar bilan hamkorlikda zamonaviy IT kasblariga oʻqitiladi.</p>
        </div>
        <TLink to="/hamkorlik" className="btn btn-saffron">Batafsil</TLink>
      </section>

      <Courses onEnroll={c => go(`/aloqa?xizmat=talim&kurs=${encodeURIComponent(c.name)}`)} />

      <section className="faq-section" aria-labelledby="afaq-title">
        <h2 className="section-title" id="afaq-title">Oʻquvchilar soʻraydi</h2>
        <Faq items={faqAcademy} />
      </section>

      <CTABand
        title="Qaysi kurs sizga mosligini bilmayapsizmi?"
        text="Soʻrov qoldiring — menejer qisqa suhbat orqali darajangizni aniqlab, mos guruhni tavsiya qiladi."
        to="/aloqa?xizmat=talim"
        label="Maslahat olish"
      />
    </>
  );
}
