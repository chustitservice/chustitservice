import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { staticSiteContent, type SiteContent } from '../../shared/site';
import { SHOW_DEMO } from './demo';
import { DoppiMark } from '../components/motifs';

/**
 * Sayt kontenti admin paneldan (/api/content) olinadi.
 *
 * Sahifa ochiq turganda matn almashsa GSAP SplitText buziladi, shuning uchun kontent faqat
 * xavfsiz paytlarda yangilanadi:
 *  1) birinchi ochilishda — API javobi kutiladi (koʻpi bilan 6 s: server uygʻonishi yoki bazaga
 *     birinchi ulanish vaqt oladi), kesh faqat 60 s amal qiladi. Kech kelgan javob keshga yoziladi;
 *  2) har bir sahifaga oʻtishda — parda sahifani yopib turgan paytda (refresh()).
 */
const fallback = staticSiteContent(SHOW_DEMO);
const CACHE_KEY = 'cit_content_v2';
const CACHE_TTL = 60_000;
const FIRST_WAIT = 6000;

type Cached = { at: number; data: SiteContent };

function readCache(): Cached | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    return null;
  }
}
const writeCache = (data: SiteContent) => {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* joy yoʻq */ }
};

async function fetchContent(timeoutMs: number): Promise<SiteContent | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch('/api/content', { headers: { accept: 'application/json' }, cache: 'no-store', signal: ctrl.signal });
    if (r.status === 204) return fallback;
    if (!r.ok) return null;
    const data = (await r.json()) as SiteContent;
    return data?.company ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const Ctx = createContext<SiteContent>(fallback);
/** Yangi kontentni oladi va uni qoʻllaydigan funksiyani qaytaradi (sahifa almashadigan paytda chaqiriladi) */
type Refresh = () => Promise<() => void>;
const RefreshCtx = createContext<Refresh>(async () => () => {});
export const useContent = () => useContext(Ctx);
/** Parda ostida kontentni yangilash (sahifa oʻtishida chaqiriladi) */
export const useRefreshContent = () => useContext(RefreshCtx);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent | null>(() => {
    const c = readCache();
    return c && Date.now() - c.at < CACHE_TTL ? c.data : null;
  });
  const ready = useRef(content !== null);

  useEffect(() => {
    if (ready.current) return;
    let alive = true;
    const decide = (next: SiteContent) => {
      if (!alive || ready.current) return;
      ready.current = true;
      setContent(next);
    };
    // Javob kechiksa — eski kesh yoki statik kontent bilan ochamiz, lekin soʻrovni uzmaymiz:
    // kech kelgan javob keshga yoziladi va keyingi sahifa oʻtishida qoʻllanadi
    const timer = setTimeout(() => decide(readCache()?.data ?? fallback), FIRST_WAIT);
    fetchContent(30_000).then(data => {
      if (data) writeCache(data);
      clearTimeout(timer);
      decide(data ?? readCache()?.data ?? fallback);
    });
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  const refresh = useCallback<Refresh>(async () => {
    const data = await fetchContent(1200);
    if (!data) return () => {};
    writeCache(data);
    return () => setContent(prev => (prev && JSON.stringify(prev) === JSON.stringify(data) ? prev : data));
  }, []);

  if (!content) return <Splash />;
  return (
    <RefreshCtx.Provider value={refresh}>
      <Ctx.Provider value={content}>{children}</Ctx.Provider>
    </RefreshCtx.Provider>
  );
}

export function Splash() {
  return (
    <div className="splash" role="status" aria-label="Yuklanmoqda">
      <DoppiMark className="splash-mark" />
    </div>
  );
}
