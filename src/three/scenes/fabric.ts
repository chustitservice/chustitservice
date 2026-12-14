import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { rng } from './embroidery';

/**
 * Protsedural normal map'lar — rasm fayllari yuklanmaydi, hammasi brauzerda chiziladi.
 * Balandlik xaritasidan (height) normal xaritasi hisoblanadi.
 */
function normalFromHeight(h: Float32Array, size: number, strength: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
    const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const len = Math.hypot(dx, dy, 1);
    const i = (y * size + x) * 4;
    img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
    img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
    img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  return tex;
}

/** Baxmal: mayda tolali shovqin + juda yengil toʻquv (tanda/arqoq) naqshi */
export function velvetNormal(size = 256) {
  const rand = rng(7);
  const raw = new Float32Array(size * size).map(() => rand());
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // 3×3 xiralashtirish — tola momigʻi
    let s = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += raw[((y + j + size) % size) * size + ((x + i + size) % size)];
    const weave = (((x >> 1) + (y >> 1)) & 1) * 0.35;
    h[y * size + x] = s / 9 + weave;
  }
  return normalFromHeight(h, size, 2.2);
}

/** Eshilgan ip: qiya chiziqlar — kordon (qalampir konturi) uchun */
export function twistNormal(size = 64) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    h[y * size + x] = Math.sin(((x + y) / size) * Math.PI * 2 * 3) * 0.5 + 0.5;
  }
  return normalFromHeight(h, size, 3);
}
