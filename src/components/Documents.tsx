import { useEffect, useRef, useState } from 'react';
import type { Doc } from '../data/content';
import { useContent } from '../lib/content';
import { cld } from '../lib/cld';
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap';
import { lockScroll, scrollToId } from '../lib/scroll';
import { DemoBadge } from './shared';

/** Rasmiy hujjatlar: guvohnomalar qogʻoz varaq koʻrinishida, bosilganda toʻliq koʻrsatiladi */
export function Documents({ title = 'Rasmiy hujjatlar', lead, id = 'hujjatlar' }: { title?: string; lead?: string; id?: string }) {
  const { documents, company } = useContent();
  const [open, setOpen] = useState<Doc | null>(null);
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      // Kirish animatsiyasi butun kartani (li) harakatlantiradi, .doc-paper ga tegmaydi:
      // qogʻozning qiyaligi, hover va transition faqat CSS'da qoladi, ziddiyat boʻlmaydi.
      // fromTo + aniq yakuniy qiymatlar: effekt qayta ishga tushsa ham (StrictMode, qayta render)
      // animatsiya oʻzining boshlangʻich holatini yakuniy deb oʻqib qotib qolmaydi.
      gsap.fromTo('.doc',
        { y: 60, rotation: (i: number) => (i % 2 ? 3 : -3), opacity: 0 },
        {
          y: 0, rotation: 0, opacity: 1, duration: 1, stagger: .15, ease: 'expo.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: root.current, start: 'top 75%', once: true },
        });
    });
  }, { scope: root, dependencies: [documents.length] });

  if (!documents.length) return null;

  return (
    <section className="docs" id={id} ref={root} aria-labelledby={`${id}-title`}>
      <div className="docs-head">
        <h2 className="section-title" id={`${id}-title`}>{title}</h2>
        <p>{lead ?? `${company.legal} davlat roʻyxatidan oʻtgan va IT Park rezidenti sifatida faoliyat yuritadi. Hujjatlarni bosib, toʻliq koʻring.`}</p>
      </div>
      <ul className="docs-list">
        {documents.map((d, i) => (
          <li key={d.title + i} className="doc">
            <DemoBadge show={d.demo} />
            <button type="button" className="doc-paper" onClick={() => setOpen(d)} aria-label={`${d.title} — toʻliq koʻrish`}>
              <img src={cld(d.image, 900)} alt="" loading="lazy" />
              <span className="doc-zoom" aria-hidden="true">Kattalashtirish</span>
            </button>
            <div className="doc-info">
              <h3>{d.title}</h3>
              <p className="doc-issuer">{d.issuer}</p>
              <p className="doc-meta">
                {d.number && <span>{d.number}</span>}
                {d.date && <span>{d.date}</span>}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <DocViewer doc={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function DocViewer({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (doc && !d.open) {
      d.showModal();
      lockScroll(true);
      if (window.matchMedia(MOTION_OK).matches) {
        gsap.fromTo(d.querySelector('.dv-paper'), { y: 40, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .5, ease: 'expo.out' });
      }
    }
    if (!doc && d.open) { d.close(); lockScroll(false); }
  }, [doc]);

  return (
    <dialog ref={ref} className="doc-viewer" aria-label={doc?.title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === ref.current) onClose(); }}>
      {doc && (
        <>
        <button type="button" className="dv-close" onClick={onClose} aria-label="Yopish"><span /><span /></button>
        <div className="dv-inner">
          <div className="dv-paper">
            <img src={cld(doc.image, 1600)} alt={`${doc.title}, ${doc.number}`} />
          </div>
          <aside className="dv-side">
            <h2>{doc.title}</h2>
            {doc.text && <p>{doc.text}</p>}
            <dl>
              <div><dt>Bergan tashkilot</dt><dd>{doc.issuer}</dd></div>
              {doc.number && <div><dt>Raqami</dt><dd>{doc.number}</dd></div>}
              {doc.date && <div><dt>Sanasi</dt><dd>{doc.date}</dd></div>}
            </dl>
            <div className="dv-actions">
              {doc.file && <a className="btn btn-saffron" href={doc.file} target="_blank" rel="noopener">PDF nusxasini ochish</a>}
              {doc.verifyUrl && <a className="btn btn-ghost-ink" href={doc.verifyUrl} target="_blank" rel="noopener noreferrer">Rasmiy saytda tekshirish</a>}
              <a className="btn btn-ghost-ink" href={cld(doc.image, 2400)} target="_blank" rel="noopener">Asl rasmni ochish</a>
            </div>
          </aside>
        </div>
        </>
      )}
    </dialog>
  );
}

/** Qisqa ishonch belgisi (bosh sahifa sarlavhasi ostida) */
export function TrustBadge() {
  const { documents } = useContent();
  const itPark = documents.find(d => /it park/i.test(d.title));
  if (!itPark) return null;
  return (
    <a href="/haqida#hujjatlar" className="trust-badge" onClick={e => {
      e.preventDefault();
      if (document.getElementById('hujjatlar')) scrollToId('hujjatlar');
      else window.location.href = '/haqida#hujjatlar';
    }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1.2 3 1.2 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1.2-3-1.2-3 2.8-1.6.9-3.1 3.2.3z" /><path className="tb-check" d="M8 12.2l2.6 2.6L16 9.4" /></svg>
      <span>{itPark.title}<small>{itPark.number}, {itPark.date}</small></span>
    </a>
  );
}
