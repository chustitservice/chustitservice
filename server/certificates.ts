import { randomBytes } from 'node:crypto';
import { ObjectId, type Db, type Document, type Filter } from 'mongodb';
import { CERT_THEMES, parseNames, sanitizeCert, type CertData } from '../shared/certificate';
import { nameKey } from '../shared/student';

/**
 * Sertifikatlar: raqamlash, saqlash, oʻquvchiga bogʻlash, ommaviy tekshiruv.
 * Raqam: CIT-26T-0001 (yil + yoʻnalish harfi + yil boʻyicha tartib raqami) — hujjatdagi rasmiy raqam.
 * Sertifikat ID (kod): 8 belgili tasodifiy kod, masalan AJTC-35QC — ommaviy havola shu bilan:
 *   /sertifikat/AJTC-35QC  (Coursera'dagi /verify/XXXX kabi).
 * Raqamlar ketma-ket boʻlgani uchun havolada ishlatilmaydi: begona kishi boshqalarning ismini terib topa olmasin.
 */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 0/O, 1/I chalkashmasin
export const CODE_RX = /^[A-HJ-NP-Z2-9]{4}-?[A-HJ-NP-Z2-9]{4}$/;

export function newCode() {
  const b = randomBytes(8);
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[b[i] % CODE_ALPHABET.length];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

/** "ajtc35qc", "AJTC 35QC" → "AJTC-35QC" */
export const normalizeCode = (raw: string) => {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4)}` : '';
};

/** Bazada yoʻq, oʻzaro takrorlanmaydigan kodlar */
async function uniqueCodes(db: Db, n: number) {
  const out = new Set<string>();
  while (out.size < n) {
    const batch = Array.from({ length: n - out.size }, newCode).filter(c => !out.has(c));
    const taken = new Set((await db.collection('certificates').find({ code: { $in: batch } }, { projection: { code: 1 } }).toArray()).map(d => d.code));
    batch.filter(c => !taken.has(c)).forEach(c => out.add(c));
  }
  return [...out];
}

/** Yil boʻyicha ketma-ket raqamlar oraligʻini band qilish (bir nechta sertifikat bir vaqtda) */
async function reserveNumbers(db: Db, year: string, count: number) {
  const r = await db.collection<{ _id: string; seq: number }>('counters').findOneAndUpdate(
    { _id: `cert-${year}` },
    { $inc: { seq: count } },
    { upsert: true, returnDocument: 'after' },
  );
  const last = r?.seq ?? count;
  return Array.from({ length: count }, (_, i) => last - count + 1 + i);
}

export const toPublicId = ({ _id, studentId, ...rest }: Document): Document & { id: string } =>
  ({ id: String(_id), ...(studentId ? { studentId: String(studentId) } : {}), ...rest });

/**
 * Ismlar boʻyicha oʻquvchilarni topish yoki yaratish.
 * Bir xil ismli (apostrof va harf kattaligidan qatʼi nazar) oʻquvchi bor boʻlsa — unga bogʻlanadi.
 */
async function resolveStudents(db: Db, names: string[], course: string, by: string) {
  const col = db.collection('students');
  const keys = names.map(nameKey);
  const existing = await col.find({ nameKey: { $in: keys } }, { projection: { nameKey: 1 } }).toArray();
  const map = new Map<string, ObjectId>(existing.map(s => [s.nameKey as string, s._id]));
  const now = new Date();
  const missing = names.filter((_, i) => !map.has(keys[i]) && keys.indexOf(keys[i]) === i);
  if (missing.length) {
    const docs = missing.map(fullName => ({
      fullName, nameKey: nameKey(fullName), phone: '', email: '', course, group: '', status: 'studying', startDate: '', note: '',
      createdAt: now, updatedAt: now, createdBy: by,
    }));
    const ins = await col.insertMany(docs);
    docs.forEach((d, i) => map.set(d.nameKey, ins.insertedIds[i]));
  }
  return { ids: keys.map(k => map.get(k)!), created: missing.length };
}

export async function createCertificates(db: Db, body: Record<string, unknown>, by: string) {
  const names = Array.isArray(body.names) ? parseNames(body.names.join('\n')) : [];
  const data = (body.data ?? {}) as Record<string, unknown>;
  const r = sanitizeCert(data, { nameRequired: names.length === 0 });
  if (!r.ok) return { error: r.error } as const;
  const list: CertData[] = names.length ? names.map(n => ({ ...r.value, fullName: n.slice(0, 80) })) : [r.value];

  // Oʻquvchilar: profildan berilsa — oʻsha oʻquvchi, aks holda ism boʻyicha topiladi yoki yaratiladi
  let studentIds: ObjectId[];
  let createdStudents = 0;
  const sid = typeof body.studentId === 'string' && ObjectId.isValid(body.studentId) ? new ObjectId(body.studentId) : null;
  if (sid && list.length === 1) {
    if (!(await db.collection('students').findOne({ _id: sid }))) return { error: 'Oʻquvchi topilmadi.' } as const;
    studentIds = [sid];
  } else {
    const res = await resolveStudents(db, list.map(d => d.fullName), r.value.course, by);
    studentIds = res.ids;
    createdStudents = res.created;
  }

  const year = r.value.issueDate.slice(2, 4);
  const [seqs, codes] = await Promise.all([reserveNumbers(db, year, list.length), uniqueCodes(db, list.length)]);
  const now = new Date();
  const docs = list.map((d, i) => ({
    ...d,
    number: `CIT-${year}${CERT_THEMES[d.direction].letter}-${String(seqs[i]).padStart(4, '0')}`,
    code: codes[i],
    studentId: studentIds[i],
    status: 'active' as const,
    createdAt: now,
    createdBy: by,
    updatedAt: now,
  }));
  const ins = await db.collection('certificates').insertMany(docs);

  // Kursni tamomlagani haqidagi sertifikat — oʻquvchi "Tamomlagan" boʻladi (ishtirok sertifikati bundan mustasno)
  if (r.value.type !== 'participation') {
    await db.collection('students').updateMany({ _id: { $in: studentIds }, status: 'studying' }, { $set: { status: 'graduated', updatedAt: now } });
  }
  return { items: docs.map((d, i) => toPublicId({ _id: ins.insertedIds[i], ...d })), createdStudents } as const;
}

export function certFilter(q: { q?: string; direction?: string; status?: string; student?: string }): Filter<Document> {
  const f: Filter<Document> = {};
  if (q.direction && q.direction in CERT_THEMES) f.direction = q.direction;
  if (q.status === 'active' || q.status === 'revoked') f.status = q.status;
  if (q.student && ObjectId.isValid(q.student)) f.studentId = new ObjectId(q.student);
  const text = q.q?.trim();
  if (text) {
    const rx = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    f.$or = [{ fullName: rx }, { number: rx }, { course: rx }, { code: rx }];
  }
  return f;
}

export async function listCertificates(db: Db, q: { q?: string; direction?: string; status?: string; student?: string; page?: string }) {
  const page = Math.max(1, Number(q.page ?? 1) || 1);
  const per = 30;
  const col = db.collection('certificates');
  const f = certFilter(q);
  const [items, total, byDirection] = await Promise.all([
    col.find(f).sort({ createdAt: -1, number: -1 }).skip((page - 1) * per).limit(per).toArray(),
    col.countDocuments(f),
    col.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$direction', n: { $sum: 1 } } }]).toArray(),
  ]);
  return {
    items: items.map(toPublicId),
    total, page, pages: Math.max(1, Math.ceil(total / per)),
    byDirection: Object.fromEntries(byDirection.map(x => [x._id, x.n])),
  };
}

export async function getCertificate(db: Db, id: string) {
  if (!ObjectId.isValid(id)) return null;
  const d = await db.collection('certificates').findOne({ _id: new ObjectId(id) });
  return d ? toPublicId(d) : null;
}

export async function updateCertificate(db: Db, id: string, body: Record<string, unknown>) {
  if (!ObjectId.isValid(id)) return { error: 'Sertifikat topilmadi.', status: 404 } as const;
  const col = db.collection('certificates');
  const existing = await col.findOne({ _id: new ObjectId(id) });
  if (!existing) return { error: 'Sertifikat topilmadi.', status: 404 } as const;
  const set: Document = { updatedAt: new Date() };
  if (body.data) {
    const r = sanitizeCert(body.data as Record<string, unknown>);
    if (!r.ok) return { error: r.error, status: 422 } as const;
    Object.assign(set, r.value);
  }
  if (body.status === 'revoked') {
    set.status = 'revoked';
    set.revokedReason = String(body.reason ?? '').trim().slice(0, 200);
    set.revokedAt = new Date();
  } else if (body.status === 'active') {
    set.status = 'active';
    set.revokedReason = '';
  }
  const r = await col.findOneAndUpdate({ _id: existing._id }, { $set: set }, { returnDocument: 'after' });
  return { item: toPublicId(r!) } as const;
}

const publicFields = (d: Document) => {
  const { number, code, fullName, direction, type, course, hours, grade, startDate, issueDate, signers, status, revokedReason } = d;
  return { number, code, fullName, direction, type, course, hours, grade, startDate, issueDate, signers, status, revokedReason: revokedReason || undefined };
};

/**
 * Ommaviy tekshiruv — faqat sertifikatda yozilgan maʼlumotlar (telefon, email va ichki izohlar hech qachon chiqmaydi).
 *  - /api/certificates/AJTC-35QC          — sertifikat ID boʻyicha (asosiy havola)
 *  - /api/certificates/CIT-26T-0001?k=…   — raqam + kod (eski QR-kodlar uchun)
 */
export async function verifyCertificate(db: Db, idOrNumber: string, code = '') {
  const col = db.collection('certificates');
  const byCode = normalizeCode(idOrNumber);
  if (byCode && CODE_RX.test(byCode)) {
    const d = await col.findOne({ code: byCode });
    return d ? publicFields(d) : null;
  }
  const n = idOrNumber.trim().toUpperCase();
  const k = normalizeCode(code);
  if (!/^CIT-\d{2}[A-Z]-\d{4,}$/.test(n) || !k) return null;
  const d = await col.findOne({ number: n, code: k });
  return d ? publicFields(d) : null;
}
