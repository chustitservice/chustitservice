/**
 * Sertifikat modeli — server (tekshirish, saqlash) va brauzer (dizayn, forma) uchun umumiy.
 * Har bir yoʻnalish oʻz rang mavzusiga ega; doʻppida shu yoʻnalishning qalampiri ajralib turadi.
 */

export type CertDirection = 'talim' | 'xavfsizlik' | 'dastur' | 'tizim';
export type CertType = 'completion' | 'excellence' | 'qualification' | 'participation';
export type CertStatus = 'active' | 'revoked';

export type Signer = { name: string; role: string };

/** Sertifikatda chop etiladigan maʼlumotlar */
export type CertData = {
  fullName: string;
  direction: CertDirection;
  type: CertType;
  course: string;
  hours: number | null;
  grade: string;
  startDate: string; // YYYY-MM-DD yoki ''
  issueDate: string; // YYYY-MM-DD
  signers: Signer[];
};

export type Certificate = CertData & {
  id: string;
  studentId?: string;
  number: string;
  code: string;
  status: CertStatus;
  revokedReason?: string;
  createdAt: string;
  createdBy: string;
};

/** Ommaviy tekshiruvda qaytadigan qism (ichki maydonlarsiz) */
export type PublicCertificate = CertData & { number: string; code: string; status: CertStatus; revokedReason?: string };

export type CertTheme = {
  key: CertDirection;
  /** Sertifikatdagi yoʻnalish nomi */
  label: string;
  /** Raqamdagi harf: CIT-26T-0001 */
  letter: string;
  /** Doʻppidagi qalampir indeksi (0 — yuqori, 1 — oʻng, 2 — past, 3 — chap) */
  lobe: number;
  /** Chap tasma foni */
  band: string;
  /** Tasmadagi ikkinchi qatlam (gradient oxiri) */
  bandDeep: string;
  /** Tasmadagi matn va chiziqlar */
  bandInk: string;
  /** Asosiy urgʻu (sarlavha, chiziqlar) */
  accent: string;
  /** Muhr va ism ostidagi yulduz */
  gold: string;
  /** Qora doʻppi ustida yonib turgan qalampir (toʻq fonda ham koʻrinishi kerak) */
  lobeColor: string;
};

export const CERT_THEMES: Record<CertDirection, CertTheme> = {
  talim: { key: 'talim', label: 'IT taʼlim', letter: 'T', lobe: 0, band: '#2340e8', bandDeep: '#1a2fb8', bandInk: '#ffffff', accent: '#2340e8', gold: '#ffb22e', lobeColor: '#ffb22e' },
  xavfsizlik: { key: 'xavfsizlik', label: 'Kiberxavfsizlik', letter: 'X', lobe: 1, band: '#0e1430', bandDeep: '#05081a', bandInk: '#ffffff', accent: '#0e1430', gold: '#e0a526', lobeColor: '#ffb22e' },
  dastur: { key: 'dastur', label: 'Dasturiy mahsulotlar', letter: 'D', lobe: 2, band: '#4b2fd6', bandDeep: '#2d1a96', bandInk: '#ffffff', accent: '#4b2fd6', gold: '#ffb22e', lobeColor: '#ffb22e' },
  tizim: { key: 'tizim', label: 'Axborot tizimlari', letter: 'A', lobe: 3, band: '#ffb22e', bandDeep: '#f09400', bandInk: '#0e1430', accent: '#b86e00', gold: '#0e1430', lobeColor: '#ffb22e' },
};

export const CERT_DIRECTIONS = Object.values(CERT_THEMES);

export const CERT_TYPES: { value: CertType; label: string; subtitle: string }[] = [
  { value: 'completion', label: 'Kursni tamomlagani', subtitle: 'kursni muvaffaqiyatli tamomlagani haqida' },
  { value: 'excellence', label: 'Imtiyozli (aʼlo natija)', subtitle: 'kursni aʼlo natijalar bilan tamomlagani haqida' },
  { value: 'qualification', label: 'Malaka oshirgani', subtitle: 'malaka oshirish dasturini tamomlagani haqida' },
  { value: 'participation', label: 'Ishtirok etgani', subtitle: 'trening yoki seminarda ishtirok etgani haqida' },
];

export const certTypeOf = (t: string) => CERT_TYPES.find(x => x.value === t) ?? CERT_TYPES[0];

/** Asosiy matn: "«…» kursini 120 soatlik dastur asosida muvaffaqiyatli tamomladi." */
export function certSentence(d: Pick<CertData, 'type' | 'course' | 'hours'>) {
  const hours = d.hours ? `${d.hours} soatlik dastur asosida ` : '';
  const course = `«${d.course || 'Kurs nomi'}»`;
  switch (d.type) {
    case 'excellence': return `${course} kursini ${hours}aʼlo natijalar bilan tamomladi.`;
    case 'qualification': return `${course} malaka oshirish dasturini ${hours}muvaffaqiyatli tamomladi.`;
    case 'participation': return `${course} treningida ${d.hours ? `${d.hours} soat davomida ` : ''}faol ishtirok etdi.`;
    default: return `${course} kursini ${hours}muvaffaqiyatli tamomladi.`;
  }
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/** 2026-12-14 → "14-dekabr, 2026-yil" */
export function certDate(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  return `${Number(m[3])}-${MONTHS[Number(m[2]) - 1]}, ${m[1]}-yil`;
}

/** Sertifikatning ommaviy havolasi (QR-kod ham shu manzilni ochadi): /sertifikat/AJTC-35QC */
export const verifyPath = (code: string) => `/sertifikat/${encodeURIComponent(code)}`;

export const DEFAULT_SIGNERS: Signer[] = [{ name: '', role: 'Direktor' }];

export const emptyCert = (): CertData => ({
  fullName: '',
  direction: 'talim',
  type: 'completion',
  course: '',
  hours: null,
  grade: '',
  startDate: '',
  issueDate: new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10),
  signers: DEFAULT_SIGNERS.map(s => ({ ...s })),
});

/* ---------------- Tekshirish (server ham, forma ham) ---------------- */

const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;
const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function sanitizeCert(input: Record<string, unknown>, opts: { nameRequired?: boolean } = {}): { ok: true; value: CertData } | { ok: false; error: string } {
  const fullName = clean(input.fullName, 80);
  const direction = String(input.direction ?? '') as CertDirection;
  const type = String(input.type ?? 'completion') as CertType;
  const course = clean(input.course, 120);
  const hoursRaw = input.hours === '' || input.hours == null ? null : Number(input.hours);
  const grade = clean(input.grade, 40);
  const startDate = String(input.startDate ?? '');
  const issueDate = String(input.issueDate ?? '');
  const signers = (Array.isArray(input.signers) ? input.signers : [])
    .slice(0, 2)
    .map(s => ({ name: clean((s as Signer)?.name, 60), role: clean((s as Signer)?.role, 60) }))
    .filter(s => s.name || s.role);

  if (opts.nameRequired !== false && fullName.length < 3) return { ok: false, error: 'Ism-familiyani toʻliq kiriting.' };
  if (!CERT_THEMES[direction]) return { ok: false, error: 'Yoʻnalishni tanlang.' };
  if (!CERT_TYPES.some(t => t.value === type)) return { ok: false, error: 'Sertifikat turini tanlang.' };
  if (course.length < 2) return { ok: false, error: 'Kurs yoki dastur nomini kiriting.' };
  if (hoursRaw !== null && (!Number.isFinite(hoursRaw) || hoursRaw < 1 || hoursRaw > 2000)) return { ok: false, error: 'Soatlar soni 1–2000 oraligʻida boʻlsin.' };
  if (!DATE_RX.test(issueDate)) return { ok: false, error: 'Berilgan sanani kiriting.' };
  if (startDate && (!DATE_RX.test(startDate) || startDate > issueDate)) return { ok: false, error: 'Boshlanish sanasi berilgan sanadan keyin boʻlmasin.' };
  if (!signers.length || !signers[0].name) return { ok: false, error: 'Kamida bitta imzo qoʻyuvchining ismini kiriting.' };

  return { ok: true, value: { fullName, direction, type, course, hours: hoursRaw === null ? null : Math.round(hoursRaw), grade, startDate, issueDate, signers } };
}

/** Bir nechta ism (har qatorda bittadan) */
export function parseNames(text: string) {
  return [...new Set(text.split(/\r?\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s.length >= 3))].slice(0, 200);
}
