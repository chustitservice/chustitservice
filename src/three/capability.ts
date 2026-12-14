/**
 * Qurilma 3D sahnani koʻtara oladimi? Natija bir marta hisoblanadi.
 *
 * 3D oʻchiriladi, agar:
 *  - foydalanuvchi harakatni kamaytirishni soʻragan boʻlsa (prefers-reduced-motion);
 *  - trafikni tejash rejimi yoqilgan boʻlsa (Save-Data);
 *  - qurilma kuchsiz boʻlsa (< 4 GB xotira yoki < 4 yadro);
 *  - WebGL2 mavjud boʻlmasa.
 * Bu holatlarda SVG zaxira koʻrinishi qoladi — sayt hech narsa yoʻqotmaydi.
 *
 * Sinash uchun URL orqali majburlash mumkin: ?3d=0 (oʻchirish) yoki ?3d=1 (yoqish).
 */
let cached: boolean | null = null;

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

export function canUse3D(): boolean {
  if (cached !== null) return cached;
  if (typeof window === 'undefined') return (cached = false);

  const force = new URLSearchParams(location.search).get('3d');
  if (force === '0') return (cached = false);

  const nav = navigator as NavigatorHints;
  const weak =
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    nav.connection?.saveData === true ||
    (nav.deviceMemory !== undefined && nav.deviceMemory < 4) ||
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4);
  if (weak && force !== '1') return (cached = false);

  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return (cached = false);
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // sinov kontekstini darhol boʻshatamiz
  } catch {
    return (cached = false);
  }
  return (cached = true);
}
