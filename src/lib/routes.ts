import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * Yangi deploy'dan keyin eski tabda qolgan foydalanuvchi oʻchirilgan chunk'ni soʻrashi mumkin —
 * bunday holda sahifani bir marta qayta yuklaymiz.
 */
export function reloadOnStaleChunk<T>(load: () => Promise<T>) {
  return () => load().then(m => { sessionStorage.removeItem('cit_chunk_reload'); return m; }).catch(err => {
    if (!sessionStorage.getItem('cit_chunk_reload')) {
      sessionStorage.setItem('cit_chunk_reload', '1');
      location.reload();
    }
    throw err;
  });
}

/** Sahifa modullari: lazy() va parda vaqtida oldindan yuklash uchun bir xil funksiya */
export const loaders = {
  '/xizmatlar': reloadOnStaleChunk(() => import('../pages/Services')),
  '/akademiya': reloadOnStaleChunk(() => import('../pages/Academy')),
  '/natijalar': reloadOnStaleChunk(() => import('../pages/Results')),
  '/jamoa': reloadOnStaleChunk(() => import('../pages/Team')),
  '/haqida': reloadOnStaleChunk(() => import('../pages/About')),
  '/aloqa': reloadOnStaleChunk(() => import('../pages/Contact')),
  '/sertifikat': reloadOnStaleChunk(() => import('../pages/Verify')),
  '/hamkorlik': reloadOnStaleChunk(() => import('../pages/Partnership')),
} as const;

export const notFoundLoader = reloadOnStaleChunk(() => import('../pages/NotFound'));

export const pages = Object.fromEntries(
  Object.entries(loaders).map(([path, load]) => [path, lazy(load)]),
) as unknown as Record<keyof typeof loaders, LazyExoticComponent<ComponentType>>;

export const NotFound = lazy(notFoundLoader);

export function preload(path: string) {
  const load = loaders[path as keyof typeof loaders];
  return load ? load().then(() => undefined) : Promise.resolve();
}

/** Brauzer boʻsh paytida barcha sahifalarni oldindan yuklab qoʻyadi */
export function preloadAll() {
  const run = () => Object.values(loaders).forEach(l => l());
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2500);
}
