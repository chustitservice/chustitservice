/**
 * Kontent sxemasi — admin panel ham, server ham shundan foydalanadi.
 * Yangi boʻlim qoʻshish uchun shu yerga kolleksiya yozish kifoya:
 * admin panelda tahrirlash formasi avtomatik paydo boʻladi.
 */

export type FieldType = 'text' | 'textarea' | 'number' | 'list' | 'select' | 'image' | 'url';

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  help?: string;
  max?: number;
  /** Faqat oʻqish uchun (masalan, yoʻnalish kaliti) */
  readonly?: boolean;
};

export type CollectionDef = {
  key: string;
  title: string;
  /** Roʻyxatda koʻrinadigan asosiy maydon */
  titleField: string;
  subtitleField?: string;
  imageField?: string;
  fields: Field[];
  /** Element qoʻshish/oʻchirish mumkin emas (masalan, doʻppining toʻrt yoʻnalishi) */
  fixed?: boolean;
  group: 'Asosiy' | 'Akademiya' | 'Natijalar' | 'Kompaniya';
  hint?: string;
};

const SERVICE_OPTIONS = [
  { value: 'talim', label: 'IT taʼlim' },
  { value: 'xavfsizlik', label: 'Kiberxavfsizlik' },
  { value: 'dastur', label: 'Dasturiy mahsulotlar' },
  { value: 'tizim', label: 'Axborot tizimlari' },
];

export const collections: CollectionDef[] = [
  {
    key: 'directions', title: 'Yoʻnalishlar', titleField: 'title', subtitleField: 'short', group: 'Asosiy', fixed: true,
    hint: 'Doʻppining toʻrt qalampiri — toʻrt yoʻnalish. Ularni qoʻshib yoki oʻchirib boʻlmaydi, faqat tahrirlanadi.',
    fields: [
      { name: 'key', label: 'Kalit', type: 'text', readonly: true },
      { name: 'short', label: 'Qisqa nomi', type: 'text', required: true, max: 40 },
      { name: 'title', label: 'Toʻliq nomi', type: 'text', required: true, max: 80 },
      { name: 'lead', label: 'Qisqa tavsif', type: 'textarea', required: true, max: 300 },
      { name: 'items', label: 'Xizmatlar roʻyxati', type: 'list', help: 'Har bir qatorga bitta xizmat' },
      { name: 'forWhom', label: 'Kimlar uchun', type: 'textarea', max: 300 },
      { name: 'outcome', label: 'Natijada olasiz', type: 'textarea', max: 300 },
      {
        name: 'tone', label: 'Kartochka rangi', type: 'select',
        options: [{ value: 'light', label: 'Oq' }, { value: 'ink', label: 'Toʻq' }, { value: 'cobalt', label: 'Koʻk' }, { value: 'saffron', label: 'Sariq' }],
      },
    ],
  },
  {
    key: 'principles', title: 'Xavfsizlik tamoyillari', titleField: 'title', group: 'Asosiy',
    hint: 'Pichoq boʻlimida koʻrinadigan uchta tamoyil.',
    fields: [
      { name: 'title', label: 'Sarlavha', type: 'text', required: true, max: 40 },
      { name: 'text', label: 'Matn', type: 'textarea', required: true, max: 300 },
    ],
  },
  {
    key: 'steps', title: 'Ish jarayoni', titleField: 'title', group: 'Asosiy',
    fields: [
      { name: 'title', label: 'Bosqich nomi', type: 'text', required: true, max: 60 },
      { name: 'text', label: 'Tavsif', type: 'textarea', required: true, max: 300 },
    ],
  },
  {
    key: 'sectors', title: 'Sohalar', titleField: 'name', group: 'Asosiy',
    fields: [{ name: 'name', label: 'Soha', type: 'text', required: true, max: 60 }],
  },
  {
    key: 'courses', title: 'Kurslar', titleField: 'name', subtitleField: 'audience', imageField: 'image', group: 'Akademiya',
    fields: [
      { name: 'name', label: 'Kurs nomi', type: 'text', required: true, max: 80 },
      { name: 'audience', label: 'Kimlar uchun', type: 'text', required: true, max: 120 },
      { name: 'about', label: 'Tavsif', type: 'textarea', required: true, max: 600 },
      { name: 'topics', label: 'Mavzular', type: 'list', help: 'Har bir qatorga bitta mavzu' },
      { name: 'image', label: 'Rasm', type: 'image' },
    ],
  },
  {
    key: 'teaching', title: 'Oʻqitish usuli', titleField: 'title', group: 'Akademiya',
    fields: [
      { name: 'title', label: 'Sarlavha', type: 'text', required: true, max: 60 },
      { name: 'text', label: 'Matn', type: 'textarea', required: true, max: 300 },
    ],
  },
  {
    key: 'faq', title: 'Savol-javoblar', titleField: 'q', subtitleField: 'group', group: 'Akademiya',
    fields: [
      { name: 'group', label: 'Boʻlim', type: 'select', required: true, options: [{ value: 'projects', label: 'Loyihalar / Aloqa' }, { value: 'academy', label: 'Akademiya' }] },
      { name: 'q', label: 'Savol', type: 'text', required: true, max: 160 },
      { name: 'a', label: 'Javob', type: 'textarea', required: true, max: 800 },
    ],
  },
  {
    key: 'stats', title: 'Raqamlar', titleField: 'label', subtitleField: 'value', group: 'Natijalar',
    fields: [
      { name: 'value', label: 'Qiymat', type: 'number', required: true },
      { name: 'suffix', label: 'Qoʻshimcha belgi', type: 'text', max: 4, help: 'Masalan: +' },
      { name: 'label', label: 'Izoh', type: 'text', required: true, max: 80 },
    ],
  },
  {
    key: 'cases', title: 'Loyihalar', titleField: 'title', subtitleField: 'client', imageField: 'image', group: 'Natijalar',
    fields: [
      { name: 'title', label: 'Loyiha nomi', type: 'text', required: true, max: 100 },
      { name: 'client', label: 'Mijoz', type: 'text', required: true, max: 100 },
      { name: 'service', label: 'Yoʻnalish', type: 'select', required: true, options: SERVICE_OPTIONS },
      { name: 'problem', label: 'Vazifa', type: 'textarea', required: true, max: 400 },
      { name: 'solution', label: 'Yechim', type: 'textarea', required: true, max: 400 },
      { name: 'result', label: 'Natija', type: 'textarea', required: true, max: 400 },
      { name: 'image', label: 'Muqova rasmi', type: 'image' },
    ],
  },
  {
    key: 'members', title: 'Jamoa', titleField: 'name', subtitleField: 'role', imageField: 'photo', group: 'Kompaniya',
    fields: [
      { name: 'group', label: 'Guruh', type: 'select', required: true, options: [{ value: 'leadership', label: 'Rahbariyat' }, { value: 'team', label: 'Mutaxassislar' }] },
      { name: 'name', label: 'Ism familiya', type: 'text', required: true, max: 80 },
      { name: 'role', label: 'Lavozim', type: 'text', required: true, max: 80 },
      { name: 'focus', label: 'Yoʻnalishi', type: 'text', max: 120 },
      { name: 'photo', label: 'Rasm', type: 'image', help: 'Vertikal (4:5) rasm tavsiya etiladi' },
    ],
  },
  {
    key: 'values', title: 'Qadriyatlar', titleField: 'title', group: 'Kompaniya',
    fields: [
      { name: 'title', label: 'Sarlavha', type: 'text', required: true, max: 60 },
      { name: 'text', label: 'Matn', type: 'textarea', required: true, max: 300 },
    ],
  },
  {
    key: 'documents', title: 'Hujjatlar', titleField: 'title', subtitleField: 'number', imageField: 'image', group: 'Kompaniya',
    hint: 'Guvohnoma, litsenziya va sertifikatlar — saytda “Rasmiy hujjatlar” boʻlimida koʻrinadi.',
    fields: [
      { name: 'title', label: 'Nomi', type: 'text', required: true, max: 80, help: 'Masalan: IT Park rezidenti' },
      { name: 'issuer', label: 'Kim tomonidan berilgan', type: 'text', required: true, max: 160 },
      { name: 'number', label: 'Raqami', type: 'text', max: 40 },
      { name: 'date', label: 'Sanasi', type: 'text', max: 20, help: 'KK.OO.YYYY' },
      { name: 'text', label: 'Qisqa izoh', type: 'textarea', max: 300 },
      { name: 'image', label: 'Hujjat rasmi', type: 'image', required: true },
      { name: 'file', label: 'PDF havolasi', type: 'url', help: 'Ixtiyoriy: hujjatning PDF nusxasi' },
      { name: 'verifyUrl', label: 'Tekshirish havolasi', type: 'url', help: 'Ixtiyoriy: hujjatni rasmiy saytda tekshirish manzili (QR koddagi havola)' },
    ],
  },
  {
    key: 'milestones', title: 'Tarix', titleField: 'title', subtitleField: 'year', group: 'Kompaniya',
    fields: [
      { name: 'year', label: 'Yil', type: 'text', required: true, max: 12 },
      { name: 'title', label: 'Sarlavha', type: 'text', required: true, max: 80 },
      { name: 'text', label: 'Matn', type: 'textarea', required: true, max: 300 },
    ],
  },
];

export const collectionKeys = collections.map(c => c.key);
export const getCollection = (key: string) => collections.find(c => c.key === key);

/** Bitta hujjatli sozlamalar */
export const settingsFields: { section: string; fields: Field[] }[] = [
  {
    section: 'Kompaniya',
    fields: [
      { name: 'name', label: 'Qisqa nomi', type: 'text', required: true, max: 60 },
      { name: 'legal', label: 'Yuridik nomi', type: 'text', required: true, max: 80 },
      { name: 'address', label: 'Manzil', type: 'text', required: true, max: 160 },
      { name: 'phone', label: 'Telefon', type: 'text', required: true, max: 32, help: 'Masalan: +998 (69) 123-45-67' },
      { name: 'email', label: 'Elektron pochta', type: 'text', required: true, max: 80 },
      { name: 'hours', label: 'Ish vaqti', type: 'text', max: 80 },
    ],
  },
  {
    section: 'Rekvizitlar',
    fields: [
      { name: 'stir', label: 'STIR', type: 'text', max: 20 },
      { name: 'legalAddress', label: 'Yuridik manzil', type: 'text', max: 200 },
    ],
  },
  {
    section: 'Bosh sahifa matnlari',
    fields: [
      { name: 'heroTitle', label: 'Asosiy sarlavha', type: 'text', required: true, max: 80 },
      { name: 'heroLead', label: 'Sarlavha ostidagi matn', type: 'textarea', required: true, max: 300 },
      { name: 'mission', label: 'Strategik maqsad matni', type: 'textarea', required: true, max: 500 },
    ],
  },
  {
    section: 'Xarita',
    fields: [
      { name: 'mapEmbed', label: 'Google Maps embed havolasi', type: 'url', help: 'Google Maps → Ulashish → Xaritani joylashtirish → src="…" ichidagi havola' },
      { name: 'mapLink', label: 'Xaritani ochish havolasi', type: 'url' },
    ],
  },
  {
    section: 'Ijtimoiy tarmoqlar',
    fields: [
      { name: 'telegram', label: 'Telegram', type: 'url', help: 'Boʻsh qoldirilsa saytda koʻrinmaydi' },
      { name: 'instagram', label: 'Instagram', type: 'url' },
      { name: 'youtube', label: 'YouTube', type: 'url' },
      { name: 'linkedin', label: 'LinkedIn', type: 'url' },
    ],
  },
];

export const LEAD_STATUSES = [
  { value: 'new', label: 'Yangi' },
  { value: 'in_progress', label: 'Jarayonda' },
  { value: 'done', label: 'Yakunlangan' },
  { value: 'rejected', label: 'Rad etilgan' },
  { value: 'spam', label: 'Spam' },
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number]['value'];

export const SERVICE_LABELS: Record<string, string> = {
  talim: 'Kursga yozilish',
  xavfsizlik: 'Kiberxavfsizlik',
  dastur: 'Dasturiy mahsulot',
  tizim: 'Axborot tizimi',
  ish: 'Jamoaga qoʻshilish',
};

export const ROLES = [
  { value: 'admin', label: 'Administrator', text: 'Hamma narsa, jumladan foydalanuvchilarni boshqarish' },
  { value: 'editor', label: 'Muharrir', text: 'Kontent, media va soʻrovlar' },
] as const;
export type Role = (typeof ROLES)[number]['value'];

/** Kiruvchi elementni sxema boʻyicha tozalash (server tomonda) */
export function sanitizeItem(def: { fields: Field[] }, input: Record<string, unknown>): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  const out: Record<string, unknown> = {};
  for (const f of def.fields) {
    const v = input[f.name];
    if (f.type === 'number') {
      const n = typeof v === 'number' ? v : Number(v);
      if (v === '' || v === undefined || v === null || Number.isNaN(n)) {
        if (f.required) return { ok: false, error: `"${f.label}" maydoni toʻldirilmagan.` };
        continue;
      }
      out[f.name] = n;
    } else if (f.type === 'list') {
      const arr = Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : [];
      out[f.name] = arr.map(x => String(x).trim().slice(0, 200)).filter(Boolean).slice(0, 50);
    } else {
      const s = typeof v === 'string' ? v.trim() : v == null ? '' : String(v);
      if (f.required && !s) return { ok: false, error: `"${f.label}" maydoni toʻldirilmagan.` };
      if (f.type === 'select' && s && f.options && !f.options.some(o => o.value === s)) return { ok: false, error: `"${f.label}" uchun notoʻgʻri qiymat.` };
      if ((f.type === 'url' || f.type === 'image') && s && !/^https?:\/\//i.test(s) && !s.startsWith('/')) return { ok: false, error: `"${f.label}" havola boʻlishi kerak.` };
      out[f.name] = f.max ? s.slice(0, f.max) : s.slice(0, 5000);
    }
  }
  return { ok: true, value: out };
}
