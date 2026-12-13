import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { staticSiteContent, type SiteContent } from '../../shared/site';
import { SHOW_DEMO } from './demo';
import { DoppiMark } from '../components/motifs';

/**
 * Sayt kontenti admin paneldan (/api/content) olinadi.
 * Sahifa ochilgandan keyin matn almashmasligi uchun (GSAP SplitText buziladi) kontent
 * bitta marta, render boshlanishidan oldin aniqlanadi:
 *  - sessiyada kesh boʻlsa — darhol shu bilan;
 *  - aks holda API javobini koʻpi bilan 1.5 soniya kutamiz, kelmasa statik zaxira bilan.
 * Kechikib kelgan javob keyingi sahifa ochilishi uchun keshga yoziladi.
 */
const fallback = staticSiteContent(SHOW_DEMO);
const CACHE_KEY = 'cit_content_v1';
const WAIT_MS = 1500;

function readCache(): SiteContent | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as SiteContent) : null;
  } catch {
    return null;
  }
}
const writeCache = (c: SiteContent) => { try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* joy yoʻq */ } };

const Ctx = createContext<SiteContent>(fallback);
export const useContent = () => useContext(Ctx);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent | null>(() => readCache());

  useEffect(() => {
    let decided = content !== null;
    const timer = setTimeout(() => {
      if (!decided) { decided = true; setContent(fallback); }
    }, WAIT_MS);

    fetch('/api/content', { headers: { accept: 'application/json' } })
      .then(r => (r.status === 204 ? null : r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: SiteContent | null) => {
        const next = data?.company ? data : fallback;
        writeCache(next);
        if (!decided) { decided = true; setContent(next); }
      })
      .catch(() => {
        if (!decided) { decided = true; setContent(fallback); }
      })
      .finally(() => clearTimeout(timer));

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!content) return <Splash />;
  return <Ctx.Provider value={content}>{children}</Ctx.Provider>;
}

export function Splash() {
  return (
    <div className="splash" role="status" aria-label="Yuklanmoqda">
      <DoppiMark className="splash-mark" />
    </div>
  );
}
