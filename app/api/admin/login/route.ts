import crypto from "crypto";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, signPayload } from "@/lib/session";

export const runtime = "nodejs";

const SIX_HOURS = 60 * 60 * 6;

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected || !password || !safeEqual(password, expected)) {
    return NextResponse.json({ error: "Parol noto'g'ri" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, signPayload({ role: "admin" }, SIX_HOURS), {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
    maxAge: SIX_HOURS,
    path: "/",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
