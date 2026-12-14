import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { gsap, ScrollTrigger, MOTION_OK } from './gsap';
import { scrollTop, scrollToId } from './scroll';
import { preload } from './routes';
import { useRefreshContent } from './content';
import '../styles/trim.css';

// Parda teksturalari (Three.js'da pishirilgan kashta, src/three/bake/trim.ts) — birinchi oʻtishda ham tayyor tursin
const CURTAIN_TEXTURES = ['/textures/trim-ink.webp', '/textures/trim-ink-mask.webp', '/textures/doppi-mark.webp'];

type Go = (to: string) => void;
const Ctx = createContext<Go>(() => {});
export const useGo = () => useContext(Ctx);

const scrollToHash = (hash: string) => {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  if (id) setTimeout(() => scrollToId(id), 120);
};

/**
 * Sahifalar oʻrtasida oʻtish: doʻppi naqshli qora parda pastdan koʻtarilib sahifani yopadi,
 * shu vaqtda yangi sahifa yuklanadi, soʻng parda yuqoriga chiqib ketadi.
 */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const curtain = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const busy = useRef(false);
  const refreshContent = useRefreshContent();

  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    ric(() => CURTAIN_TEXTURES.forEach(src => { new Image().src = src; }));
  }, []);

  const go = useCallback<Go>(to => {
    const url = new URL(to, window.location.origin);
    if (busy.current) return;

    // Shu sahifaning oʻzi: faqat scroll
    if (url.pathname === location.pathname && url.search === location.search) {
      if (url.hash) scrollToHash(url.hash);
      else scrollTop(false);
      return;
    }

    const el = curtain.current;
    if (!el || !window.matchMedia(MOTION_OK).matches) {
      Promise.all([preload(url.pathname), refreshContent()]).then(([, apply]) => { apply(); navigate(to); });
      return;
    }

    busy.current = true;
    pending.current = true;
    // Parda yopiq turganda: sahifa kodi va eng yangi kontent
    const loaded = Promise.all([preload(url.pathname), refreshContent()]);
    gsap.timeline()
      .set(el, { display: 'grid', yPercent: 100 })
      .to(el, { yPercent: 0, duration: .55, ease: 'power3.inOut' })
      .fromTo(el.querySelector('.curtain-mark'), { scale: .4, rotation: -90, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .45, ease: 'back.out(1.8)' }, '-=.25')
      // Yangi kontent va yangi sahifa bitta renderda — eski sahifa yangi matn bilan qayta chizilmaydi
      .add(() => { loaded.then(([, apply]) => { apply(); navigate(to); }); });
  }, [location.pathname, location.search, navigate, refreshContent]);

  // Yangi sahifa render boʻlgach — tepaga qaytish va pardani olib tashlash
  useLayoutEffect(() => {
    if (!location.hash) scrollTop(true);
    const el = curtain.current;
    if (!pending.current || !el) {
      if (location.hash) scrollToHash(location.hash);
      return;
    }
    pending.current = false;
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      gsap.timeline({
        onComplete: () => {
          busy.current = false;
          gsap.set(el, { display: 'none' });
          if (location.hash) scrollToHash(location.hash);
        },
      })
        .to(el.querySelector('.curtain-mark'), { scale: .6, opacity: 0, duration: .25 })
        .to(el, { yPercent: -100, duration: .65, ease: 'power3.inOut' }, '<.05');
    });
  }, [location.pathname, location.search, location.hash]);

  return (
    <Ctx.Provider value={go}>
      {children}
      <div className="curtain" ref={curtain} aria-hidden="true">
        <div className="trim trim-ink curtain-edge curtain-edge-top" />
        <img className="curtain-mark" src="/textures/doppi-mark.webp" alt="" width={88} height={88} decoding="async" />
        <div className="trim trim-ink curtain-edge curtain-edge-bottom" />
      </div>
    </Ctx.Provider>
  );
}
