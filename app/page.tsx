import Link from "next/link";

export const dynamic = "force-dynamic";

export default function Home({ searchParams }: { searchParams: { error?: string } }) {
  const errors: Record<string, string> = {
    oauth_state: "Sessiya muddati tugadi. Qayta urinib ko'ring.",
    token_exchange: "Meta bilan ulanishda xatolik yuz berdi.",
    no_instagram_business: "Bu akkauntga Instagram Business/Creator hisobi bog'lanmagan.",
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header>
        <p className="text-sm font-semibold text-indigo-600">AutoReplyInsta</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">Instagram izoh va DM avtojavob</h1>
        <p className="mt-4 text-lg text-slate-600">
          Post izohlaridagi kalit so'zlarga avtomatik javob bering va mijozni shaxsiy xabarga o'tkazing.
          Parol so'ralmaydi — Facebook Login orqali ulanasiz.
        </p>
      </header>

      {searchParams.error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {errors[searchParams.error] ?? "Noma'lum xatolik."}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <a href="/api/auth/login" className="btn-primary px-6 py-3 text-base">
          Instagram hisobini ulash
        </a>
        <Link href="/dashboard" className="btn-ghost px-6 py-3 text-base">
          Boshqaruv paneli
        </Link>
      </div>

      <footer className="text-xs text-slate-400">
        Instagram hisobingiz Business yoki Creator bo'lishi va Facebook Page'ga ulangan bo'lishi kerak.
      </footer>
    </main>
  );
}
