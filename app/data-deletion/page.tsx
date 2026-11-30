export const metadata = {
  title: "Ma'lumotlarni o'chirish — AutoReplyInsta",
};

export default function DataDeletionPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12 leading-relaxed">
      <h1 className="text-3xl font-bold">Ma'lumotlarni o'chirish bo'yicha yo'riqnoma</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Variant 1: Ilovadan uzish</h2>
        <p>
          Dashboard'dagi "Chiqish" tugmasi sessiyani yopadi. Instagram ulanishini butunlay olib tashlash uchun
          quyidagi 2-variantdan foydalaning.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Variant 2: Email orqali so'rov</h2>
        <ol className="list-decimal space-y-1 pl-6">
          <li>
            <a className="text-indigo-600 underline" href="mailto:xayrullayevolimjon7@gmail.com?subject=Ma%27lumotlarni%20o%27chirish%20so%27rovi">
              xayrullayevolimjon7@gmail.com
            </a>{" "}
            manziliga xat yozing.
          </li>
          <li>Xatda Instagram foydalanuvchi nomingizni yozing.</li>
          <li>Biz so'rovni tasdiqlab, akkauntingiz bilan bog'liq barcha ma'lumotlarni (token, qoidalar, jurnal) 30 kun ichida o'chiramiz.</li>
          <li>O'chirilgach, sizga tasdiqlovchi xat yuboriladi.</li>
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Instagram ruxsatini bekor qilish</h2>
        <p>
          Instagram sozlamalaridan ham ruxsatni bekor qilishingiz mumkin: Instagram → Settings → Apps and
          websites → AutoReplyInsta → Remove.
        </p>
      </section>
    </main>
  );
}
