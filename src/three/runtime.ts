import { NeutralToneMapping, PerspectiveCamera, SRGBColorSpace, WebGLRenderer, type Material, type Object3D, type Texture } from 'three';
import type { SceneFactory, StageHandle, ThreeScene } from './types';

/**
 * 3D runtime: bu fayl va Three.js faqat dinamik import orqali yuklanadi,
 * asosiy bundle'ga kirmaydi.
 *
 * Mas'uliyatlar:
 *  - WebGLRenderer yaratish (pixel ratio cheklangan, shaffof fon, tone mapping);
 *  - kadr sikli: faqat canvas ekranda va tab faol boʻlganda aylanadi;
 *  - ResizeObserver bilan oʻlchamni kuzatish;
 *  - WebGL konteksti yoʻqolsa, onLost() orqali SVG zaxiraga qaytish;
 *  - dispose(): barcha geometriya, material, teksturalarni boʻshatish.
 */
export interface MountOptions {
  onLost?: () => void;
}

export interface Mounted extends StageHandle {
  dispose(): void;
}

export async function mountScene(canvas: HTMLCanvasElement, factory: SceneFactory, opts: MountOptions = {}): Promise<Mounted> {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping; // brend ranglari (shafran, kobalt) buzilmaydi
  renderer.setClearColor(0x000000, 0);

  let sc: ThreeScene;
  try {
    sc = await factory({ renderer, canvas, coarse });
  } catch (err) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw err;
  }

  // --- Oʻlcham ---
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    if (sc.resize) sc.resize(w, h);
    else if (sc.camera instanceof PerspectiveCamera) { sc.camera.aspect = w / h; sc.camera.updateProjectionMatrix(); }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // --- Koʻrsatkich (faqat sichqoncha/stilus; sensorli ekranda sahna oʻzi tebranadi) ---
  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  // --- Kadr sikli: koʻrinmasa toʻxtaydi ---
  let onScreen = true, raf = 0, last = performance.now(), time = 0, disposed = false;
  const frame = (now: number) => {
    raf = 0;
    if (disposed) return;
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now; time += delta;
    sc.update({ time, delta, pointer });
    renderer.render(sc.scene, sc.camera);
    schedule();
  };
  const schedule = () => {
    if (!raf && onScreen && !document.hidden && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; schedule(); });
  io.observe(canvas);
  const onVisibility = () => schedule();
  document.addEventListener('visibilitychange', onVisibility);

  // --- Kontekst yoʻqolishi (GPU drayveri qayta ishga tushdi, xotira yetmadi va h.k.) ---
  const onLost = (e: Event) => { e.preventDefault(); opts.onLost?.(); };
  canvas.addEventListener('webglcontextlost', onLost);

  schedule();

  return {
    set: (key, value) => sc.set?.(key, value),
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      sc.dispose?.();
      disposeTree(sc.scene);
      renderer.dispose();
      renderer.forceContextLoss(); // StrictMode'da qayta mount boʻlganda kontekstlar toʻplanib qolmasin
    },
  };
}

/** Sahna daraxtidagi barcha GPU resurslarini boʻshatadi */
export function disposeTree(root: Object3D) {
  const textures = new Set<Texture>();
  root.traverse(obj => {
    const o = obj as Object3D & { geometry?: { dispose(): void }; material?: Material | Material[]; isInstancedMesh?: boolean; dispose?(): void };
    o.geometry?.dispose();
    if (o.isInstancedMesh) o.dispose?.(); // instance matritsalari buferi
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const v of Object.values(m)) if (v && (v as Texture).isTexture) textures.add(v as Texture);
      m.dispose();
    }
  });
  const env = (root as Object3D & { environment?: Texture | null }).environment;
  if (env) textures.add(env);
  textures.forEach(t => t.dispose());
}
