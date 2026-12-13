import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/** Sahifa modullari: lazy() va parda vaqtida oldindan yuklash uchun bir xil funksiya */
export const loaders = {
  '/xizmatlar': () => import('../pages/Services'),
  '/akademiya': () => import('../pages/Academy'),
  '/natijalar': () => import('../pages/Results'),
  '/jamoa': () => import('../pages/Team'),
  '/haqida': () => import('../pages/About'),
  '/aloqa': () => import('../pages/Contact'),
} as const;

export const notFoundLoader = () => import('../pages/NotFound');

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
