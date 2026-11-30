# AutoReplyInsta

Instagram post izohlari va direct xabarlari uchun kalit so'zli avtojavob platformasi
(ManyChat Instagram Automation'ga o'xshash). Stack: **Next.js 14 (App Router) · MongoDB Atlas ·
Tailwind · Meta Graph API**. Deploy: **Vercel**.

Funksiyalar tahlili: [`docs/MANYCHAT_TAHLIL.md`](docs/MANYCHAT_TAHLIL.md)

## Imkoniyatlar

- Facebook Login for Business orqali ulash (parol saqlanmaydi)
- Izohlarga avtojavob: kalit so'z yoki har qanday izoh, barcha postlar yoki aniq post
- Izohdan shaxsiy DM (private reply)
- DM kanali: kalit so'z, har qanday xabar, standart javob (default reply)
- Moslash usullari: ichida bor / aynan / boshida / to'liq so'z; istisno so'zlar
- Dublikat himoyasi, kunlik limit, loop himoyasi, imzo tekshiruvi
- `/dashboard` — qoidalar, bugungi statistika, so'nggi faoliyat
- `/admin` — obunalarni qo'lda boshqarish (faollik, muddat, limit)

## Loyiha tuzilishi

```
app/
  page.tsx                  # landing + "ulash" tugmasi
  dashboard/page.tsx        # foydalanuvchi paneli
  admin/page.tsx            # admin panel (obunalar)
  api/
    webhook/route.ts        # Meta webhook (GET verify, POST events)
    auth/login|callback|logout
    me/route.ts             # akkaunt holati + statistika
    rules/route.ts          # GET, POST
    rules/[id]/route.ts     # PUT, DELETE
    admin/login|accounts|accounts/[id]
lib/
  engine.ts                 # trigger moslash, kvota, javob yuborish
  meta.ts                   # Graph API chaqiruvlari + imzo tekshiruvi
  models.ts                 # Account, Rule, Log (Mongoose)
  rule-input.ts             # qoida payload validatsiyasi
  session.ts, auth.ts       # imzolangan cookie (HMAC)
  db.ts                     # MongoDB ulanishi (serverless uchun keshlangan)
components/Dashboard.tsx
docs/MANYCHAT_TAHLIL.md
```

## 1. Lokal ishga tushirish

```bash
npm install
cp .env.example .env.local      # qiymatlarni to'ldiring
npm run dev                     # http://localhost:3000
```

`SESSION_SECRET` uchun: `openssl rand -hex 32`

## 2. Meta App sozlash

1. [developers.facebook.com](https://developers.facebook.com) → **Create App** (tur: Business).
2. **Facebook Login for Business** mahsulotini qo'shing.
3. Valid OAuth Redirect URI: `https://<APP_URL>/api/auth/callback`
4. **Instagram** mahsuloti → Webhooks: Callback URL `https://<APP_URL>/api/webhook`,
   Verify token = `WEBHOOK_VERIFY_TOKEN`, maydonlar: `comments`, `messages`.
5. Ruxsatlar: `pages_show_list`, `pages_messaging`, `pages_manage_metadata`,
   `instagram_basic`, `instagram_manage_comments`, `instagram_manage_messages`.
   Boshqa foydalanuvchilar uchun **App Review** talab qilinadi.
6. Instagram akkaunt **Business yoki Creator** bo'lishi va **Facebook Page**ga ulangan bo'lishi kerak.

## 3. MongoDB Atlas

- Cluster yarating, database user qo'shing, `MONGODB_URI` ni `.env` ga yozing.
- Network Access: Vercel uchun `0.0.0.0/0` (yoki Vercel IP oralig'i) ruxsat bering.

## 4. Deploy (GitHub → Vercel)

1. Kodni GitHub repo'ga push qiling.
2. Vercel → **Add New Project** → repo'ni tanlang (Framework: Next.js).
3. **Environment Variables** bo'limiga `.env.example` dagi barcha qiymatlarni kiriting,
   `APP_URL` ni Vercel domeningizga o'rnating.
4. Deploy. Keyin Meta'dagi Redirect URI va Webhook URL'ni shu domen bilan tekshiring.

## 5. Ishlash tartibi

1. Foydalanuvchi "Instagram hisobini ulash" → Facebook OAuth → akkaunt saqlanadi
   va Page webhook'ga obuna bo'ladi.
2. Admin `/admin` da akkauntni **faol** qiladi va muddat belgilaydi (to'lov tashqarida qabul qilinadi).
3. `/dashboard` da qoidalar yaratiladi. Izoh yoki DM kelganda `/api/webhook` qoidalarni tekshiradi,
   javob yuboradi va `Log` ga yozadi.

## Ma'lum cheklovlar

- Meta API va App Review talablari tufayli sinov rejimida faqat rolga qo'shilgan akkauntlar ishlaydi.
- Access token hozir ochiq holda saqlanadi — productionda KMS bilan shifrlang.
- Flow builder, CRM va Story mention hali yo'q (roadmap: `docs/MANYCHAT_TAHLIL.md`).
- `full_word` rejimi o'zbekcha qo'shimchalarni (narx → narxni) moslamaydi; `contains` ishlatilsin.
