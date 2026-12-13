/**
 * Render (yoki istalgan Node hosting) uchun yagona server:
 *  - /api/*  → Hono API (kontent, forma, admin panel)
 *  - qolgani → dist/ dagi React build, SPA marshrutlari index.html ga qaytadi
 *
 * Ishga tushirish: npm run build && npm start
 */
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { secureHeaders } from 'hono/secure-headers';
import { createApp } from './app';
import type { Env } from './env';

const env = process.env as Env;
const port = Number(process.env.PORT) || 3000;
const root = './dist';

const app = new Hono();

app.use('*', secureHeaders({
  // CSP Google Maps, Google Fonts va Cloudinary bilan toʻqnashmasligi uchun oʻchirilgan
  contentSecurityPolicy: undefined,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: false,
  xFrameOptions: 'SAMEORIGIN',
  referrerPolicy: 'strict-origin-when-cross-origin',
}));
app.use('*', compress());

// API
app.route('/', createApp(env));
app.all('/api/*', c => c.json({ error: 'Topilmadi.' }, 404));

// Build qilingan fayllar: hash'li assets — bir yilga keshlanadi
app.use('/assets/*', serveStatic({
  root,
  onFound: (_p, c) => { c.header('Cache-Control', 'public, max-age=31536000, immutable'); },
}));
// Yoʻq asset — 404 (HTML qaytarilsa, eski tabdagi brauzer JS xatosiga uchraydi)
app.get('/assets/*', c => c.text('Topilmadi', 404));
app.use('*', serveStatic({
  root,
  onFound: (p, c) => { if (p.endsWith('.html')) c.header('Cache-Control', 'no-cache'); },
}));

// SPA: qolgan barcha sahifalar index.html (har doim yangisi)
app.get('*', serveStatic({
  path: `${root}/index.html`,
  onFound: (_p, c) => { c.header('Cache-Control', 'no-cache'); },
}));

serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, info => {
  console.log(`Chust IT Servis: http://localhost:${info.port}`);
  if (!env.MONGODB_URI) console.warn('[!] MONGODB_URI yoʻq — sayt statik kontent bilan, admin panel esa ishlamaydi.');
});
