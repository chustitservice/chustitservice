import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

/**
 * Dev serverda /api/* — productiondagi Vercel funksiyasi bilan bir xil Hono ilovasi.
 * USE_MEMORY_DB=1 boʻlsa, sinov uchun xotiradagi MongoDB ishga tushadi (maʼlumotlar qayta ishga tushirganda oʻchadi).
 */
let memUri: Promise<string> | null = null;

function api(env: Record<string, string>): Plugin {
  let appPromise: Promise<{ fetch: (r: Request) => Response | Promise<Response> }> | null = null;

  const getApp = () => (appPromise ??= (async () => {
    const e: Record<string, string> = { ...env, NODE_ENV: 'development' };
    if (e.USE_MEMORY_DB === '1' && !e.MONGODB_URI) {
      // Windows ARM64 uchun MongoDB binari yoʻq — x64 emulyatsiyasidan foydalanamiz
      memUri ??= import('mongodb-memory-server').then(async ({ MongoMemoryServer }) => {
        const arm = process.platform === 'win32' && process.arch === 'arm64';
        const mem = await MongoMemoryServer.create(arm ? { binary: { arch: 'x64' } } : {});
        console.log('\n  [api] Xotiradagi MongoDB ishga tushdi (sinov rejimi)\n');
        return mem.getUri();
      });
      memUri.catch(() => { memUri = null; appPromise = null; });
      e.MONGODB_URI = await memUri;
    }
    const { createApp } = await server!.ssrLoadModule('/server/app.ts');
    return createApp(e);
  })());

  let server: import('vite').ViteDevServer | null = null;

  return {
    name: 'chust-api',
    configureServer(s) {
      server = s;
      // Server kodi oʻzgarsa ilovani qayta yuklaymiz
      s.watcher.on('change', file => { if (/[\\/](server|shared)[\\/]/.test(file)) appPromise = null; });
      s.middlewares.use('/api', async (req, res) => {
        try {
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
          headers.set('x-forwarded-for', req.socket.remoteAddress ?? 'local');
          const request = new Request(`http://localhost/api${req.url}`, {
            method: req.method,
            headers,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
          });
          const app = await getApp();
          const response = await app.fetch(request);
          res.statusCode = response.status;
          response.headers.forEach((v: string, k: string) => { if (k !== 'set-cookie') res.setHeader(k, v); });
          const cookies = response.headers.getSetCookie?.() ?? [];
          if (cookies.length) res.setHeader('set-cookie', cookies);
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          console.error('[api]', err);
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: 'Dev server xatosi' }));
        }
      });
    },
  };
}

/**
 * Faqat dev server: Three.js'da "pishirilgan" teksturalarni public/textures/ ga yozadi
 * (src/three/bake/trim.ts → bakeAll()). Production build'ga kirmaydi.
 */
function bake(): Plugin {
  return {
    name: 'chust-bake',
    apply: 'serve',
    configureServer(s) {
      s.middlewares.use('/__bake', async (req, res) => {
        const name = new URL(req.url ?? '', 'http://localhost').searchParams.get('name') ?? '';
        if (req.method !== 'POST' || !/^[a-z0-9-]+\.webp$/.test(name)) { res.statusCode = 400; res.end('POST ?name=fayl.webp'); return; }
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const dir = resolve(s.config.root, 'public/textures');
        await mkdir(dir, { recursive: true });
        await writeFile(resolve(dir, name), Buffer.concat(chunks));
        res.end('ok');
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // '' prefiksi — VITE_ boʻlmagan oʻzgaruvchilarni ham oʻqiydi (faqat serverda qoladi)
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), api(env), bake()],
    server: { port: 5173 },
  };
});
