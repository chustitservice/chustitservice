import type { Demo } from '../data/content';

/** Namuna maʼlumot faqat dev rejimida koʻrinadi */
export const SHOW_DEMO = import.meta.env.DEV;

export function visible<T extends Demo>(items: T[]): T[] {
  return SHOW_DEMO ? items : items.filter(i => !i.demo);
}
