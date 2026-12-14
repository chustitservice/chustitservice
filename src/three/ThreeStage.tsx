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
};

type State = 'off' | 'loading' | 'ready';

export function ThreeStage({ load, children, className, revealed = true, handleRef }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<State>('off');
  const mounted = useRef<(StageHandle & { dispose(): void }) | null>(null);

  useEffect(() => {
    if (!canUse3D() || !wrap.current || !canvas.current) return;
    let cancelled = false;
    let idleId = 0;

    const start = async () => {
      setState('loading');
      try {
        const [{ mountScene }, mod] = await Promise.all([import('./runtime'), load()]);
        if (cancelled || !canvas.current) return;
        const m = await mountScene(canvas.current, mod.default, {
          // Kontekst yoʻqoldi: siklni toʻxtatib, resurslarni boʻshatamiz va SVG'ga qaytamiz
          onLost: () => {
            mounted.current?.dispose();
            mounted.current = null;
            if (handleRef) handleRef.current = null;
            setState('off');
          },
        });
        if (cancelled) { m.dispose(); return; }
        mounted.current = m;
        if (handleRef) handleRef.current = m;
        setState('ready');
      } catch (err) {
        console.warn('[3D] sahna yuklanmadi, SVG koʻrinishi qoldi:', err);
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
    io.observe(wrap.current);

    return () => {
      cancelled = true;
      io.disconnect();
      if (idleId) (window.cancelIdleCallback ?? window.clearTimeout)(idleId);
      mounted.current?.dispose();
      mounted.current = null;
      if (handleRef) handleRef.current = null;
    };
  }, [load, handleRef]);

  const on = state === 'ready' && revealed;

  useEffect(() => { if (on) mounted.current?.set('reveal', 1); }, [on]);

  return (
    <div ref={wrap} className={`three-stage${className ? ' ' + className : ''}`} data-three={on ? 'on' : state}>
      {children}
      <canvas ref={canvas} className="three-canvas" aria-hidden="true" />
    </div>
  );
}
