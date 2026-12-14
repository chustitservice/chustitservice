import type { Camera, Scene, WebGLRenderer } from 'three';

/**
 * Har bir 3D sahna shu shartnomaga amal qiladi. Renderer, kadr sikli, oʻlcham,
 * koʻrinmaganda pauza va tozalash — runtime.ts ning ishi; sahna faqat
 * obyektlarni quradi va har kadrda ularni yangilaydi.
 */
export interface SceneContext {
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  /** Sensorli qurilma (sichqoncha yoʻq) — sahna yengilroq ishlashi mumkin */
  coarse: boolean;
}

export interface FrameInfo {
  /** Sahna boshlanganidan beri soniyalar */
  time: number;
  /** Oldingi kadrdan beri soniyalar (maks. 0.1) */
  delta: number;
  /** Koʻrsatkich holati, ekran markaziga nisbatan −1…1 (sensorli qurilmada 0) */
  pointer: { x: number; y: number };
}

export interface ThreeScene {
  scene: Scene;
  camera: Camera;
  update(frame: FrameInfo): void;
  /** Canvas oʻlchami oʻzgarganda (CSS piksellarda). Berilmasa, runtime kamera aspect'ini oʻzi moslaydi */
  resize?(width: number, height: number): void;
  /** Tashqaridan boshqarish: masalan set('scroll', 0.4), set('reveal', 1) */
  set?(key: string, value: number): void;
  dispose?(): void;
}

export type SceneFactory = (ctx: SceneContext) => ThreeScene | Promise<ThreeScene>;

/** React komponentiga qaytariladigan boshqaruv dastagi */
export interface StageHandle {
  set(key: string, value: number): void;
}
