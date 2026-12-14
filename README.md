# Chust IT Servis — veb-sayt

React 19 + TypeScript + Vite, animatsiyalar: GSAP 3.13 (ScrollTrigger, SplitText, DrawSVG) va Lenis silliq scroll.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173 (sayt + API + admin)
npm run build    # dist/ (sayt) va dist-server/ (server)
npm start        # production server: PORT yoki 3000
```

## Sahifalar

| Manzil | Sahifa |
|---|---|
| `/` | Bosh sahifa |
| `/xizmatlar` | Toʻrt yoʻnalish batafsil, FAQ |
| `/akademiya` | Kurslar, oʻqitish usuli, FAQ |
| `/natijalar` | Raqamlar va loyihalar (filtr bilan) |
| `/jamoa` | Rahbariyat, mutaxassislar, qadriyatlar |
| `/haqida` | Kompaniya tarixi va gʻoyasi |
| `/aloqa` | 3 bosqichli brif-forma, xarita, kontaktlar |
| `/sertifikat/ID` | Sertifikatning ommaviy sahifasi (Coursera/Udemy kabi): `/sertifikat/ABCD-EFGH` — tasdiq, LinkedIn’ga qoʻshish, ulashish, PDF/PNG |
| `/sertifikat` | Sertifikat ID yoki havola boʻyicha tekshirish |

## Namuna maʼlumotlar

`src/data/content.ts` dagi `demo: true` belgili yozuvlar (jamoa, raqamlar, loyihalar, tarix) **namuna**.
Dev rejimida ular "Namuna" yorligʻi bilan koʻrinadi, `npm run build` qilinganda esa avtomatik yashiriladi.
Haqiqiy maʼlumot kiritib, `demo` ni olib tashlang — shunda ular saytda chiqadi.
Jamoa rasmlari: `public/team/ism.jpg` ga qoʻying va `photo: '/team/ism.jpg'` deb yozing.

## Tuzilma

- `src/data/content.ts` — barcha matnlar, kurslar, kontaktlar (tahrir shu yerda)
- `src/components/motifs.tsx` — Chust doʻppisi, mehrob ravoqlari va Chust pichogʻi SVG naqshlari
- `src/components/*` — sahifa boʻlimlari
- `server/app.ts` — barcha API yoʻllari (Hono): kontent, kirish, admin
- `server/lead.ts` — formani tekshirish, bazaga saqlash va Telegramga yuborish
- `server/db.ts`, `server/auth.ts`, `server/cloudinary.ts` — MongoDB, sessiya/parol, rasm imzolari
- `shared/schema.ts` — kontent sxemasi (admin formalari shundan yasaladi)
- `shared/site.ts` — sayt kontentini yigʻish
- `src/admin/*` — admin panel interfeysi
- `server/node.ts` — production server: `dist/` dagi saytni va `/api/*` ni bitta jarayonda beradi
- `render.yaml` — Render Blueprint (hosting sozlamalari)
- `src/pages/*` — sahifalar, `src/lib/transition.tsx` — sahifalararo parda animatsiyasi
- `static-v1/` — birinchi statik versiya (arxiv)
- `src/three/*` — Three.js 3D sahnalar (pastga qarang)

## 3D (Three.js)

Bosh sahifadagi doʻppi emblemasi kuchli qurilmalarda 3D koʻrinishga oʻtadi. Avval SVG "tikilish" animatsiyasi oʻynaydi, keyin baxmal asos va boʻrtib chiqqan ipak iplardan iborat 3D emblema uning oʻrnini egallaydi. Emblema sichqoncha va scroll bilan buriladi.

- `src/three/ThreeStage.tsx` — universal komponent: zaxira (SVG) koʻrsatadi, 3D'ni kerak boʻlganda yuklaydi, xatoda zaxiraga qaytadi
- `src/three/runtime.ts` — renderer, kadr sikli (ekrandan chiqsa toʻxtaydi), oʻlcham, tozalash
- `src/three/capability.ts` — qurilma tekshiruvi: reduced-motion, Save-Data, < 4 GB xotira yoki WebGL2 yoʻq boʻlsa 3D oʻchadi
- `src/three/scenes/doppi.ts` — doʻppi sahnasi (geometriya `motifs.tsx` dagi SVG yoʻllaridan quriladi)
- `src/three/scenes/knife.ts` — "Chust pichogʻidek oʻtkir himoya" boʻlimidagi 3D pichoq: ponasimon poʻlat tigʻ, jez gulband, suyak va kobalt dasta, charm qin. Scroll bilan qindan sugʻuriladi, aks tigʻ boʻylab yuguradi, uchida yaltiraydi

**Pishirilgan teksturalar.** Ravoq jiyagi (boʻlimlar orasidagi tasma) va sahifa oʻtish pardasi ham Three.js'da kashta sifatida render qilingan: zanjir chok, tilla munchoqlar, eshilgan kordon va ularning soyalari. Ular bir marta render qilinib, `public/textures/*.webp` fayllariga saqlangan, shuning uchun sayt ularni oddiy rasm kabi yuklaydi (GPU yuki yoʻq). Scroll qilganda iplar ustidan jilo oʻtadi. Dizayn oʻzgarsa, qayta yaratish uchun `npm run dev` ni ishga tushirib, brauzer konsolida bajaring:

```js
await import('/src/three/bake/trim.ts').then(m => m.bakeAll())
```

Three.js (~146 KB gzip) alohida chunk boʻlib yuklanadi; asosiy bundle'ga atigi ~1 KB qoʻshilgan. Sinash uchun: `?3d=0` — 3D'ni oʻchiradi, `?3d=1` — kuchsiz qurilmada ham yoqadi.

**Yangi sahna qoʻshish:** `src/three/scenes/` da `SceneFactory` ni default eksport qiling (`scene`, `camera`, `update()` qaytaradi), keyin:

```tsx
const loadScene = () => import('../three/scenes/mening-sahnam'); // modul darajasida
<ThreeStage load={loadScene}><ZaxiraSvg /></ThreeStage>
```

## Admin panel

Manzil: `/admin`. Sayt kontentini, soʻrovlarni, rasmlarni va foydalanuvchilarni boshqaradi.

| Boʻlim | Imkoniyatlar |
|---|---|
| Boshqaruv paneli | Soʻrovlar statistikasi (30 kunlik grafik), yoʻnalishlar kesimi, soʻnggi soʻrovlar, “Eʼtibor talab qiladi” roʻyxati, oʻzgarishlar |
| Soʻrovlar | Holat (yangi / jarayonda / yakunlangan / rad / spam), ichki izohlar, qidiruv, filtr, CSV eksport, qoʻngʻiroq va Telegram tugmalari |
| Kontent | Yoʻnalishlar, tamoyillar, jarayon, sohalar, kurslar, oʻqitish usuli, FAQ, raqamlar, loyihalar, jamoa, qadriyatlar, tarix — qoʻshish, tahrirlash, tartibni sudrab oʻzgartirish, saytda koʻrsatish/yashirish |
| Sozlamalar | Kompaniya maʼlumotlari, bosh sahifa matnlari, Google xarita, ijtimoiy tarmoqlar |
| Oʻquvchilar | Oʻquvchilar bazasi: profil (telefon, kurs, guruh, holat, izoh), unga berilgan barcha sertifikatlar, guruhni birdaniga qoʻshish, profildan sertifikat berish |
| Sertifikatlar | Yoʻnalishga mos dizayndagi sertifikat (bitta oʻquvchiga yoki butun guruhga), jonli koʻrinish, PDF/chop etish, PNG, QR-kod, bekor qilish/tiklash, qidiruv va filtr |
| Media | Cloudinary'ga rasm yuklash (sudrab tashlash), kutubxona, havolani nusxalash, oʻchirish |
| Foydalanuvchilar | Administrator va muharrir rollari, bloklash, parolni tiklash |
| Faollik jurnali | Kim, qachon, nimani oʻzgartirgani |

**Xavfsizlik:** parollar scrypt bilan xeshlanadi; sessiya — imzolangan httpOnly + SameSite=Strict cookie (12 soat);
5 ta notoʻgʻri urinishdan soʻng hisob 15 daqiqaga bloklanadi; oʻzgartiruvchi soʻrovlar maxsus sarlavhasiz qabul qilinmaydi (CSRF);
parol oʻzgarsa yoki foydalanuvchi bloklansa eski sessiyalar bekor boʻladi.

**Kontent qanday yangilanadi:** sayt `/api/content` dan oladi (CDN keshi 30 soniya). Baza ulanmagan yoki boʻsh boʻlsa,
sayt `src/data/content.ts` dagi statik matnlar bilan ishlayveradi. Birinchi kirishda boshqaruv panelidagi
**“Kontentni yuklash”** tugmasi statik matnlarni bazaga koʻchiradi (namunalar yashirin holatda).

**Yangi kontent boʻlimi qoʻshish:** `shared/schema.ts` ga kolleksiya yozing — admin formasi avtomatik paydo boʻladi;
saytda koʻrsatish uchun `shared/site.ts` va kerakli komponentga qoʻshing.

### Sertifikatlar

- **Dizayn:** `src/certificate/CertificateSVG.tsx` — A4 albom (1123×794) bitta SVG. Har yoʻnalishning rangi va doʻppidagi
  qalampiri `shared/certificate.ts` dagi `CERT_THEMES` da (IT taʼlim — koʻk, Kiberxavfsizlik — toʻq, Dasturiy mahsulotlar — binafsha, Axborot tizimlari — zaʼfaron).
- **Raqam va ID:** `CIT-26T-0001` — hujjatdagi rasmiy raqam (yil, yoʻnalish harfi T/X/D/A, yil boʻyicha tartib, `counters` kolleksiyasi).
  **Sertifikat ID** — 8 belgili tasodifiy kod (`ABCD-EFGH`): ommaviy havola `/sertifikat/ABCD-EFGH` shu bilan.
  Ketma-ket raqam havolada ishlatilmaydi — begona kishi boshqa oʻquvchilarning ismini terib topa olmaydi.
- **Ommaviy sahifa:** faqat sertifikatda yozilgan maʼlumotlar chiqadi (telefon, email, izohlar — hech qachon); `noindex` — qidiruv tizimlarida koʻrinmaydi, havola orqali ochiladi.
  “LinkedIn profilga qoʻshish” tugmasi Licenses & certifications boʻlimini toʻldirib ochadi.
- **Oʻquvchilar:** `students` kolleksiyasi. Sertifikat berilganda oʻquvchi ism boʻyicha topiladi (harf kattaligi va apostrof farqi hisobga olinmaydi)
  yoki yangisi yaratiladi; kursni tamomlagani haqidagi sertifikatdan soʻng holati “Tamomlagan” boʻladi. Sertifikati bor oʻquvchini oʻchirib boʻlmaydi.
- **Saqlash:** MongoDB `certificates` va `students`; API: `/api/admin/certificates`, `/api/admin/students` (admin), `/api/certificates/:id` (ommaviy, IP boʻyicha cheklangan).
- **Eksport:** PDF — brauzerning chop etish oynasi (A4 albom, chekkasiz, vektor); PNG — 2246×1588, shriftlar faylga joylanadi.
  Bir nechta sertifikat roʻyxatda belgilanib, bitta PDF qilib chiqariladi.
- Oʻchirish oʻrniga **bekor qilish** tavsiya etiladi: QR-kod ishlashda davom etadi va “Bekor qilingan” deb koʻrsatadi.

### Ishga tushirish

**Lokal (sinov):** `.env` da `USE_MEMORY_DB=1`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` boʻlsa,
`npm run dev` xotiradagi MongoDB bilan ishlaydi (birinchi marta ~900 MB MongoDB binari yuklanadi; qayta ishga tushirganda maʼlumotlar oʻchadi).

**Production (Render):** sayt, API va admin panel bitta Node servisida ishlaydi.
1. **MongoDB Atlas:** Network Access'da `0.0.0.0/0` boʻlsin (Render IP'lari oʻzgaruvchan).
2. Loyihani GitHub'ga yuklang (`.env` yuklanmaydi — `.gitignore` da).
3. Render → **New → Blueprint** → repozitoriyni tanlang. `render.yaml` dagi sozlamalar avtomatik olinadi:
   build `npm ci --include=dev && npm run build`, start `npm start`, health check `/api/health`, region Frankfurt.
4. Render soʻragan oʻzgaruvchilarga `.env` dagi qiymatlarni kiriting: `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
   `CLOUDINARY_*`, `TELEGRAM_*`. `SESSION_SECRET` ni Render oʻzi yaratadi.
5. Deploy tugagach `https://<servis-nomi>.onrender.com/admin` ga kiring. Kontent allaqachon bazada boʻlsa “Kontentni yuklash” chiqmaydi.
6. Oʻz domeningiz uchun: Render → Settings → **Custom Domains** → masalan `chustit.uz`, DNS'da koʻrsatilgan yozuvlarni qoʻshing (SSL avtomatik).

**Tarif:** `free` — 15 daqiqa tashrif boʻlmasa servis uxlaydi, keyingi ochilish ~50 soniya. Doimiy tez ishlash uchun
`render.yaml` da `plan: starter` qiling yoki Render panelida tarifni oʻzgartiring.

## Aloqa formasini Telegram botga ulash

Forma → `/api/lead` (server) → Telegram bot → sizning chatingiz yoki guruhingiz.
Bot tokeni faqat serverda saqlanadi, sayt kodiga tushmaydi.

### 1. Bot yaratish
1. Telegramda **@BotFather** ga yozing va `/newbot` buyrugʻini yuboring.
2. Botga nom va `..._bot` bilan tugaydigan username bering.
3. BotFather bergan **tokenni** saqlab qoʻying.

### 2. Chat ID ni aniqlash
- **Shaxsiy chatga:** yangi botingizga `/start` yozing.
- **Guruhga (tavsiya etiladi — jamoa koʻradi):** botni guruhga qoʻshing va guruhda istalgan xabar yozing.

Keyin brauzerda oching (TOKEN oʻrniga tokeningiz):

```
https://api.telegram.org/botTOKEN/getUpdates
```

Javobdagi `"chat":{"id": ...}` raqami — bu `TELEGRAM_CHAT_ID`. Guruh IDsi `-100...` bilan boshlanadi.

### 3. Lokal sozlash
`.env.example` faylini `.env` nomi bilan nusxalang va toʻldiring:

```
TELEGRAM_BOT_TOKEN=123456:ABC...
TELEGRAM_CHAT_ID=-1001234567890
```

`npm run dev` ni qayta ishga tushiring va formani sinab koʻring.

### 4. Hostingda
`TELEGRAM_BOT_TOKEN` va `TELEGRAM_CHAT_ID` ni Render → Environment boʻlimiga qoʻshing.

### Himoya
- Ism va telefon serverda ham tekshiriladi, matn uzunligi cheklangan, HTML belgilar zararsizlantiriladi.
- Koʻrinmas "honeypot" maydon spam-botlarni jim rad etadi.
- Bir IP manzildan 10 daqiqada 5 tadan ortiq soʻrov qabul qilinmaydi.
- 
