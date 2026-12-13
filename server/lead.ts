/**
 * Sayt formasidan kelgan soʻrovni Telegram botga yuboradi.
 * Bot tokeni faqat serverda turadi — brauzerga hech qachon chiqmaydi.
 */

import type { Env } from './env';
import { getDb, hasDb } from './db';

export type LeadEnv = Env;

const SERVICES: Record<string, string> = {
  talim: '🎓 Kursga yozilish',
  xavfsizlik: '🛡 Kiberxavfsizlik',
  dastur: '💻 Dasturiy mahsulot',
  tizim: '🗂 Axborot tizimi',
  ish: '🤝 Jamoaga qoʻshilish',
};

const FIELDS = {
  service: 20, course: 80, studyTime: 40, forWhom: 40,
  company: 120, budget: 40, deadline: 40,
  position: 80, portfolio: 300,
  msg: 1500, name: 80, phone: 32, channel: 20, telegram: 40, page: 200,
} as const;

export type Lead = { -readonly [K in keyof typeof FIELDS]: string };

const MAX_BODY = 12 * 1024;

// Oddiy spam himoyasi: bir IP manzildan 10 daqiqada 5 tadan ortiq soʻrov qabul qilinmaydi
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function validateLead(body: unknown): { ok: true; lead: Lead; spam: boolean } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Notoʻgʻri soʻrov.' };
  const b = body as Record<string, unknown>;
  const lead = Object.fromEntries(
    (Object.keys(FIELDS) as (keyof typeof FIELDS)[]).map(k => [k, str(b[k], FIELDS[k])]),
  ) as Lead;

  if (!lead.name) return { ok: false, error: 'Ismingizni kiriting.' };
  if (lead.phone.replace(/\D/g, '').length < 9) return { ok: false, error: 'Telefon raqamini toʻliq kiriting.' };
  if (lead.service && !SERVICES[lead.service]) return { ok: false, error: 'Notoʻgʻri yoʻnalish.' };
  if (b.consent === false) return { ok: false, error: 'Maʼlumotlarni qayta ishlashga rozilik kerak.' };
  if (lead.portfolio && !/^https?:\/\//i.test(lead.portfolio)) lead.portfolio = '';

  // "website" — koʻrinmas maydon; uni faqat botlar toʻldiradi
  const spam = typeof b.website === 'string' && b.website.length > 0;
  return { ok: true, lead, spam };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function makeRef(now = new Date()) {
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, '');
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CIT-${ymd}-${rnd}`;
}

export function formatLead(lead: Lead, ref: string) {
  // Telegram telefon raqamini oʻzi bosiladigan havolaga aylantiradi
  const tel = lead.phone.replace(/[^\d+]/g, '');
  const row = (label: string, value: string) => (value ? `<b>${label}:</b> ${esc(value)}` : '');

  const lines = [
    `<b>${SERVICES[lead.service] ?? '📩 Yangi soʻrov'}</b>`,
    `<code>${esc(ref)}</code>`,
    '',
    row('Ism', lead.name),
    `<b>Telefon:</b> ${esc(tel)}`,
    row('Aloqa usuli', lead.channel),
    row('Telegram', lead.telegram),
    '',
    row('Kurs', lead.course),
    row('Kim uchun', lead.forWhom && lead.service === 'talim' ? lead.forWhom : ''),
    row('Qulay vaqt', lead.studyTime),
    row('Tashkilot', lead.company),
    row('Budjet', lead.budget),
    row('Muddat', lead.deadline),
    row('Lavozim', lead.position),
    lead.portfolio ? `<b>Portfolio:</b> <a href="${esc(lead.portfolio)}">${esc(lead.portfolio)}</a>` : '',
    lead.msg ? `\n<b>Izoh:</b>\n${esc(lead.msg)}` : '',
    lead.page ? `\n<i>Sahifa: ${esc(lead.page)}</i>` : '',
  ];
  // Ketma-ket boʻsh qatorlarni bittaga qisqartiramiz
  return lines.filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function sendToTelegram(text: string, env: { TELEGRAM_BOT_TOKEN: string; TELEGRAM_CHAT_ID: string }) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Telegram API ${res.status}: ${detail.slice(0, 200)}`);
  }
}

const json = (status: number, data: object) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export async function handleLead(request: Request, env: LeadEnv): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Faqat POST soʻrovi qabul qilinadi.' });

  const ip = (request.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (rateLimited(ip)) return json(429, { error: 'Juda koʻp soʻrov yuborildi. Birozdan soʻng qayta urinib koʻring.' });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { error: 'Xabar juda uzun.' });

  let body: unknown;
  try { body = JSON.parse(raw); } catch { return json(400, { error: 'Notoʻgʻri soʻrov.' }); }

  const v = validateLead(body);
  if (!v.ok) return json(422, { error: v.error });
  const ref = makeRef();
  if (v.spam) return json(200, { ok: true, ref }); // botga sezdirmaymiz

  // 1) Bazaga saqlash — Telegram ishlamay qolsa ham soʻrov yoʻqolmaydi
  let saved = false;
  if (hasDb(env)) {
    try {
      const db = await getDb(env);
      await db.collection('leads').insertOne({
        ref, ...v.lead, status: 'new', notes: [], notify: 'pending', createdAt: new Date(),
      });
      saved = true;
    } catch (err) {
      console.error('[lead] bazaga yozilmadi', err);
    }
  }

  // 2) Telegram xabarnoma
  let sent = false;
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      await sendToTelegram(formatLead(v.lead, ref), { TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID: env.TELEGRAM_CHAT_ID });
      sent = true;
    } catch (err) {
      console.error('[lead] Telegram', err);
    }
  }
  if (saved) {
    try {
      const db = await getDb(env);
      await db.collection('leads').updateOne({ ref }, { $set: { notify: sent ? 'sent' : 'failed' } });
    } catch { /* holat yangilanmasa ham soʻrov saqlangan */ }
  }

  if (saved || sent) return json(200, { ok: true, ref });
  if (!hasDb(env) && !(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID)) {
    console.error('[lead] na baza, na Telegram sozlangan');
    return json(503, { error: 'Onlayn forma vaqtincha ishlamayapti.' });
  }
  return json(502, { error: 'Soʻrov yuborilmadi.' });
}
