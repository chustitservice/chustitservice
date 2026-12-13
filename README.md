# Chust IT Servis — veb-sayt

React 19 + TypeScript + Vite, animatsiyalar: GSAP 3.13 (ScrollTrigger, SplitText, DrawSVG) va Lenis silliq scroll.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tayyor fayllar dist/ papkasida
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
- `api/handler.ts` — Vercel serverless funksiyasi (barcha `/api/*`)
- `src/pages/*` — sahifalar, `src/lib/transition.tsx` — sahifalararo parda animatsiyasi
- `vercel.json` — SPA marshrutlari uchun
- `static-v1/` — birinchi statik versiya (arxiv)

## Admin panel

Manzil: `/admin`. Sayt kontentini, soʻrovlarni, rasmlarni va foydalanuvchilarni boshqaradi.

| Boʻlim | Imkoniyatlar |
|---|---|
| Boshqaruv paneli | Soʻrovlar statistikasi (30 kunlik grafik), yoʻnalishlar kesimi, soʻnggi soʻrovlar, “Eʼtibor talab qiladi” roʻyxati, oʻzgarishlar |
| Soʻrovlar | Holat (yangi / jarayonda / yakunlangan / rad / spam), ichki izohlar, qidiruv, filtr, CSV eksport, qoʻngʻiroq va Telegram tugmalari |
| Kontent | Yoʻnalishlar, tamoyillar, jarayon, sohalar, kurslar, oʻqitish usuli, FAQ, raqamlar, loyihalar, jamoa, qadriyatlar, tarix — qoʻshish, tahrirlash, tartibni sudrab oʻzgartirish, saytda koʻrsatish/yashirish |
| Sozlamalar | Kompaniya maʼlumotlari, bosh sahifa matnlari, Google xarita, ijtimoiy tarmoqlar |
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
saytda koʻrsatish uchun `shared/site.ts` va kerakli komponentga qoʻshing. Kelajakdagi sertifikatlar va
oʻquvchilar bazasi ham shu tuzilmaga (alohida kolleksiya + API yoʻli) qoʻshiladi.

### Ishga tushirish

**Lokal (sinov):** `.env` da `USE_MEMORY_DB=1`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` boʻlsa,
`npm run dev` xotiradagi MongoDB bilan ishlaydi (birinchi marta ~900 MB MongoDB binari yuklanadi; qayta ishga tushirganda maʼlumotlar oʻchadi).

**Production (Vercel):**
1. **MongoDB Atlas** da bepul klaster yarating → Database Access'da foydalanuvchi → Network Access'da `0.0.0.0/0` (Vercel IP'lari oʻzgaruvchan) → Connect → Drivers'dan URI ni oling.
2. **Cloudinary** da roʻyxatdan oʻting → Dashboard'dan Cloud name, API key, API secret.
3. Vercel → loyiha → **Settings → Environment Variables** ga `.env.example` dagi barcha oʻzgaruvchilarni qoʻshing (`USE_MEMORY_DB` dan tashqari).
4. Deploy qiling, `/admin` ga `ADMIN_EMAIL`/`ADMIN_PASSWORD` bilan kiring, “Kontentni yuklash” ni bosing va parolni Profil sahifasida almashtiring.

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

### 4. Hostingga joylash (Vercel)
1. Loyihani GitHub'ga yuklang va Vercel'da import qiling (Framework: Vite).
2. **Settings → Environment Variables** boʻlimiga `TELEGRAM_BOT_TOKEN` va `TELEGRAM_CHAT_ID` qoʻshing.
3. Deploy qiling — `api/lead.ts` avtomatik `/api/lead` funksiyasiga aylanadi.

Boshqa hosting (oʻz serveringiz, Netlify, Cloudflare) uchun `server/lead.ts` dagi `handleLead(request, env)` funksiyasini
oʻsha platformaning handleriga ulang — u standart `Request`/`Response` bilan ishlaydi.

### Himoya
- Ism va telefon serverda ham tekshiriladi, matn uzunligi cheklangan, HTML belgilar zararsizlantiriladi.
- Koʻrinmas "honeypot" maydon spam-botlarni jim rad etadi.
- Bir IP manzildan 10 daqiqada 5 tadan ortiq soʻrov qabul qilinmaydi.
- 
