# ManyChat (Instagram Automation) — funksiyalar tahlili

Maqsad: ManyChat'ning Instagram bo'limidagi asosiy funksiyalarni aniqlash va ularning qaysi biri
ushbu loyihada (AutoReplyInsta) amalga oshirilganini ko'rsatish.

## 1. ManyChat nima?

ManyChat — Instagram DM, Messenger, WhatsApp va Telegram uchun chatbot/avtomatlashtirish vositasi.
Instagram bo'limi (Instagram Automation) izohlar va direct xabarlarga avtomatik javob berish,
mijozlarni ma'lumot yig'ish oqimlariga (flow) yo'naltirish va savdo voronkasini boshqarishga
mo'ljallangan.

## 2. Funksiyalar jadvali

| # | ManyChat funksiyasi | Nima qiladi | AutoReplyInsta holati |
|---|---|---|---|
| 1 | Flow Builder | Vizual drag-and-drop konstruktor: trigger → xabar → shart → harakat | ❌ Yo'q. Hozircha qoidalar ro'yxati (rules). Roadmap: qadamli oqim |
| 2 | Kalit so'z (Keyword) trigger | Xabarda/izohda ma'lum so'z bo'lsa, oqim ishga tushadi | ✅ Bor. `contains`, `exact`, `begins`, `full_word` rejimlari |
| 3 | Kalit so'z variantlari (imlo xatolari) | "summer" uchun "sumer", "suummer" kabi variantlarni qo'shish | ⚠️ Qisman. Variantlarni vergul bilan qo'shish mumkin, lekin avtomatik fuzzy moslash yo'q |
| 4 | Istisno so'zlar (Exclude) | Ma'lum so'z bo'lsa trigger ishlamaydi | ✅ Bor (`excludeWords`), istisno har doim ustun |
| 5 | Izohga avtojavob (Comments automation) | Post/reel izohiga avtomatik javob | ✅ Bor. Javoblar ro'yxatidan tasodifiy tanlanadi |
| 6 | Post tanlash | Barcha postlar yoki bitta aniq post/reel | ✅ Bor (`any_post` / `specific_post` + media ID). ManyChat'dagi kabi UI tanlash yo'q, media ID qo'lda kiritiladi |
| 7 | Izohdan shaxsiy DM (Private reply) | Izoh yozgan odamga DM yuborish | ✅ Bor (`sendPrivateReply` + `dmMessage`) |
| 8 | Default Reply | Hech bir qoidaga tushmagan DM'ga umumiy javob | ✅ Bor (`triggerType: default`, faqat DM kanali) |
| 9 | Barcha DM'larga javob | Trigger so'z bo'lmasa ham har xabarga javob | ✅ Bor (`triggerType: any`, DM kanali) |
| 10 | Story mention reply | Akkauntni story'da tag qilganlarga javob | ❌ Yo'q. Webhook `mentions` maydoni kerak (roadmap) |
| 11 | Live izohlar trigger'i | Jonli efirdagi izohlarga javob, moslash rejimlari bilan | ❌ Yo'q (roadmap) |
| 12 | Story reply'ni Default Reply'dan chiqarib tashlash | Story javoblari spam bo'lib ketmasligi uchun | ⚠️ Qisman. Story webhook'i ulanmagan, shuning uchun DM kanali alohida ishlaydi |
| 13 | CRM va kontakt yig'ish | Email/telefon yig'ish, teglar, foydalanuvchi maydonlari | ❌ Yo'q. Roadmap: `Contact` modeli |
| 14 | Shartli tarmoqlash (Condition) | CRM tegi yoki maydoniga qarab boshqa oqimga o'tish | ❌ Yo'q (flow builder bilan birga) |
| 15 | Giveaway / o'yinlar | Izohlar orqali tanlov o'tkazish | ❌ Yo'q (roadmap) |
| 16 | Tashqi integratsiyalar (Zapier, webhook) | Ma'lumotni boshqa tizimlarga uzatish | ❌ Yo'q |
| 17 | Tayyor shablonlar (Quick automations) | Tez sozlash uchun tayyor ssenariylar | ❌ Yo'q (roadmap) |
| 18 | Analitika | Yuborilgan/xato javoblar, faollik | ⚠️ Qisman. Har bir hodisa logga yoziladi, dashboard'da so'nggi faoliyat va 24 soatlik statistika |
| 19 | Ko'p kanal (Messenger, WhatsApp, Telegram) | Bitta joydan bir nechta platforma | ❌ Yo'q. Faqat Instagram (Meta Graph API) |

Qo'shimcha (ManyChat'da ko'rinmaydigan, lekin loyihada bor) xususiyatlar:

- **Idempotentlik:** `Log` modelida `dedupeKey` (`comment:<id>` / `dm:<id>`) unique indeks bilan
  saqlanadi. Meta webhook'ni qayta yuborsa ham bir xil izohga ikki marta javob ketmaydi.
- **Kunlik limit:** har akkaunt uchun `dailyLimit` (standart 1000). Limit atomik `updateOne` bilan
  tekshiriladi, shuning uchun parallel so'rovlar limitdan oshib ketmaydi.
- **Loop himoyasi:** akkaunt o'zining izohi yoki xabariga javob bermaydi.
- **Imzo tekshiruvi:** `X-Hub-Signature-256` HMAC bilan tekshiriladi, soxta so'rovlar rad etiladi.
- **Obuna boshqaruvi:** `/admin` panelida akkauntni yoqish/o'chirish, muddat va limit belgilash
  (to'lov tashqarida, qo'lda).

## 3. Platforma cheklovlari (kodni yozishda hisobga olingan)

- **Shaxsiy DM (private reply)** izohga bir marta yuboriladi va izoh yozilgandan keyin qisqa muddat
  ichida ishlaydi. Shuning uchun `privateReplyToComment` izohga javobdan keyin, lekin darhol
  chaqiriladi, kechiktirilmaydi.
- **24 soatlik oyna:** DM faqat foydalanuvchi so'nggi 24 soat ichida xabar yozgan bo'lsa yuboriladi.
- **Ruxsatlar:** `instagram_manage_comments`, `instagram_manage_messages` ilova ko'rib chiqishidan
  o'tishi kerak (App Review). Sinov davrida faqat rolga qo'shilgan akkauntlar ishlaydi.
- **Spam va shadow-ban xavfi:** ko'p takroriy xabar Instagram tomonidan cheklanishi mumkin.
  Shuning uchun kunlik limit va bir nechta javob variantini (tasodifiy tanlash) qo'shish kerak.

## 4. Roadmap (keyingi bosqich)

1. Flow Builder: qadamlar ketma-ketligi (`steps` massivi) va shartli tarmoqlar.
2. Story mention va live comments trigger'lari.
3. Kontaktlar (CRM): email/telefon yig'ish, teglar, `Contact` modeli.
4. Fuzzy moslash (imlo xatolariga chidamlilik) va o'zbek tilidagi qo'shimchalarni hisobga olish.
   Hozirgi `full_word` rejimi `narx` so'zini `narxni` bilan moslamaydi — shuning uchun
   qo'shimchali variantlarni alohida kiriting yoki `contains` rejimidan foydalaning.
5. Tanlov (giveaway) moduli.
6. Ko'p kanal: Messenger va WhatsApp uchun adapterlar.

## Manbalar

- ManyChat blog: Instagram automation xususiyatlari — https://manychat.com/blog/key-instagram-automation-features/
- ManyChat blog: Default Reply va kalit so'zlar — https://manychat.com/blog/always-on-automations-manychat/
- ManyChat blog: kalit so'zlar va imlo variantlari — https://manychat.com/blog/what-are-keywords-ig/
- ManyChat yordam markazi: izoh trigger'i — https://help.manychat.com/hc/en-us/articles/14281316989724
- ManyChat yordam markazi: Live izohlar trigger'i — https://help.manychat.com/hc/en-us/articles/14281275933724-Instagram-Live-Comments-Trigger
- Jotform: ManyChat'ning Instagram cheklovlari — https://www.jotform.com/ai/agents/how-to-use-manychat-on-instagram/
