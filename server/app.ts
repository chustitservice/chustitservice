import { Hono, type Context, type Next } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { ObjectId, type Db, type Filter, type Document } from 'mongodb';
import type { Env } from './env';
import { isProd } from './env';
import { getDb, hasDb } from './db';
import { hashPassword, passwordProblem, signSession, verifyPassword, verifySession, type Session } from './auth';
import { destroyAsset, hasCloudinary, isOurAsset, uploadSignature } from './cloudinary';
import { handleLead } from './lead';
import { createCertificates, getCertificate, listCertificates, updateCertificate, verifyCertificate } from './certificates';
import { createStudents, deleteStudent, getStudent, listStudents, searchStudents, updateStudent } from './students';
import { collections, getCollection, LEAD_STATUSES, ROLES, sanitizeItem, settingsFields, SERVICE_LABELS, type Role } from '../shared/schema';
import { buildSiteContent, defaultCollections, defaultSettings } from '../shared/site';

type Vars = { session: Session; db: Db };
type C = Context<{ Variables: Vars }>;

const COOKIE = 'cit_session';
const oid = (id: string) => (ObjectId.isValid(id) ? new ObjectId(id) : null);
const now = () => new Date();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const readJson = async (c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, any>> => ((await c.req.json().catch(() => ({}))) ?? {}) as Record<string, any>;
const param = (c: { req: { param: (k: string) => string | undefined } }, k: string) => c.req.param(k) ?? '';

// Login urinishlari: IP boʻyicha (xotirada) + foydalanuvchi boʻyicha (bazada)
const loginHits = new Map<string, number[]>();
function tooManyLogins(ip: string) {
  const t = Date.now();
  const list = (loginHits.get(ip) ?? []).filter(x => t - x < 15 * 60_000);
  list.push(t);
  loginHits.set(ip, list);
  return list.length > 20;
}

// Sertifikat tekshiruvi: kodni tanlab topishga urinishlarni cheklash
const verifyHits = new Map<string, number[]>();
function tooManyVerifies(ip: string) {
  const t = Date.now();
  const list = (verifyHits.get(ip) ?? []).filter(x => t - x < 10 * 60_000);
  list.push(t);
  verifyHits.set(ip, list);
  if (verifyHits.size > 5000) verifyHits.clear();
  return list.length > 60;
}

export function createApp(env: Env) {
  const app = new Hono<{ Variables: Vars }>().basePath('/api');
  const secret = env.SESSION_SECRET ?? '';

  app.onError((err, c) => {
    console.error('[api]', err);
    return c.json({ error: 'Serverda xatolik yuz berdi.' }, 500);
  });

  const ip = (c: C) => (c.req.header('x-forwarded-for') ?? 'local').split(',')[0].trim();

  async function log(c: C, action: string, target: string, detail?: string) {
    const s = c.get('session');
    await c.get('db').collection('activity').insertOne({ at: now(), uid: s.uid, name: s.name, action, target, detail }).catch(() => {});
  }

  /* ---------------- Ommaviy ---------------- */

  // Render health check
  app.get('/health', c => c.json({ ok: true }));

  // Server xotirasidagi kesh: admin paneldagi har qanday oʻzgarish uni darhol tozalaydi
  let contentCache: { at: number; body: unknown } | null = null;
  const CONTENT_TTL = 15_000;

  app.get('/content', async c => {
    c.header('Cache-Control', 'no-cache');
    // 204 — baza yoʻq yoki hali kontent yuklanmagan: sayt oʻzidagi statik kontentdan foydalanadi
    if (!hasDb(env)) return c.body(null, 204);
    if (contentCache && Date.now() - contentCache.at < CONTENT_TTL) {
      return contentCache.body === null ? c.body(null, 204) : c.json(contentCache.body as object);
    }
    const db = await getDb(env);
    // Bitta soʻrov bilan barcha elementlar (eʼlon qilinmaganlari ham — qaysi boʻlim bazada borligini bilish uchun)
    const [settingsDoc, items] = await Promise.all([
      db.collection('settings').findOne({ _id: 'site' as unknown as ObjectId }),
      db.collection('items').find({}, { projection: { collection: 1, published: 1, data: 1, order: 1 } }).sort({ order: 1 }).toArray(),
    ]);
    if (!settingsDoc && items.length === 0) {
      contentCache = { at: Date.now(), body: null };
      return c.body(null, 204);
    }
    const present = new Set(items.map(it => it.collection as string));
    const grouped: Record<string, Record<string, unknown>[]> = {};
    for (const it of items) if (it.published) (grouped[it.collection] ??= []).push({ id: String(it._id), ...it.data });
    // Bazada hali umuman boʻlmagan boʻlimlar uchun statik zaxira
    for (const def of collections) {
      if (!present.has(def.key)) grouped[def.key] = (defaultCollections[def.key] ?? []).filter(i => !i.demo);
    }
    const body = buildSiteContent((settingsDoc?.values ?? {}) as Record<string, string>, grouped);
    contentCache = { at: Date.now(), body };
    return c.json(body);
  });

  app.post('/lead', c => handleLead(c.req.raw, env));

  // Sertifikat haqiqiyligini tekshirish: /certificates/AJTC-35QC yoki /certificates/CIT-26T-0001?k=AJTC-35QC
  app.get('/certificates/:id', async c => {
    if (!hasDb(env)) return c.json({ error: 'Tekshiruv vaqtincha ishlamayapti.' }, 503);
    if (tooManyVerifies(ip(c as unknown as C))) return c.json({ error: 'Juda koʻp urinish. Birozdan soʻng qayta urinib koʻring.' }, 429);
    c.header('Cache-Control', 'no-store');
    const cert = await verifyCertificate(await getDb(env), param(c, 'id'), c.req.query('k') ?? '');
    if (!cert) return c.json({ error: 'Bunday ID bilan sertifikat topilmadi.' }, 404);
    return c.json({ certificate: cert });
  });

  /* ---------------- Himoya ---------------- */

  // CSRF: oʻzgartiruvchi soʻrovlar faqat admin paneldan kelgan maxsus sarlavha bilan
  const csrf = async (c: C, next: Next) => {
    if (c.req.method !== 'GET' && c.req.header('x-cit-admin') !== '1') return c.json({ error: 'Ruxsat etilmagan soʻrov.' }, 403);
    await next();
  };

  const needConfig = async (c: C, next: Next) => {
    if (!hasDb(env)) return c.json({ error: 'MONGODB_URI sozlanmagan.', code: 'no_db' }, 503);
    if (secret.length < 32) return c.json({ error: 'SESSION_SECRET kamida 32 belgidan iborat boʻlishi kerak.', code: 'no_secret' }, 503);
    c.set('db', await getDb(env));
    await next();
  };

  const auth = async (c: C, next: Next) => {
    const s = verifySession(getCookie(c, COOKIE), secret);
    if (!s) return c.json({ error: 'Tizimga qayta kiring.', code: 'auth' }, 401);
    const user = await c.get('db').collection('users').findOne({ _id: oid(s.uid) ?? undefined });
    if (!user || user.disabled || (user.sessionVersion ?? 0) !== s.v) {
      deleteCookie(c, COOKIE, { path: '/api' });
      return c.json({ error: 'Tizimga qayta kiring.', code: 'auth' }, 401);
    }
    c.set('session', { ...s, role: user.role as Role, name: user.name });
    await next();
  };

  const adminOnly = async (c: C, next: Next) => {
    if (c.get('session').role !== 'admin') return c.json({ error: 'Bu amal faqat administrator uchun.' }, 403);
    await next();
  };

  const setSession = (c: C, user: Document) => {
    const token = signSession({ uid: String(user._id), role: user.role, name: user.name, v: user.sessionVersion ?? 0 }, secret);
    setCookie(c, COOKIE, token, { httpOnly: true, secure: isProd(env), sameSite: 'Strict', path: '/api', maxAge: 12 * 3600 });
  };

  const publicUser = (u: Document) => ({ id: String(u._id), email: u.email, name: u.name, role: u.role, disabled: !!u.disabled, lastLoginAt: u.lastLoginAt ?? null, createdAt: u.createdAt });

  /* ---------------- Kirish ---------------- */

  app.use('/auth/*', csrf, needConfig);

  app.post('/auth/login', async c => {
    if (tooManyLogins(ip(c))) return c.json({ error: 'Juda koʻp urinish. 15 daqiqadan soʻng qayta urinib koʻring.' }, 429);
    const body = await readJson(c);
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!email || !password) return c.json({ error: 'Email va parolni kiriting.' }, 422);

    const users = c.get('db').collection('users');
    let user = await users.findOne({ email });

    // Birinchi ishga tushirish: hali foydalanuvchi yoʻq — .env dagi ADMIN_EMAIL/ADMIN_PASSWORD bilan administrator yaratiladi
    if (!user && (await users.countDocuments()) === 0 && env.ADMIN_EMAIL && env.ADMIN_PASSWORD
      && email === env.ADMIN_EMAIL.toLowerCase() && password === env.ADMIN_PASSWORD) {
      const doc = { email, name: 'Administrator', role: 'admin', passwordHash: await hashPassword(password), sessionVersion: 0, createdAt: now() };
      const r = await users.insertOne(doc);
      user = { _id: r.insertedId, ...doc };
    }

    const fail = () => c.json({ error: 'Email yoki parol notoʻgʻri.' }, 401);
    if (!user || user.disabled) return fail();
    if (user.lockUntil && user.lockUntil > now()) return c.json({ error: 'Hisob vaqtincha bloklangan. 15 daqiqadan soʻng urinib koʻring.' }, 423);
    if (!(await verifyPassword(password, user.passwordHash))) {
      const failed = (user.failed ?? 0) + 1;
      await users.updateOne({ _id: user._id }, { $set: failed >= 5 ? { failed: 0, lockUntil: new Date(Date.now() + 15 * 60_000) } : { failed } });
      return fail();
    }
    await users.updateOne({ _id: user._id }, { $set: { failed: 0, lockUntil: null, lastLoginAt: now() } });
    setSession(c, user);
    return c.json({ user: publicUser(user) });
  });

  app.post('/auth/logout', c => {
    deleteCookie(c, COOKIE, { path: '/api' });
    return c.json({ ok: true });
  });

  app.get('/auth/me', auth, async c => {
    const user = await c.get('db').collection('users').findOne({ _id: new ObjectId(c.get('session').uid) });
    return c.json({ user: publicUser(user!) });
  });

  app.post('/auth/password', auth, async c => {
    const { current, next: pw } = await readJson(c);
    const users = c.get('db').collection('users');
    const user = await users.findOne({ _id: new ObjectId(c.get('session').uid) });
    if (!user || !(await verifyPassword(String(current ?? ''), user.passwordHash))) return c.json({ error: 'Joriy parol notoʻgʻri.' }, 422);
    const problem = passwordProblem(String(pw ?? ''));
    if (problem) return c.json({ error: problem }, 422);
    const v = (user.sessionVersion ?? 0) + 1;
    await users.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(pw), sessionVersion: v } });
    setSession(c, { ...user, sessionVersion: v });
    await log(c, 'Parolni oʻzgartirdi', 'Profil');
    return c.json({ ok: true });
  });

  /* ---------------- Admin ---------------- */

  app.use('/admin/*', csrf, needConfig, auth, async (c, next) => {
    await next();
    if (c.req.method !== 'GET') contentCache = null;
  });

  app.get('/admin/status', async c => {
    const db = c.get('db');
    const [items, settings, newLeads] = await Promise.all([
      db.collection('items').countDocuments(),
      db.collection('settings').countDocuments(),
      db.collection('leads').countDocuments({ status: 'new' }),
    ]);
    return c.json({
      seeded: items > 0 || settings > 0,
      newLeads,
      services: { db: true, cloudinary: hasCloudinary(env), telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) },
    });
  });

  // Statik fayldagi kontentni bazaga birinchi marta yuklash
  app.post('/admin/seed', adminOnly, async c => {
    const db = c.get('db');
    if ((await db.collection('items').countDocuments()) > 0) return c.json({ error: 'Kontent allaqachon yuklangan.' }, 409);
    const docs = Object.entries(defaultCollections).flatMap(([key, arr]) =>
      arr.map((item, i) => {
        const { demo, ...data } = item;
        return { collection: key, order: i, published: !demo, data, createdAt: now(), updatedAt: now(), updatedBy: c.get('session').name };
      }),
    );
    if (docs.length) await db.collection('items').insertMany(docs);
    await db.collection('settings').updateOne({ _id: 'site' as unknown as ObjectId }, { $setOnInsert: { values: defaultSettings, updatedAt: now() } }, { upsert: true });
    await log(c, 'Boshlangʻich kontentni yukladi', 'Kontent', `${docs.length} ta element`);
    return c.json({ ok: true, count: docs.length });
  });

  /* Sozlamalar */
  app.get('/admin/settings', async c => {
    const doc = await c.get('db').collection('settings').findOne({ _id: 'site' as unknown as ObjectId });
    return c.json({ values: { ...defaultSettings, ...(doc?.values ?? {}) }, updatedAt: doc?.updatedAt ?? null });
  });

  app.put('/admin/settings', async c => {
    const body = await readJson(c);
    const def = { fields: settingsFields.flatMap(s => s.fields) };
    const r = sanitizeItem(def, body.values ?? {});
    if (!r.ok) return c.json({ error: r.error }, 422);
    await c.get('db').collection('settings').updateOne({ _id: 'site' as unknown as ObjectId }, { $set: { values: r.value, updatedAt: now(), updatedBy: c.get('session').name } }, { upsert: true });
    await log(c, 'Sozlamalarni yangiladi', 'Sozlamalar');
    return c.json({ ok: true });
  });

  /* Kolleksiyalar */
  const withDef = async (c: C, next: Next) => {
    if (!getCollection(param(c, 'col'))) return c.json({ error: 'Bunday boʻlim yoʻq.' }, 404);
    await next();
  };

  app.get('/admin/items/:col', withDef, async c => {
    const col = param(c, 'col');
    const docs = await c.get('db').collection('items').find({ collection: col }).sort({ order: 1 }).toArray();
    return c.json({ items: docs.map(d => ({ id: String(d._id), published: d.published, data: d.data, updatedAt: d.updatedAt, updatedBy: d.updatedBy })) });
  });

  app.post('/admin/items/:col', withDef, async c => {
    const def = getCollection(param(c, 'col'))!;
    if (def.fixed) return c.json({ error: `"${def.title}" boʻlimiga element qoʻshib boʻlmaydi.` }, 400);
    const body = await readJson(c);
    const r = sanitizeItem(def, body.data ?? {});
    if (!r.ok) return c.json({ error: r.error }, 422);
    const items = c.get('db').collection('items');
    const last = await items.find({ collection: def.key }).sort({ order: -1 }).limit(1).next();
    const doc = { collection: def.key, order: (last?.order ?? -1) + 1, published: body.published !== false, data: r.value, createdAt: now(), updatedAt: now(), updatedBy: c.get('session').name };
    const ins = await items.insertOne(doc);
    await log(c, 'Qoʻshdi', def.title, String(r.value[def.titleField] ?? ''));
    return c.json({ id: String(ins.insertedId) });
  });

  app.put('/admin/items/:col/:id', withDef, async c => {
    const def = getCollection(param(c, 'col'))!;
    const id = oid(param(c, 'id'));
    if (!id) return c.json({ error: 'Element topilmadi.' }, 404);
    const body = await readJson(c);
    const items = c.get('db').collection('items');
    const existing = await items.findOne({ _id: id, collection: def.key });
    if (!existing) return c.json({ error: 'Element topilmadi.' }, 404);
    const set: Document = { updatedAt: now(), updatedBy: c.get('session').name };
    if (body.data) {
      const r = sanitizeItem(def, body.data);
      if (!r.ok) return c.json({ error: r.error }, 422);
      // Faqat oʻqish uchun maydonlar oʻzgarmaydi
      for (const f of def.fields) if (f.readonly) r.value[f.name] = existing.data?.[f.name];
      set.data = r.value;
    }
    if (typeof body.published === 'boolean') set.published = body.published;
    await items.updateOne({ _id: id }, { $set: set });
    await log(c, typeof body.published === 'boolean' && !body.data ? (body.published ? 'Eʼlon qildi' : 'Yashirdi') : 'Tahrirladi', def.title, String((set.data ?? existing.data)?.[def.titleField] ?? ''));
    return c.json({ ok: true });
  });

  app.delete('/admin/items/:col/:id', withDef, async c => {
    const def = getCollection(param(c, 'col'))!;
    if (def.fixed) return c.json({ error: `"${def.title}" boʻlimidan element oʻchirib boʻlmaydi.` }, 400);
    const id = oid(param(c, 'id'));
    const items = c.get('db').collection('items');
    const existing = id && await items.findOne({ _id: id, collection: def.key });
    if (!existing) return c.json({ error: 'Element topilmadi.' }, 404);
    await items.deleteOne({ _id: existing._id });
    await log(c, 'Oʻchirdi', def.title, String(existing.data?.[def.titleField] ?? ''));
    return c.json({ ok: true });
  });

  // Bazaga keyinroq qoʻshilgan boʻlim (masalan, Hujjatlar) uchun standart elementlarni yuklash
  app.post('/admin/items/:col/defaults', withDef, async c => {
    const def = getCollection(param(c, 'col'))!;
    const items = c.get('db').collection('items');
    if (await items.countDocuments({ collection: def.key })) return c.json({ error: 'Bu boʻlimda allaqachon elementlar bor.' }, 409);
    const docs = (defaultCollections[def.key] ?? []).map((item, i) => {
      const { demo, ...data } = item;
      return { collection: def.key, order: i, published: !demo, data, createdAt: now(), updatedAt: now(), updatedBy: c.get('session').name };
    });
    if (!docs.length) return c.json({ error: 'Bu boʻlim uchun standart elementlar yoʻq.' }, 404);
    await items.insertMany(docs);
    await log(c, 'Standart elementlarni yukladi', def.title, `${docs.length} ta`);
    return c.json({ ok: true, count: docs.length });
  });

  app.post('/admin/items/:col/reorder', withDef, async c => {
    const def = getCollection(param(c, 'col'))!;
    const { ids } = await readJson(c);
    if (!Array.isArray(ids)) return c.json({ error: 'Notoʻgʻri soʻrov.' }, 422);
    const items = c.get('db').collection('items');
    await items.bulkWrite(ids.map((id: string, i: number) => ({
      updateOne: { filter: { _id: oid(id) ?? undefined, collection: def.key }, update: { $set: { order: i } } },
    })));
    await log(c, 'Tartibini oʻzgartirdi', def.title);
    return c.json({ ok: true });
  });

  /* Soʻrovlar (leadlar) */
  const leadFilter = (c: C): Filter<Document> => {
    const f: Filter<Document> = {};
    const status = c.req.query('status');
    const service = c.req.query('service');
    const q = c.req.query('q')?.trim();
    if (status && LEAD_STATUSES.some(s => s.value === status)) f.status = status;
    else f.status = { $ne: 'spam' };
    if (service && SERVICE_LABELS[service]) f.service = service;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      f.$or = [{ name: rx }, { phone: rx }, { ref: rx }, { company: rx }, { msg: rx }, { course: rx }];
    }
    return f;
  };

  app.get('/admin/leads', async c => {
    const page = Math.max(1, Number(c.req.query('page') ?? 1));
    const per = 25;
    const leads = c.get('db').collection('leads');
    const f = leadFilter(c);
    const [items, total, counts] = await Promise.all([
      leads.find(f).sort({ createdAt: -1 }).skip((page - 1) * per).limit(per).toArray(),
      leads.countDocuments(f),
      leads.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    ]);
    return c.json({
      items: items.map(({ _id, ...l }) => ({ id: String(_id), ...l })),
      total, page, pages: Math.max(1, Math.ceil(total / per)),
      counts: Object.fromEntries(counts.map(x => [x._id, x.n])),
    });
  });

  app.get('/admin/leads.csv', async c => {
    const rows = await c.get('db').collection('leads').find(leadFilter(c)).sort({ createdAt: -1 }).limit(5000).toArray();
    const cols = ['ref', 'createdAt', 'status', 'service', 'name', 'phone', 'channel', 'telegram', 'course', 'studyTime', 'company', 'budget', 'deadline', 'position', 'portfolio', 'msg'];
    const esc = (v: unknown) => {
      let s = v instanceof Date ? v.toISOString() : String(v ?? '');
      if (/^[=+\-@]/.test(s)) s = "'" + s; // Excel formula injection himoyasi
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = '﻿' + [cols.join(','), ...rows.map(r => cols.map(k => esc(r[k])).join(','))].join('\r\n');
    await log(c, 'Eksport qildi', 'Soʻrovlar', `${rows.length} ta`);
    return c.body(csv, 200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="sorovlar-${new Date().toISOString().slice(0, 10)}.csv"` });
  });

  app.patch('/admin/leads/:id', async c => {
    const id = oid(param(c, 'id'));
    if (!id) return c.json({ error: 'Soʻrov topilmadi.' }, 404);
    const body = await readJson(c);
    const update: Document = { $set: { updatedAt: now() } };
    if (body.status) {
      if (!LEAD_STATUSES.some(s => s.value === body.status)) return c.json({ error: 'Notoʻgʻri holat.' }, 422);
      update.$set.status = body.status;
    }
    if (typeof body.note === 'string' && body.note.trim()) {
      update.$push = { notes: { text: body.note.trim().slice(0, 1000), by: c.get('session').name, at: now() } };
    }
    const r = await c.get('db').collection('leads').findOneAndUpdate({ _id: id }, update, { returnDocument: 'after' });
    if (!r) return c.json({ error: 'Soʻrov topilmadi.' }, 404);
    if (body.status) await log(c, `Holatini "${LEAD_STATUSES.find(s => s.value === body.status)?.label}" qildi`, 'Soʻrov', r.ref);
    const { _id, ...rest } = r;
    return c.json({ lead: { id: String(_id), ...rest } });
  });

  app.delete('/admin/leads/:id', adminOnly, async c => {
    const id = oid(param(c, 'id'));
    const r = id && await c.get('db').collection('leads').findOneAndDelete({ _id: id });
    if (!r) return c.json({ error: 'Soʻrov topilmadi.' }, 404);
    await log(c, 'Oʻchirdi', 'Soʻrov', r.ref);
    return c.json({ ok: true });
  });

  /* Boshqaruv paneli statistikasi */
  app.get('/admin/dashboard', async c => {
    const db = c.get('db');
    const leads = db.collection('leads');
    const since = new Date(Date.now() - 29 * 86400_000);
    since.setHours(0, 0, 0, 0);
    const [byDay, byService, byStatus, latest, drafts, activity] = await Promise.all([
      leads.aggregate([
        { $match: { createdAt: { $gte: since }, status: { $ne: 'spam' } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:00' } }, n: { $sum: 1 } } },
      ]).toArray(),
      leads.aggregate([{ $match: { status: { $ne: 'spam' } } }, { $group: { _id: '$service', n: { $sum: 1 } } }]).toArray(),
      leads.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
      leads.find({ status: { $ne: 'spam' } }).sort({ createdAt: -1 }).limit(6).toArray(),
      db.collection('items').aggregate([{ $match: { published: false } }, { $group: { _id: '$collection', n: { $sum: 1 } } }]).toArray(),
      db.collection('activity').find().sort({ at: -1 }).limit(8).toArray(),
    ]);
    const days: { date: string; n: number }[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(since.getTime() + i * 86400_000 + 5 * 3600_000);
      const key = d.toISOString().slice(0, 10);
      days.push({ date: key, n: byDay.find(x => x._id === key)?.n ?? 0 });
    }
    const settings = await db.collection('settings').findOne({ _id: 'site' as unknown as ObjectId });
    const s = { ...defaultSettings, ...(settings?.values ?? {}) };
    const warnings: string[] = [];
    if (/000-00-00/.test(s.phone)) warnings.push('Telefon raqami hali namuna — Sozlamalarda haqiqiysini kiriting.');
    if (s.address === 'Namangan viloyati, Chust shahri') warnings.push('Aniq manzil (koʻcha, uy) kiritilmagan.');
    for (const d of drafts) {
      const def = getCollection(d._id);
      if (def) warnings.push(`"${def.title}" boʻlimida ${d.n} ta eʼlon qilinmagan (namuna) element bor.`);
    }
    if (!hasCloudinary(env)) warnings.push('Cloudinary sozlanmagan — rasm yuklab boʻlmaydi.');
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) warnings.push('Telegram bot sozlanmagan — yangi soʻrovlar haqida xabar kelmaydi.');

    return c.json({
      days,
      byService: Object.fromEntries(byService.map(x => [x._id ?? 'other', x.n])),
      byStatus: Object.fromEntries(byStatus.map(x => [x._id, x.n])),
      latest: latest.map(({ _id, ...l }) => ({ id: String(_id), ...l })),
      activity: activity.map(({ _id, ...a }) => ({ id: String(_id), ...a })),
      warnings,
    });
  });

  /* Media (Cloudinary) */
  app.post('/admin/media/sign', async c => {
    if (!hasCloudinary(env)) return c.json({ error: 'Cloudinary sozlanmagan. CLOUDINARY_* oʻzgaruvchilarini qoʻshing.' }, 503);
    return c.json(uploadSignature(env, 'chust-it'));
  });

  app.post('/admin/media', async c => {
    const b = await readJson(c);
    const url = String(b.url ?? '');
    if (!hasCloudinary(env) || !isOurAsset(env, url)) return c.json({ error: 'Notoʻgʻri fayl manzili.' }, 422);
    const doc = {
      url, publicId: String(b.publicId ?? ''), width: Number(b.width) || 0, height: Number(b.height) || 0,
      bytes: Number(b.bytes) || 0, format: String(b.format ?? ''), name: String(b.name ?? '').slice(0, 120),
      createdAt: now(), by: c.get('session').name,
    };
    const r = await c.get('db').collection('media').insertOne(doc);
    await log(c, 'Rasm yukladi', 'Media', doc.name);
    return c.json({ id: String(r.insertedId), ...doc });
  });

  app.get('/admin/media', async c => {
    const items = await c.get('db').collection('media').find().sort({ createdAt: -1 }).limit(300).toArray();
    return c.json({ items: items.map(({ _id, ...m }) => ({ id: String(_id), ...m })) });
  });

  app.delete('/admin/media/:id', async c => {
    const id = oid(param(c, 'id'));
    const media = c.get('db').collection('media');
    const m = id && await media.findOne({ _id: id });
    if (!m) return c.json({ error: 'Fayl topilmadi.' }, 404);
    const used = await c.get('db').collection('items').findOne({ $or: [{ 'data.image': m.url }, { 'data.photo': m.url }] });
    if (used) return c.json({ error: 'Bu rasm saytda ishlatilmoqda. Avval uni elementdan olib tashlang.' }, 409);
    if (hasCloudinary(env) && m.publicId) await destroyAsset(env, m.publicId).catch(err => console.error('[media]', err));
    await media.deleteOne({ _id: m._id });
    await log(c, 'Rasmni oʻchirdi', 'Media', m.name);
    return c.json({ ok: true });
  });

  /* Foydalanuvchilar */
  app.get('/admin/users', adminOnly, async c => {
    const users = await c.get('db').collection('users').find().sort({ createdAt: 1 }).toArray();
    return c.json({ items: users.map(publicUser) });
  });

  app.post('/admin/users', adminOnly, async c => {
    const b = await readJson(c);
    const email = String(b.email ?? '').trim().toLowerCase();
    const name = String(b.name ?? '').trim().slice(0, 80);
    const role = ROLES.some(r => r.value === b.role) ? b.role : 'editor';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return c.json({ error: 'Email notoʻgʻri.' }, 422);
    if (!name) return c.json({ error: 'Ismni kiriting.' }, 422);
    const problem = passwordProblem(String(b.password ?? ''));
    if (problem) return c.json({ error: problem }, 422);
    const users = c.get('db').collection('users');
    if (await users.findOne({ email })) return c.json({ error: 'Bu email bilan foydalanuvchi bor.' }, 409);
    const r = await users.insertOne({ email, name, role, passwordHash: await hashPassword(b.password), sessionVersion: 0, createdAt: now() });
    await log(c, 'Foydalanuvchi qoʻshdi', 'Foydalanuvchilar', `${name} (${role})`);
    return c.json({ id: String(r.insertedId) });
  });

  app.patch('/admin/users/:id', adminOnly, async c => {
    const id = oid(param(c, 'id'));
    if (!id) return c.json({ error: 'Topilmadi.' }, 404);
    const b = await readJson(c);
    const users = c.get('db').collection('users');
    const user = await users.findOne({ _id: id });
    if (!user) return c.json({ error: 'Topilmadi.' }, 404);
    const set: Document = {};
    const isSelf = String(id) === c.get('session').uid;
    if (b.role && ROLES.some(r => r.value === b.role)) {
      if (isSelf && b.role !== 'admin') return c.json({ error: 'Oʻzingizni administratorlikdan tushira olmaysiz.' }, 422);
      set.role = b.role;
    }
    if (typeof b.name === 'string' && b.name.trim()) set.name = b.name.trim().slice(0, 80);
    if (typeof b.disabled === 'boolean') {
      if (isSelf) return c.json({ error: 'Oʻz hisobingizni bloklay olmaysiz.' }, 422);
      set.disabled = b.disabled;
      set.sessionVersion = (user.sessionVersion ?? 0) + 1;
    }
    if (b.password) {
      const problem = passwordProblem(String(b.password));
      if (problem) return c.json({ error: problem }, 422);
      set.passwordHash = await hashPassword(String(b.password));
      set.sessionVersion = (user.sessionVersion ?? 0) + 1;
    }
    await users.updateOne({ _id: id }, { $set: set });
    await log(c, 'Foydalanuvchini tahrirladi', 'Foydalanuvchilar', user.name);
    return c.json({ ok: true });
  });

  app.delete('/admin/users/:id', adminOnly, async c => {
    const id = oid(param(c, 'id'));
    if (!id || String(id) === c.get('session').uid) return c.json({ error: 'Oʻz hisobingizni oʻchira olmaysiz.' }, 422);
    const users = c.get('db').collection('users');
    const user = await users.findOne({ _id: id });
    if (!user) return c.json({ error: 'Topilmadi.' }, 404);
    if (user.role === 'admin' && (await users.countDocuments({ role: 'admin', disabled: { $ne: true } })) <= 1) {
      return c.json({ error: 'Oxirgi administratorni oʻchirib boʻlmaydi.' }, 422);
    }
    await users.deleteOne({ _id: id });
    await log(c, 'Foydalanuvchini oʻchirdi', 'Foydalanuvchilar', user.name);
    return c.json({ ok: true });
  });

  /* Sertifikatlar */
  app.get('/admin/certificates', async c => {
    return c.json(await listCertificates(c.get('db'), { q: c.req.query('q'), direction: c.req.query('direction'), status: c.req.query('status'), student: c.req.query('student'), page: c.req.query('page') }));
  });

  app.post('/admin/certificates', async c => {
    const r = await createCertificates(c.get('db'), await readJson(c), c.get('session').name);
    if ('error' in r) return c.json({ error: r.error }, 422);
    await log(c, 'Sertifikat berdi', 'Sertifikatlar', r.items.length === 1 ? `${r.items[0].number} — ${r.items[0].fullName}` : `${r.items.length} ta`);
    return c.json(r);
  });

  app.get('/admin/certificates/:id', async c => {
    const item = await getCertificate(c.get('db'), param(c, 'id'));
    return item ? c.json({ item }) : c.json({ error: 'Sertifikat topilmadi.' }, 404);
  });

  app.patch('/admin/certificates/:id', async c => {
    const body = await readJson(c);
    const r = await updateCertificate(c.get('db'), param(c, 'id'), body);
    if ('error' in r) return c.json({ error: r.error }, r.status);
    const action = body.status === 'revoked' ? 'Sertifikatni bekor qildi' : body.status === 'active' ? 'Sertifikatni tikladi' : 'Sertifikatni tahrirladi';
    await log(c, action, 'Sertifikatlar', `${r.item.number} — ${r.item.fullName}`);
    return c.json(r);
  });

  app.delete('/admin/certificates/:id', adminOnly, async c => {
    const id = oid(param(c, 'id'));
    const r = id && await c.get('db').collection('certificates').findOneAndDelete({ _id: id });
    if (!r) return c.json({ error: 'Sertifikat topilmadi.' }, 404);
    await log(c, 'Sertifikatni oʻchirdi', 'Sertifikatlar', `${r.number} — ${r.fullName}`);
    return c.json({ ok: true });
  });

  /* Oʻquvchilar bazasi */
  app.get('/admin/students', async c => {
    return c.json(await listStudents(c.get('db'), { q: c.req.query('q'), status: c.req.query('status'), course: c.req.query('course'), page: c.req.query('page') }));
  });

  app.get('/admin/students/search', async c => c.json({ items: await searchStudents(c.get('db'), c.req.query('q') ?? '') }));

  app.post('/admin/students', async c => {
    const r = await createStudents(c.get('db'), await readJson(c), c.get('session').name);
    if ('error' in r) return c.json(r, r.code === 'duplicate' ? 409 : 422);
    await log(c, 'Oʻquvchi qoʻshdi', 'Oʻquvchilar', `${r.created} ta`);
    return c.json(r);
  });

  app.get('/admin/students/:id', async c => {
    const r = await getStudent(c.get('db'), param(c, 'id'));
    return r ? c.json(r) : c.json({ error: 'Oʻquvchi topilmadi.' }, 404);
  });

  app.put('/admin/students/:id', async c => {
    const r = await updateStudent(c.get('db'), param(c, 'id'), await readJson(c));
    if ('error' in r) return c.json({ error: r.error }, r.status);
    await log(c, 'Oʻquvchini tahrirladi', 'Oʻquvchilar', r.item.fullName);
    return c.json(r);
  });

  app.delete('/admin/students/:id', adminOnly, async c => {
    const r = await deleteStudent(c.get('db'), param(c, 'id'));
    if ('error' in r) return c.json({ error: r.error }, r.status);
    await log(c, 'Oʻquvchini oʻchirdi', 'Oʻquvchilar', r.item.fullName);
    return c.json({ ok: true });
  });

  /* Faollik jurnali */
  app.get('/admin/activity', async c => {
    const page = Math.max(1, Number(c.req.query('page') ?? 1));
    const items = await c.get('db').collection('activity').find().sort({ at: -1 }).skip((page - 1) * 50).limit(50).toArray();
    return c.json({ items: items.map(({ _id, ...a }) => ({ id: String(_id), ...a })) });
  });

  app.notFound(c => c.json({ error: 'Topilmadi.' }, 404));
  return app;
}
