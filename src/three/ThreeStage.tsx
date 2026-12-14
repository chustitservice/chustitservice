import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { canUse3D } from './capability';
import type { SceneFactory, StageHandle } from './types';

/**
 * 3D sahna uchun universal "sahna" komponenti.
 *
 *   <ThreeStage load={() => import('./scenes/doppi')} revealed={introDone} handleRef={ref}>
 *     <DoppiEmblem />          ← zaxira: 3D yoʻq yoki hali yuklanmagan paytda koʻrinadi
 *   </ThreeStage>
 *
 * Ishlash tartibi:
 *  1. Darhol children (SVG) koʻrsatiladi — sahifa 3D'ni kutmaydi.
 *  2. Qurilma qodir boʻlsa (canUse3D), element ekranga yaqinlashganda va brauzer
 *     boʻsh paytda Three.js + sahna moduli yuklanadi (alohida chunk).
 *  3. `revealed` true boʻlganda canvas silliq paydo boʻladi, SVG soʻnadi.
 *  4. Xato yoki WebGL konteksti yoʻqolsa — jimgina SVG'ga qaytadi.
 */
type Props = {
  load: () => Promise<{ default: SceneFactory }>;
  children: ReactNode;
  className?: string;
  /** Canvas qachon koʻrsatilsin (masalan, SVG intro animatsiyasi tugagach). Standart: darhol */
  revealed?: boolean;
  /** Tashqaridan sahnani boshqarish uchun: handleRef.current?.set('scroll', p) */
  handleRef?: RefObject<StageHandle | null>;
  /** Sahna tayyor boʻlganda: 3D yuklanguncha toʻplangan holatni (masalan, scroll) uzatish uchun */
  onReady?: (handle: StageHandle) => void;
};

type State = 'off' | 'loading' | 'ready';

export function ThreeStage({ load, children, className, revealed = true, handleRef, onReady }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>('off');
  const mounted = useRef<(StageHandle & { dispose(): void }) | null>(null);
  const readyCb = useRef(onReady);
  readyCb.current = onReady;

  useEffect(() => {
    const host = wrap.current;
    if (!canUse3D() || !host) return;
    let cancelled = false;
    let idleId = 0;
    // Har mount uchun yangi canvas: avvalgi mount kontekstini forceContextLoss() bilan yopgan boʻladi,
    // oʻsha canvas'ni qayta ishlatsak (HMR, StrictMode) WebGL konteksti olinmaydi.
    let canvas: HTMLCanvasElement | null = null;
    const release = () => {
      mounted.current?.dispose();
      mounted.current = null;
      if (handleRef) handleRef.current = null;
      canvas?.remove();
      canvas = null;
    };

    const start = async () => {
      setState('loading');
      try {
        const [{ mountScene }, mod] = await Promise.all([import('./runtime'), load()]);
        if (cancelled) return;
        canvas = document.createElement('canvas');
        canvas.className = 'three-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        host.append(canvas);
        const m = await mountScene(canvas, mod.default, {
          // Kontekst yoʻqoldi: siklni toʻxtatib, resurslarni boʻshatamiz va SVG'ga qaytamiz
          onLost: () => { release(); setState('off'); },
        });
        if (cancelled) { m.dispose(); return; }
        mounted.current = m;
        if (handleRef) handleRef.current = m;
        readyCb.current?.(m);
        setState('ready');
      } catch (err) {
        console.warn('[3D] sahna yuklanmadi, SVG koʻrinishi qoldi:', err);
        release();
        if (!cancelled) setState('off');
      }
    };

    // Ekranga yaqinlashganda va brauzer boʻsh boʻlganda yuklaymiz
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idleId = ric(() => { if (!cancelled) void start(); }, { timeout: 1500 });
    }, { rootMargin: '300px' });
    io.observe(host);

    return () => {
      cancelled = true;
      io.disconnect();
      if (idleId) (window.cancelIdleCallback ?? window.clearTimeout)(idleId);
      release();
    };
  }, [load, handleRef]);

  const on = state === 'ready' && revealed;

  useEffect(() => { if (on) mounted.current?.set('reveal', 1); }, [on]);

  return (
    <div ref={wrap} className={`three-stage${className ? ' ' + className : ''}`} data-three={on ? 'on' : state}>
      {children}
    </div>
  );
}
