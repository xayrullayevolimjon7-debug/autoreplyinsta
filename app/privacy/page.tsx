export const metadata = {
  title: "Maxfiylik siyosati — AutoReplyInsta",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12 leading-relaxed">
      <h1 className="text-3xl font-bold">Maxfiylik siyosati</h1>
      <p className="text-sm text-slate-500">Oxirgi yangilanish: 2026-11-30</p>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Xizmat haqida</h2>
        <p>
          AutoReplyInsta — Instagram post izohlari va direct xabarlariga kalit so'z asosida avtomatik javob
          berish uchun xizmat. Xizmat Xayrullayev Olimjon tomonidan yuritiladi.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Qanday ma'lumotlar yig'iladi</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Ulangan Instagram Business/Creator akkauntining ID va foydalanuvchi nomi.</li>
          <li>Bog'langan Facebook Page ID va Meta tomonidan berilgan kirish tokeni (token).</li>
          <li>Siz yaratgan avtojavob qoidalari (kalit so'zlar, javob matnlari).</li>
          <li>Avtomatik javob yuborilgan izoh va DM'lar haqida qisqa jurnal (vaqt, holat, matn qismi).</li>
        </ul>
        <p>Parollaringiz saqlanmaydi. Ulash Facebook Login orqali amalga oshadi.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Ma'lumotlardan foydalanish</h2>
        <p>
          Ma'lumotlar faqat avtomatik javob xizmatini ishlatish uchun ishlatiladi: izohlar va xabarlarni
          qabul qilish, qoidalarni tekshirish va javob yuborish. Ma'lumotlar uchinchi tomonlarga sotilmaydi
          va reklama maqsadida ishlatilmaydi.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">4. Ma'lumotlarni saqlash</h2>
        <p>
          Ma'lumotlar MongoDB Atlas bazasida va Vercel serverlarida saqlanadi. Jurnal yozuvlari uzoq muddat
          saqlanmaydi va muntazam tozalanadi.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">5. Ma'lumotlarni o'chirish</h2>
        <p>
          Ma'lumotlaringizni o'chirish tartibi{" "}
          <a href="/data-deletion" className="text-indigo-600 underline">
            bu sahifada
          </a>{" "}
          ko'rsatilgan.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">6. Aloqa</h2>
        <p>
          Savollar uchun: <a className="text-indigo-600 underline" href="mailto:xayrullayevolimjon7@gmail.com">xayrullayevolimjon7@gmail.com</a>
        </p>
      </section>
    </main>
  );
}
