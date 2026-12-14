/**
 * Sertifikatni eksport qilish:
 *  - PDF: brauzerning chop etish oynasi (A4 albom, chekkasiz) — "PDF sifatida saqlash" vektor sifatida saqlaydi;
 *  - PNG: SVG ga shriftlar base64 holida joylanadi va 2× oʻlchamda canvas'ga chiziladi.
 */
import { CERT_H, CERT_W } from './CertificateSVG';

const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Unbounded:wght@600;700;800&display=block';

/** SVG elementlarini mustaqil (tashqi CSS'siz) matnga aylantirish */
function serialize(svg: SVGSVGElement, extraStyle = '') {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(CERT_W));
  clone.setAttribute('height', String(CERT_H));
  clone.removeAttribute('class');
  if (extraStyle) {
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = extraStyle;
    clone.insertBefore(style, clone.firstChild);
  }
  return new XMLSerializer().serializeToString(clone);
}

let fontCache: Promise<string> | null = null;
/** Google Fonts CSS'idagi barcha woff2 fayllarni data: URL ga aylantiradi */
function embeddedFonts() {
  fontCache ??= (async () => {
    const full = await fetch(FONTS_CSS).then(r => r.text());
    // Faqat lotin toʻplamlari (oʻ, gʻ, ʼ — latin-ext): kirill va vyetnam shriftlari kerak emas
    const blocks = full.split(/(?=\/\*\s*[\w-]+\s*\*\/)/);
    const css = blocks.filter(b => /^\/\*\s*latin(-ext)?\s*\*\//.test(b)).join('\n') || full;
    const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))];
    const data = await Promise.all(urls.map(async u => {
      const buf = await fetch(u).then(r => r.arrayBuffer());
      let bin = '';
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return [u, `data:font/woff2;base64,${btoa(bin)}`] as const;
    }));
    return data.reduce((acc, [u, d]) => acc.split(u).join(d), css);
  })().catch(err => { fontCache = null; throw err; });
  return fontCache;
}

const safeName = (s: string) => s.replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/_+/g, '_').slice(0, 60) || 'sertifikat';

/** PNG (2× — 2246×1588 px) yuklab olish */
export async function downloadPng(svg: SVGSVGElement, fileName: string, scale = 2) {
  const fonts = await embeddedFonts().catch(() => '');
  const markup = serialize(svg, fonts);
  const img = new Image();
  img.decoding = 'async';
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('SVG chizilmadi')); img.src = url; });
    // Shriftlar rasmning ichida yuklanishi uchun bir lahza
    await new Promise(r => setTimeout(r, 120));
    const canvas = document.createElement('canvas');
    canvas.width = CERT_W * scale;
    canvas.height = CERT_H * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('PNG yaratilmadi');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${safeName(fileName)}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Bir yoki bir nechta sertifikatni chop etish / PDF qilish (har biri alohida A4 sahifa) */
export async function printCertificates(svgs: SVGSVGElement[], title = 'Sertifikat') {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${title.replace(/</g, '')}</title>
<link rel="stylesheet" href="${FONTS_CSS}">
<style>
  @page { size: A4 landscape; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .page { width: 297mm; height: 210mm; page-break-after: always; break-after: page; overflow: hidden; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .page svg { width: 297mm; height: 210mm; display: block; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
</style></head><body>${svgs.map(s => `<div class="page">${serialize(s)}</div>`).join('')}</body></html>`);
  doc.close();
  const win = frame.contentWindow!;
  await new Promise<void>(res => (doc.readyState === 'complete' ? res() : win.addEventListener('load', () => res(), { once: true })));
  // Yashirin iframe'da brauzer shriftlarni oʻzi yuklamaydi — kerakli vaznlarni majburan yuklaymiz
  const sample = 'SERTIFIKAT Aa Oʻoʻ Gʻgʻ ʼ 0123456789 —·№';
  await Promise.all(
    ['600', '700', '800'].map(w => doc.fonts.load(`${w} 20px Unbounded`, sample))
      .concat(['400', '500', '600', '700'].map(w => doc.fonts.load(`${w} 20px Onest`, sample))),
  ).catch(() => {});
  await doc.fonts?.ready;
  await new Promise(r => setTimeout(r, 150));
  win.focus();
  win.print();
  // Chop etish oynasi yopilgach (yoki darhol, ba'zi brauzerlarda) tozalash
  setTimeout(() => frame.remove(), 60_000);
  win.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 500), { once: true });
}
