import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { navLinks } from '../data/content';
import { useContent } from '../lib/content';
import { gsap, ScrollTrigger, useGSAP, MOTION_OK } from '../lib/gsap';
import { lockScroll } from '../lib/scroll';
import { DoppiMark } from './motifs';
import { TLink } from './TLink';

export function Nav() {
  const [open, setOpen] = useState(false);
  const { company } = useContent();
  const [hidden, setHidden] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  // Pastga scroll qilganda menyu yashiriladi, yuqoriga qaytganda chiqadi
  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: self => setHidden(self.direction === 1 && self.scroll() > 400),
    });
    return () => st.kill();
  }, []);

  useGSAP(() => {
    const el = menuRef.current;
    lockScroll(open);
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0 round 28px)' }, { clipPath: 'inset(0 0 0% 0 round 28px)', duration: .5, ease: 'power3.out' });
      gsap.from(el.querySelectorAll('.mm-item'), { y: 24, opacity: 0, stagger: .05, duration: .45, delay: .1 });
    });
    return () => mm.revert();
  }, { dependencies: [open] });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); burgerRef.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header className={`nav${hidden && !open ? ' is-hidden' : ''}`}>
        <TLink to="/" className="brand" aria-label={`${company.name} — bosh sahifa`}>
          <DoppiMark className="brand-mark" />
          <span>{company.name}</span>
        </TLink>
        <nav className="nav-links" aria-label="Asosiy menyu">
          {navLinks.map(l => (
            <TLink key={l.to} to={l.to} activeMatch>{l.label}</TLink>
          ))}
        </nav>
        <TLink to="/aloqa" className="btn btn-ink btn-small nav-cta" activeMatch>Bogʻlanish</TLink>
        <button
          ref={burgerRef}
          className="burger"
          aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(o => !o)}
        >
          <span /><span />
        </button>
      </header>
      {open && (
        <div className="mobile-menu" id="mobile-menu" ref={menuRef}>
          {navLinks.map(l => (
            <TLink key={l.to} to={l.to} className="mm-item" activeMatch>{l.label}</TLink>
          ))}
          <TLink to="/aloqa" className="mm-item" activeMatch>Aloqa</TLink>
          <a href={company.phoneHref} className="mm-item mobile-phone">{company.phone}</a>
        </div>
      )}
    </>
  );
}
