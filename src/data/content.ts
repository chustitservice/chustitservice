/**
 * Saytning barcha matnlari shu faylda.
 *
 * `demo: true` belgisi — NAMUNA maʼlumot. Dev rejimida "Namuna" yorligʻi bilan koʻrinadi,
 * production build'da esa avtomatik yashiriladi. Haqiqiy maʼlumot kiritgach `demo` ni olib tashlang.
 * Boʻsh qoldirilgan havolalar (url: '') saytda koʻrsatilmaydi.
 */

export type Demo = { demo?: boolean };

export const company = {
  name: 'Chust IT Servis',
  legal: 'Chust IT Servis MCHJ',
  city: 'Chust shahri, Namangan viloyati',
  // TODO: aniq manzil, telefon, pochta va ish vaqtini kiriting
  address: 'Namangan viloyati, Chust shahri',
  phone: '+998 (93) 305-35-08',
  phoneHref: 'tel:+998933053508',
  email: 'chustitservis@gmail.com',
  hours: 'Dushanba – Shanba, 9:00 – 18:00',
  // Davlat roʻyxatidan oʻtganlik guvohnomasidan
  stir: '311 381 787',
  legalAddress: 'Namangan viloyati, Chust tumani, Varzik, Bolo MFY, Mustaqillik koʻchasi, 22-uy',
  map: {
    lat: 40.98414727,
    lng: 71.23057507,
    // Google Maps → Ulashish → Xaritani joylashtirish (src qiymati)
    embed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3011.8782259790423!2d71.23057507585705!3d40.98414727135361!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x38bb2b41290bcffd%3A0xee045595c8007389!2sChust%20IT%20School!5e0!3m2!1sru!2s!4v1797140003371!5m2!1sru!2s',
    link: 'https://www.google.com/maps/search/?api=1&query=40.98414727,71.23057507',
  },
};

export const hero = {
  title: 'Raqamli yechimlar Chustdan boshlanadi',
  lead: 'Davlat va xususiy tashkilotlar uchun dasturlar va axborot tizimlari yaratamiz, ularni himoyalaymiz — va bu ishni qila oladigan mutaxassislarni Chustning oʻzida tayyorlaymiz.',
};

export const mission =
  'Biz faqat oʻquv markazi emasmiz. Maqsadimiz — dasturiy mahsulotlar ishlab chiqaruvchi, axborot xavfsizligi xizmatlarini koʻrsatuvchi va davlat hamda xususiy tashkilotlar uchun raqamli yechimlar yaratuvchi IT-kompaniyaga aylanish.';

export const socials: { label: string; url: string }[] = [
  { label: 'Telegram', url: '' }, // masalan: https://t.me/kanal_nomi
  { label: 'Instagram', url: '' },
  { label: 'YouTube', url: '' },
  { label: 'LinkedIn', url: '' },
];

export const navLinks = [
  { to: '/xizmatlar', label: 'Xizmatlar' },
  { to: '/akademiya', label: 'Akademiya' },
  { to: '/hamkorlik', label: 'Hamkorlik' },
  { to: '/natijalar', label: 'Natijalar' },
  { to: '/jamoa', label: 'Jamoa' },
  { to: '/haqida', label: 'Biz haqimizda' },
] as const;

/* ---------------- Yoʻnalishlar ---------------- */

export type ServiceKey = 'talim' | 'xavfsizlik' | 'dastur' | 'tizim';

export type Direction = {
  key: ServiceKey;
  short: string;
  title: string;
  lead: string;
  items: string[];
  forWhom: string;
  outcome: string;
  tone: 'light' | 'ink' | 'cobalt' | 'saffron';
};

export const directions: Direction[] = [
  {
    key: 'talim',
    short: 'IT taʼlim',
    title: 'IT taʼlim va kadrlar tayyorlash',
    lead: 'Boshlangʻich savodxonlikdan zamonaviy IT kasblarigacha — amaliy loyihalar orqali oʻqitamiz.',
    items: [
      'Kompyuter savodxonligi',
      'Frontend va Backend dasturlash',
      'Kiberxavfsizlik',
      'Kompyuter grafikasi',
      'Sunʼiy intellekt va No-Code texnologiyalari',
      'Robototexnika va zamonaviy IT kasblari',
    ],
    forWhom: 'Maktab oʻquvchilari, talabalar, kasb oʻzgartirmoqchi boʻlganlar va tashkilot xodimlari.',
    outcome: 'Real loyihalardan iborat portfolio va ishga tayyor amaliy koʻnikmalar.',
    tone: 'light',
  },
  {
    key: 'xavfsizlik',
    short: 'Kiberxavfsizlik',
    title: 'Axborot xavfsizligi va kiberxavfsizlik',
    lead: 'Tizimlaringizdagi zaif nuqtalarni topamiz, himoyani mustahkamlaymiz va hodisalarni tahlil qilamiz.',
    items: [
      'Axborot tizimlari xavfsizligini taʼminlash',
      'Tarmoq va serverlar xavfsizligi',
      'Axborot xavfsizligi auditi',
      'Kiberhodisalarni aniqlash va tahlil qilish',
      'Raqamli kriminalistika va OSINT',
    ],
    forWhom: 'Davlat idoralari, bank va moliya, taʼlim va tibbiyot muassasalari, maʼlumot saqlovchi har qanday biznes.',
    outcome: 'Zaifliklar va ularni yopish rejasi yozilgan hisobot, mustahkamlangan infratuzilma.',
    tone: 'ink',
  },
  {
    key: 'dastur',
    short: 'Dasturiy mahsulotlar',
    title: 'Dasturiy mahsulotlar ishlab chiqish',
    lead: 'Gʻoyadan ishga tushirishgacha: tashkilotingiz jarayonlariga mos dasturlar yaratamiz.',
    items: [
      'Web-platformalar va veb-saytlar',
      'Mobil ilovalar',
      'CRM va ERP tizimlari',
      'Maxsus dasturiy taʼminotlar',
      'Sunʼiy intellekt asosidagi yechimlar',
    ],
    forWhom: 'Savdo, xizmat koʻrsatish va ishlab chiqarish korxonalari, startaplar, taʼlim markazlari.',
    outcome: 'Ishlab turgan mahsulot, manba kodi, hujjatlar va qoʻllab-quvvatlash.',
    tone: 'cobalt',
  },
  {
    key: 'tizim',
    short: 'Axborot tizimlari',
    title: 'Avtomatlashtirilgan axborot tizimlari',
    lead: 'Qogʻozbozlikni kamaytirib, idoralar oʻrtasidagi maʼlumot almashinuvini tezlashtiramiz.',
    items: [
      'Davlat va xususiy tashkilotlar uchun axborot tizimlari',
      'Elektron hujjat aylanishi',
      'Jarayonlarni avtomatlashtirish',
      'Monitoring va nazorat platformalari',
      'Idoralararo integratsiyalashgan tizimlar',
    ],
    forWhom: 'Hokimliklar, vazirlik va idoralarning hududiy boʻlinmalari, yirik korxonalar.',
    outcome: 'Jarayonlar raqamlashtirilgan, hisobotlar avtomatik, maʼlumotlar bir joyda.',
    tone: 'saffron',
  },
];

export const knifePrinciples = [
  { title: 'Aniqlik', text: 'Audit va penetratsion testlar orqali zaif nuqtani taxmin bilan emas, dalil bilan topamiz.' },
  { title: 'Mustahkamlik', text: 'Tarmoq, server va axborot tizimlarini qatlamma-qatlam himoyalaymiz.' },
  { title: 'Tezkorlik', text: 'Kiberhodisa yuz berganda uni aniqlaymiz, tahlil qilamiz va izlarini raqamli kriminalistika bilan tiklaymiz.' },
];

/* ---------------- Akademiya ---------------- */

export type Course = Demo & { name: string; audience: string; about: string; topics: string[]; image?: string };

// TODO: mavzular roʻyxatini oʻquv dasturingiz bilan solishtirib chiqing
export const courses: Course[] = [
  {
    name: 'Kompyuter savodxonligi',
    audience: 'Maktab oʻquvchilari va kattalar uchun',
    about: 'Kompyuter bilan ishonchli ishlashni noldan oʻrganasiz: hujjatlar, jadvallar, internet va xavfsiz foydalanish.',
    topics: ['Operatsion tizim asoslari', 'Word, Excel, PowerPoint', 'Internet va elektron pochta', 'Shaxsiy maʼlumotlarni himoyalash'],
  },
  {
    name: 'Frontend va Backend dasturlash',
    audience: 'Veb-dasturchi boʻlmoqchilar uchun',
    about: 'Saytning koʻrinadigan qismidan tortib server va maʼlumotlar bazasigacha — toʻliq veb-ilova yaratishni oʻrganasiz.',
    topics: ['HTML, CSS, JavaScript', 'React', 'Node.js va REST API', 'Maʼlumotlar bazalari', 'Git va jamoaviy ish'],
  },
  {
    name: 'Kiberxavfsizlik',
    audience: 'Tarmoq va tizimlar himoyasiga qiziquvchilar uchun',
    about: 'Hujumlar qanday ishlashini va ulardan qanday himoyalanishni amaliy laboratoriyalarda oʻrganasiz.',
    topics: ['Tarmoq asoslari', 'Linux', 'Zaifliklarni aniqlash', 'Hodisalarni tahlil qilish', 'OSINT asoslari'],
  },
  {
    name: 'Kompyuter grafikasi',
    audience: 'Dizayn va vizual ijod uchun',
    about: 'Logotip, banner va ijtimoiy tarmoqlar uchun dizaynni professional dasturlarda yaratasiz.',
    topics: ['Kompozitsiya va rang', 'Rastr va vektor grafika', 'Brending asoslari', 'Portfolio tayyorlash'],
  },
  {
    name: 'Sunʼiy intellekt va No-Code',
    audience: 'Kod yozmasdan avtomatlashtirish uchun',
    about: 'AI vositalari va No-Code platformalar yordamida ish jarayonlarini tezlashtirishni oʻrganasiz.',
    topics: ['AI yordamchilar bilan ishlash', 'Prompt yozish', 'No-Code ilovalar', 'Jarayonlarni avtomatlashtirish'],
  },
  {
    name: 'Robototexnika',
    audience: 'Bolalar va oʻsmirlar uchun',
    about: 'Robotlarni yigʻish va dasturlash orqali muhandislik fikrlashni rivojlantirasiz.',
    topics: ['Elektronika asoslari', 'Sensorlar va motorlar', 'Bloklar bilan dasturlash', 'Musobaqa loyihalari'],
  },
];

export const teaching = [
  { title: 'Amaliyot birinchi', text: 'Har bir mavzu kichik loyiha bilan mustahkamlanadi — nazariya faqat kerakli darajada.' },
  { title: 'Kichik guruhlar', text: 'Mentor har bir oʻquvchining kodini va ishini koʻrib chiqishga ulguradi.' },
  { title: 'Real vazifalar', text: 'Kurs oxirida kompaniyamiz loyihalariga oʻxshash vazifa ustida ishlaysiz.' },
  { title: 'Ishga yoʻnaltirish', text: 'Rezyume, portfolio va suhbatga tayyorlanishda yordam beramiz.' },
];

/* ---------------- Natijalar ---------------- */

export type Stat = Demo & { value: number; suffix?: string; label: string };

// TODO: haqiqiy koʻrsatkichlar bilan almashtiring va demo ni olib tashlang
export const stats: Stat[] = [
  { value: 500, suffix: '+', label: 'oʻquvchi kurslarimizni tamomlagan', demo: true },
  { value: 40, suffix: '+', label: 'dasturiy loyiha topshirilgan', demo: true },
  { value: 25, suffix: '', label: 'tashkilotda xavfsizlik auditi oʻtkazilgan', demo: true },
  { value: 12, suffix: '', label: 'mutaxassisdan iborat jamoa', demo: true },
];

export type CaseStudy = Demo & {
  image?: string;
  title: string;
  client: string;
  service: ServiceKey;
  problem: string;
  solution: string;
  result: string;
};

// TODO: haqiqiy loyihalaringiz bilan almashtiring
export const cases: CaseStudy[] = [
  {
    title: 'Elektron hujjat aylanishi tizimi',
    client: 'Tuman hokimligi',
    service: 'tizim',
    problem: 'Xatlar va topshiriqlar qogʻozda yurib, ijro muddati nazorat qilinmasdi.',
    solution: 'Boʻlimlar oʻrtasida elektron hujjat aylanishi va ijro nazorati moduli joriy etildi.',
    result: 'Topshiriqlar holati real vaqtda koʻrinadi, muddati oʻtganlar avtomatik belgilanadi.',
    demo: true,
  },
  {
    title: 'Tarmoq xavfsizligi auditi',
    client: 'Xususiy klinika',
    service: 'xavfsizlik',
    problem: 'Bemorlar maʼlumotlari saqlanadigan tarmoq himoyasi hech qachon tekshirilmagan.',
    solution: 'Tashqi va ichki tarmoq auditi, zaifliklarni yopish rejasi va xodimlar uchun treninglar.',
    result: 'Kritik zaifliklar yopildi, zaxira nusxa va kirish nazorati tartibga solindi.',
    demo: true,
  },
  {
    title: 'Oʻquv markazi uchun CRM',
    client: 'Oʻquv markazi',
    service: 'dastur',
    problem: 'Oʻquvchilar, toʻlovlar va guruhlar Excel jadvallarida tarqoq yuritilardi.',
    solution: 'Guruhlar, davomat, toʻlovlar va SMS-eslatmalarni birlashtiruvchi veb-CRM.',
    result: 'Maʼmuriy ishga ketadigan vaqt sezilarli kamaydi, qarzdorlik nazoratga olindi.',
    demo: true,
  },
  {
    title: 'Xodimlar uchun raqamli savodxonlik',
    client: 'Davlat muassasasi',
    service: 'talim',
    problem: 'Xodimlar elektron tizimlar va xavfsiz ishlash qoidalarini bilmasdi.',
    solution: 'Ish joyida oʻtkaziladigan amaliy kurs va fishingga qarshi mashgʻulotlar.',
    result: 'Xodimlar elektron tizimlarda mustaqil ishlay boshladi.',
    demo: true,
  },
];

export const sectors = [
  'Davlat idoralari',
  'Taʼlim muassasalari',
  'Tibbiyot',
  'Savdo va xizmat koʻrsatish',
  'Ishlab chiqarish',
  'Startaplar',
];

/* ---------------- Jamoa ---------------- */

export type Member = Demo & { name: string; role: string; focus: string; photo?: string };

// TODO: jamoa aʼzolarining ismi, lavozimi va rasmini (public/team/ papkasiga) qoʻying
export const leadership: Member[] = [
  { name: 'Ism Familiya', role: 'Direktor', focus: 'Kompaniya strategiyasi va hamkorlik', demo: true },
  { name: 'Ism Familiya', role: 'Taʼlim boʻyicha rahbar', focus: 'Oʻquv dasturlari va mentorlar', demo: true },
  { name: 'Ism Familiya', role: 'Kiberxavfsizlik boʻlimi rahbari', focus: 'Audit va hodisalar tahlili', demo: true },
  { name: 'Ism Familiya', role: 'Dasturlash boʻlimi rahbari', focus: 'Arxitektura va ishlab chiqish', demo: true },
];

export const team: Member[] = [
  { name: 'Ism Familiya', role: 'Frontend dasturchi', focus: 'React, interfeyslar', demo: true },
  { name: 'Ism Familiya', role: 'Backend dasturchi', focus: 'API va maʼlumotlar bazalari', demo: true },
  { name: 'Ism Familiya', role: 'Mobil dasturchi', focus: 'Android va iOS', demo: true },
  { name: 'Ism Familiya', role: 'Xavfsizlik tahlilchisi', focus: 'Penetratsion testlar', demo: true },
  { name: 'Ism Familiya', role: 'UI/UX dizayner', focus: 'Interfeys va brending', demo: true },
  { name: 'Ism Familiya', role: 'Loyiha menejeri', focus: 'Muddatlar va mijozlar bilan aloqa', demo: true },
  { name: 'Ism Familiya', role: 'Mentor', focus: 'Kompyuter savodxonligi', demo: true },
  { name: 'Ism Familiya', role: 'Mentor', focus: 'Robototexnika', demo: true },
];

export const values = [
  { title: 'Hunarmandlik', text: 'Chust ustalari pichoqni shoshilmasdan, puxta yasaydi. Biz ham kodni shunday yozamiz.' },
  { title: 'Ochiqlik', text: 'Mijoz har bosqichda nima qilinayotganini koʻradi va natijani oʻzi tekshira oladi.' },
  { title: 'Xavfsizlik standart sifatida', text: 'Har bir loyihada himoya boshidan rejalashtiriladi, keyinga qoldirilmaydi.' },
  { title: 'Mahalliy kadrlar', text: 'Hududimizdagi yoshlarni tayyorlab, ularni oʻz jamoamizga va hamkorlarga olib kiramiz.' },
];

/* ---------------- Biz haqimizda ---------------- */

export type Milestone = Demo & { year: string; title: string; text: string };

// TODO: kompaniya tarixidagi haqiqiy sanalar
export const milestones: Milestone[] = [
  { year: '20XX', title: 'Kompaniya tashkil etildi', text: 'Chustda kompyuter savodxonligi va dasturlash kurslari bilan ish boshladik.', demo: true },
  { year: '20XX', title: 'Birinchi buyurtma loyihasi', text: 'Mahalliy tashkilot uchun birinchi veb-platformani topshirdik.', demo: true },
  { year: '20XX', title: 'Kiberxavfsizlik yoʻnalishi', text: 'Audit va axborot xavfsizligi xizmatlarini koʻrsata boshladik.', demo: true },
  { year: '20XX', title: 'Axborot tizimlari', text: 'Davlat va xususiy tashkilotlar uchun avtomatlashtirilgan tizimlar yaratishga oʻtdik.', demo: true },
];

/* ---------------- Rasmiy hujjatlar ---------------- */

export type Doc = Demo & {
  title: string;
  issuer: string;
  number: string;
  date: string;
  text: string;
  image: string;
  file?: string;
  verifyUrl?: string;
};

export const documents: Doc[] = [
  {
    title: 'IT Park rezidenti',
    issuer: 'Dasturiy mahsulotlar va axborot texnologiyalari texnologik parki direksiyasi',
    number: '№3170',
    date: '16.08.2024',
    text: 'Texnopark rezidentlarining Yagona reestriga kiritilgan. Asos: direksiyaning 2024-yil 16-avgustdagi №14/23-son qarori.',
    image: '/docs/it-park-rezident-guvohnoma.jpg',
  },
  {
    title: 'Davlat roʻyxatidan oʻtganlik guvohnomasi',
    issuer: 'Namangan viloyati, Chust tumani DXM',
    number: '№2419548',
    date: '07.06.2024',
    text: 'Yuridik shaxs — masʼuliyati cheklangan jamiyat sifatida roʻyxatdan oʻtgan. STIR: 311 381 787.',
    image: '/docs/davlat-royxati-guvohnoma.jpg',
    file: '/docs/davlat-royxati-guvohnoma.pdf',
  },
];

/* ---------------- Jarayon va FAQ ---------------- */

export const steps = [
  { title: 'Tahlil', text: 'Tashkilotingiz jarayonlarini oʻrganamiz va vazifani aniq belgilaymiz.' },
  { title: 'Loyihalash', text: 'Tizim arxitekturasi, interfeys va xavfsizlik talablarini kelishamiz.' },
  { title: 'Ishlab chiqish', text: 'Bosqichma-bosqich quramiz va har bosqich natijasini sizga koʻrsatamiz.' },
  { title: 'Joriy etish va qoʻllab-quvvatlash', text: 'Xodimlaringizni oʻqitamiz, tizimni ishga tushiramiz va kuzatib boramiz.' },
];

export const faqProjects = [
  { q: 'Loyiha narxi qanday aniqlanadi?', a: 'Avval vazifani tahlil qilamiz, soʻng ish hajmi, muddat va bosqichlar yozilgan tijorat taklifini yuboramiz. Tahlil uchun toʻlov olinmaydi.' },
  { q: 'Davlat tashkilotlari bilan ishlaysizmi?', a: 'Ha. Shartnoma, hisob-faktura va qonunchilik talab qiladigan hujjatlarni rasmiylashtiramiz.' },
  { q: 'Topshirilgandan keyin tizimni kim qoʻllab-quvvatlaydi?', a: 'Kelishuvga koʻra biz texnik qoʻllab-quvvatlash va yangilanishlarni davom ettiramiz yoki xodimlaringizni oʻqitib, tizimni toʻliq topshiramiz.' },
  { q: 'Maʼlumotlarimiz maxfiyligi qanday taʼminlanadi?', a: 'Ish boshlashdan oldin maxfiylik toʻgʻrisida kelishuv imzolanadi. Maʼlumotlarga faqat loyihadagi mutaxassislar kiradi.' },
];

export const faqAcademy = [
  { q: 'Kurslar narxi qancha?', a: 'Narx kurs va guruh turiga bogʻliq. Soʻrov qoldiring — menejer joriy narx va chegirmalarni aytadi.' },
  { q: 'Oldindan bilim kerakmi?', a: 'Koʻpchilik kurslarimiz noldan boshlanadi. Kerak boʻlsa, avval qisqa suhbat orqali darajangizni aniqlaymiz.' },
  { q: 'Darslar qachon boʻladi?', a: 'Ertalabki, tushdan keyingi va kechki guruhlar bor. Qulay vaqtni soʻrovda koʻrsating.' },
  { q: 'Kurs oxirida nima olaman?', a: 'Oʻzingiz bajargan loyihalardan iborat portfolio va kursni tamomlaganlik haqida hujjat.' },
];

/* ---------------- Aloqa formasi ---------------- */

export const leadServices: { key: ServiceKey; title: string; hint: string }[] = [
  { key: 'talim', title: 'Kursga yozilish', hint: 'Oʻzim yoki farzandim uchun' },
  { key: 'xavfsizlik', title: 'Kiberxavfsizlik', hint: 'Audit, himoya, hodisa tahlili' },
  { key: 'dastur', title: 'Dasturiy mahsulot', hint: 'Sayt, ilova, CRM' },
  { key: 'tizim', title: 'Axborot tizimi', hint: 'Avtomatlashtirish, EHA' },
];

export const budgets = ['Hali bilmayman', '10 mln soʻmgacha', '10–50 mln soʻm', '50–150 mln soʻm', '150 mln soʻmdan ortiq'];
export const deadlines = ['Shoshilinch', '1 oy ichida', '1–3 oy', '3 oydan ortiq', 'Muddat yoʻq'];
export const studyTimes = ['Ertalab', 'Tushdan keyin', 'Kechqurun', 'Dam olish kunlari'];
export const contactChannels = ['Qoʻngʻiroq', 'Telegram'] as const;

/* ---------------- Davlat tashkilotlari bilan hamkorlik (/hamkorlik) ---------------- */

export const partnership = {
  title: 'Davlat tashkilotlari bilan hamkorlik',
  lead: 'Chust tumanida aholini zamonaviy IT kasblariga oʻqitish, yoshlar va xotin-qizlarning kasbiy salohiyatini oshirish hamda bandligini taʼminlash boʻyicha loyihalarni davlat tashkilotlari va mahalliy idoralar bilan birga amalga oshiramiz.',
  audiences: ['Ishsiz fuqarolar', 'Yoshlar', 'Xotin-qizlar', 'Ijtimoiy himoyaga muhtoj oilalar aʼzolari'],
  partners: [
    {
      name: 'Bandlik organlari',
      title: 'Vaucher asosida oʻqitish',
      text: 'Ishsiz fuqarolar davlat tomonidan belgilangan vaucher mexanizmi asosida talab yuqori boʻlgan zamonaviy kasblarga oʻqitiladi. Ular IT sohasida kasbiy bilim va amaliy koʻnikmalarni egallab, mehnat bozorida raqobatbardosh mutaxassisga aylanadi.',
    },
    {
      name: 'PQ-49-son qaror ijrosi',
      title: 'Ijtimoiy qoʻllab-quvvatlashga muhtoj aholi uchun raqamli taʼlim',
      text: 'Oʻzbekiston Respublikasi Prezidentining 2026-yil 5-fevraldagi PQ-49-son qarorida belgilangan vazifalar doirasida ijtimoiy qoʻllab-quvvatlashga muhtoj aholini zamonaviy kasblarga oʻqitamiz, raqamli savodxonligini oshiramiz va bandligiga koʻmaklashamiz. Bu yoʻnalishda Raqamli taʼlimni rivojlantirish markazi, Yoshlar ishlari agentligining tuman boʻlimi, tuman hokimligi va mahalla tizimi bilan birga ishlaymiz.',
    },
    {
      name: 'Yoshlar ishlari agentligi',
      title: 'Yoshlarni IT kasblariga yoʻnaltirish',
      text: 'Yoshlarni zamonaviy IT kasblariga yoʻnaltiramiz, bilim va koʻnikmalarini rivojlantiramiz, iqtidorli hamda ishsiz yoshlarni kasbga oʻqitib, keyinchalik ishga joylashishiga koʻmaklashamiz.',
    },
    {
      name: 'Raqamli taʼlimni rivojlantirish markazi',
      title: 'Raqamli taʼlimni ommalashtirish',
      text: 'Zamonaviy taʼlim texnologiyalarini joriy etish, IT yoʻnalishlarida oʻquv dasturlarini rivojlantirish va aholining raqamli savodxonligini oshirish boʻyicha birgalikda tashabbuslar ilgari suramiz.',
    },
    {
      name: 'Tuman hokimligi va mahalla tizimi',
      title: 'Mahallalarda manzilli ish',
      text: 'Mahallalardagi ishsiz fuqarolar, yoshlar, xotin-qizlar va ijtimoiy himoyaga muhtoj oilalar aʼzolarini aniqlab, ularni oʻquv dasturlariga jalb qilamiz, kasbga yoʻnaltiramiz va oʻqishni tamomlagach ishga joylashishiga koʻmaklashamiz.',
    },
  ],
  programs: [
    'Kompyuter savodxonligi',
    'Frontend va Backend dasturlash',
    'Kompyuter grafikasi va dizayn',
    'Kiberxavfsizlik va axborot xavfsizligi',
    'Sunʼiy intellekt texnologiyalari',
    'No-Code texnologiyalari',
    'Tarmoq va tizim administratsiyasi',
    'Dasturiy mahsulotlar ishlab chiqish',
  ],
  results: 'Hududda raqamli taʼlim imkoniyatlarini kengaytirish, malakali IT mutaxassislarini tayyorlash, ishsizlikni kamaytirish, yoshlar va xotin-qizlarning iqtisodiy faolligini oshirish hamda ularning barqaror daromad manbaiga ega boʻlishiga koʻmaklashish.',
  mission: 'Taʼlim, innovatsiya va raqamli texnologiyalar orqali hududning ijtimoiy-iqtisodiy rivojlanishiga munosib hissa qoʻshishni maqsad qilganmiz.',
  slogan: 'Raqamli taʼlim, zamonaviy kasb va barqaror kelajak sari',
};
