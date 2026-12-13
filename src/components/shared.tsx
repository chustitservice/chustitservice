import { useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { gsap, SplitText, useGSAP, MOTION_OK } from '../lib/gsap';
import { SHOW_DEMO } from '../lib/demo';
import { company as staticCompany, type Stat } from '../data/content';
import { useContent } from '../lib/content';
import { DoppiEmblem } from './motifs';
import { TLink } from './TLink';

export function usePageTitle(title: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} — ${staticCompany.name}` : `${staticCompany.name} — IT taʼlim, kiberxavfsizlik va dasturiy yechimlar`;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}

export function DemoBadge({ show }: { show?: boolean }) {
  if (!SHOW_DEMO || !show) return null;
  return <span className="demo-badge" title="Namuna maʼlumot — production build'da koʻrinmaydi">Namuna</span>;
}

type Crumb = { to: string; label: string };

/** Ichki sahifalar sarlavhasi */
export function PageHero({ title, lead, crumbs, children }: { title: string; lead: string; crumbs?: Crumb[]; children?: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const split = SplitText.create('.ph-title', { type: 'lines', mask: 'lines' });
      gsap.timeline({ delay: .35 })
        .from(split.lines, { yPercent: 110, duration: 1, stagger: .08 })
        .from('.ph-lead, .ph-crumbs, .ph-extra', { y: 20, opacity: 0, duration: .7, stagger: .08 }, .2)
        .from('.ph-emblem', { rotation: -60, scale: .7, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0);
      gsap.to('.ph-emblem', {
        rotation: 45, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      });
      return () => split.revert();
    });
  }, { scope: root });

  return (
    <header className="page-hero" ref={root}>
      <div className="ph-copy">
        {crumbs && (
          <nav className="ph-crumbs" aria-label="Sahifa yoʻli">
            <TLink to="/">Bosh sahifa</TLink>
            {crumbs.map(c => <span key={c.to}><span aria-hidden="true">/</span> {c.label}</span>)}
          </nav>
        )}
        <h1 className="ph-title">{title}</h1>
        <p className="ph-lead">{lead}</p>
        {children && <div className="ph-extra">{children}</div>}
      </div>
      <DoppiEmblem className="ph-emblem" />
    </header>
  );
}

/** Har sahifa oxiridagi chaqiruv */
export function CTABand({ title = 'Loyihangiz bormi? Keling, muhokama qilamiz.', text = 'Vazifani qisqacha yozing — bir ish kuni ichida mutaxassisimiz bogʻlanadi.', to = '/aloqa', label = 'Soʻrov qoldirish' }: { title?: string; text?: string; to?: string; label?: string }) {
  const { company } = useContent();
  return (
    <section className="cta-band" aria-label="Bogʻlanish">
      <div>
        <h2 className="cta-title">{title}</h2>
        <p>{text}</p>
      </div>
      <div className="cta-actions">
        <TLink to={to} className="btn btn-saffron">{label}</TLink>
        <a href={company.phoneHref} className="btn btn-ghost">{company.phone}</a>
      </div>
    </section>
  );
}

/** Raqamlar — scrollda sanaladi */
export function Stats({ items, tone = 'paper' }: { items: Stat[]; tone?: 'paper' | 'ink' }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.utils.toArray<HTMLElement>('.stat-num').forEach(el => {
        const end = Number(el.dataset.value);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: end, duration: 1.6, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
          onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('uz-UZ'); },
        });
      });
    });
  }, { scope: root, dependencies: [items.length] });

  if (!items.length) return null;
  return (
    <div className={`stats stats-${tone}`} ref={root}>
      {items.map(s => (
        <div key={s.label} className="stat">
          <DemoBadge show={s.demo} />
          <p className="stat-value">
            <span className="stat-num" data-value={s.value}>{s.value.toLocaleString('uz-UZ')}</span>{s.suffix}
          </p>
          <p className="stat-label">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

/** Akkordeon savol-javob */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const toggle = (e: SyntheticEvent<HTMLDetailsElement>) => {
    const d = e.currentTarget;
    const body = d.querySelector('.faq-a');
    if (d.open && body && window.matchMedia(MOTION_OK).matches) {
      gsap.from(body, { height: 0, opacity: 0, duration: .4, ease: 'power2.out', clearProps: 'all' });
    }
  };
  return (
    <div className="faq">
      {items.map(f => (
        <details key={f.q} className="faq-item" onToggle={toggle}>
          <summary><span>{f.q}</span><span className="faq-icon" aria-hidden="true" /></summary>
          <div className="faq-a"><p>{f.a}</p></div>
        </details>
      ))}
    </div>
  );
}

/** Boʻlimga kirishda yengil koʻrinish (bitta, bir martalik) */
export function useReveal<T extends HTMLElement = HTMLElement>(selector: string, deps: unknown[] = []) {
  const root = useRef<T>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.utils.toArray<HTMLElement>(selector).forEach(group => {
        gsap.from(group.children, {
          y: 36, opacity: 0, duration: .8, stagger: .08,
          scrollTrigger: { trigger: group, start: 'top 85%' },
        });
      });
    });
  }, { scope: root, dependencies: deps });
  return root;
}
