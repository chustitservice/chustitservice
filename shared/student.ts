/**
 * Oʻquvchilar bazasi — Akademiyada oʻqigan (oʻqiyotgan) oʻquvchilar.
 * Har bir sertifikat oʻquvchiga bogʻlanadi; oʻquvchi profilida uning barcha sertifikatlari koʻrinadi.
 * Bu maʼlumotlar faqat admin panelda: saytda faqat sertifikatning oʻzi (ism, kurs, sana) ochiq.
 */

export type StudentStatus = 'studying' | 'graduated' | 'left';

export const STUDENT_STATUSES: { value: StudentStatus; label: string; tone: 'blue' | 'green' | 'neutral' }[] = [
  { value: 'studying', label: 'Oʻqimoqda', tone: 'blue' },
  { value: 'graduated', label: 'Tamomlagan', tone: 'green' },
  { value: 'left', label: 'Chetlashgan', tone: 'neutral' },
];

export const studentStatusOf = (s: string) => STUDENT_STATUSES.find(x => x.value === s) ?? STUDENT_STATUSES[0];

export type StudentData = {
  fullName: string;
  phone: string;
  email: string;
  course: string;
  group: string;
  status: StudentStatus;
  startDate: string;
  note: string;
};

export type Student = StudentData & {
  id: string;
  certCount: number;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
};

export const emptyStudent = (): StudentData => ({ fullName: '', phone: '', email: '', course: '', group: '', status: 'studying', startDate: '', note: '' });

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Ismni solishtirish uchun: katta-kichik harf, apostrof turlari va ortiqcha boʻshliqlarsiz */
export const nameKey = (s: string) => s.toLowerCase().replace(/[ʻʼ'`‘’]/g, '').replace(/\s+/g, ' ').trim();

export function sanitizeStudent(input: Record<string, unknown>): { ok: true; value: StudentData } | { ok: false; error: string } {
  const fullName = clean(input.fullName, 80);
  const phone = clean(input.phone, 30);
  const email = clean(input.email, 120).toLowerCase();
  const status = String(input.status ?? 'studying') as StudentStatus;
  const startDate = String(input.startDate ?? '');
  if (fullName.length < 3) return { ok: false, error: 'Ism-familiyani toʻliq kiriting.' };
  if (phone && !/^[+\d][\d\s()-]{6,}$/.test(phone)) return { ok: false, error: 'Telefon raqami notoʻgʻri.' };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Email notoʻgʻri.' };
  if (!STUDENT_STATUSES.some(s => s.value === status)) return { ok: false, error: 'Holatni tanlang.' };
  if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return { ok: false, error: 'Sana notoʻgʻri.' };
  return {
    ok: true,
    value: { fullName, phone, email, course: clean(input.course, 120), group: clean(input.group, 60), status, startDate, note: String(input.note ?? '').trim().slice(0, 1000) },
  };
}
