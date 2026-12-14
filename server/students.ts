import { ObjectId, type Db, type Document, type Filter } from 'mongodb';
import { parseNames } from '../shared/certificate';
import { nameKey, sanitizeStudent, STUDENT_STATUSES } from '../shared/student';
import { toPublicId } from './certificates';

/** Oʻquvchilar bazasi: har oʻquvchi — profil + unga berilgan sertifikatlar */

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function filter(q: { q?: string; status?: string; course?: string }): Filter<Document> {
  const f: Filter<Document> = {};
  if (q.status && STUDENT_STATUSES.some(s => s.value === q.status)) f.status = q.status;
  if (q.course) f.course = q.course;
  const text = q.q?.trim();
  if (text) {
    const rx = new RegExp(escape(text), 'i');
    f.$or = [{ fullName: rx }, { nameKey: new RegExp(escape(nameKey(text)), 'i') }, { phone: rx }, { email: rx }, { group: rx }, { course: rx }];
  }
  return f;
}

export async function listStudents(db: Db, q: { q?: string; status?: string; course?: string; page?: string }) {
  const page = Math.max(1, Number(q.page ?? 1) || 1);
  const per = 30;
  const col = db.collection('students');
  const f = filter(q);
  const [items, total, byStatus, courses] = await Promise.all([
    col.aggregate([
      { $match: f },
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: (page - 1) * per },
      { $limit: per },
      { $lookup: { from: 'certificates', localField: '_id', foreignField: 'studentId', as: 'certs', pipeline: [{ $match: { status: 'active' } }, { $project: { _id: 1 } }] } },
      { $addFields: { certCount: { $size: '$certs' } } },
      { $project: { certs: 0, nameKey: 0 } },
    ]).toArray(),
    col.countDocuments(f),
    col.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    col.distinct('course'),
  ]);
  return {
    items: items.map(toPublicId),
    total, page, pages: Math.max(1, Math.ceil(total / per)),
    byStatus: Object.fromEntries(byStatus.map(x => [x._id, x.n])),
    courses: (courses as string[]).filter(Boolean).sort(),
  };
}

/** Qisqa qidiruv — sertifikat formasida oʻquvchini tanlash uchun */
export async function searchStudents(db: Db, text: string) {
  const t = text.trim();
  if (t.length < 2) return [];
  const docs = await db.collection('students').find(filter({ q: t }), { projection: { fullName: 1, course: 1, group: 1, phone: 1 } }).sort({ updatedAt: -1 }).limit(8).toArray();
  return docs.map(toPublicId);
}

export async function getStudent(db: Db, id: string) {
  if (!ObjectId.isValid(id)) return null;
  const _id = new ObjectId(id);
  const [s, certs] = await Promise.all([
    db.collection('students').findOne({ _id }, { projection: { nameKey: 0 } }),
    db.collection('certificates').find({ studentId: _id }).sort({ issueDate: -1, createdAt: -1 }).toArray(),
  ]);
  if (!s) return null;
  return { item: { ...toPublicId(s), certCount: certs.filter(c => c.status === 'active').length }, certificates: certs.map(toPublicId) };
}

/** Bitta oʻquvchi yoki guruh (names — har qatorda bitta ism) */
export async function createStudents(db: Db, body: Record<string, unknown>, by: string) {
  const data = (body.data ?? {}) as Record<string, unknown>;
  const names = Array.isArray(body.names) ? parseNames(body.names.join('\n')) : [];
  const col = db.collection('students');
  const now = new Date();

  if (names.length) {
    const r = sanitizeStudent({ ...data, fullName: names[0] });
    if (!r.ok) return { error: r.error } as const;
    const keys = names.map(nameKey);
    const taken = new Set((await col.find({ nameKey: { $in: keys } }, { projection: { nameKey: 1 } }).toArray()).map(d => d.nameKey));
    const fresh = names.filter((_, i) => !taken.has(keys[i]));
    if (fresh.length) {
      await col.insertMany(fresh.map(fullName => ({ ...r.value, phone: '', email: '', note: '', fullName, nameKey: nameKey(fullName), createdAt: now, updatedAt: now, createdBy: by })));
    }
    return { created: fresh.length, skipped: names.length - fresh.length } as const;
  }

  const r = sanitizeStudent(data);
  if (!r.ok) return { error: r.error } as const;
  if (await col.findOne({ nameKey: nameKey(r.value.fullName) }) && body.allowDuplicate !== true) {
    return { error: 'Bu ism bilan oʻquvchi allaqachon bor. Bazadan qidirib koʻring.', code: 'duplicate' } as const;
  }
  const ins = await col.insertOne({ ...r.value, nameKey: nameKey(r.value.fullName), createdAt: now, updatedAt: now, createdBy: by });
  return { id: String(ins.insertedId), created: 1 } as const;
}

export async function updateStudent(db: Db, id: string, body: Record<string, unknown>) {
  if (!ObjectId.isValid(id)) return { error: 'Oʻquvchi topilmadi.', status: 404 } as const;
  const r = sanitizeStudent((body.data ?? {}) as Record<string, unknown>);
  if (!r.ok) return { error: r.error, status: 422 } as const;
  const res = await db.collection('students').findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...r.value, nameKey: nameKey(r.value.fullName), updatedAt: new Date() } },
    { returnDocument: 'after', projection: { nameKey: 0 } },
  );
  if (!res) return { error: 'Oʻquvchi topilmadi.', status: 404 } as const;
  return { item: toPublicId(res) } as const;
}

/** Sertifikati bor oʻquvchini oʻchirib boʻlmaydi — avval sertifikatlarni oʻchirish yoki "Chetlashgan" qilish kerak */
export async function deleteStudent(db: Db, id: string) {
  if (!ObjectId.isValid(id)) return { error: 'Oʻquvchi topilmadi.', status: 404 } as const;
  const _id = new ObjectId(id);
  if (await db.collection('certificates').countDocuments({ studentId: _id })) {
    return { error: 'Bu oʻquvchiga sertifikat berilgan — uni oʻchirib boʻlmaydi. Kerak boʻlsa holatini “Chetlashgan” qiling.', status: 409 } as const;
  }
  const r = await db.collection('students').findOneAndDelete({ _id });
  if (!r) return { error: 'Oʻquvchi topilmadi.', status: 404 } as const;
  return { item: toPublicId(r) } as const;
}
