import crypto from "crypto";
import { NextResponse } from "next/server";
import { STATE_COOKIE } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // read env at request time, never at build time

// Instagram API with Instagram Login scopes (no Facebook Page required)
const SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_messages",
  "instagram_business_manage_comments",
].join(",");

/** Starts Instagram Login (no passwords are ever stored). */
export async function GET() {
  const state = crypto.randomBytes(16).toString("hex");
  const params = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID ?? "",
    redirect_uri: `${process.env.APP_URL}/api/auth/callback`,
    response_type: "code",
    scope: SCOPES,
    state,
    force_reauth: "true",
  });

  const res = NextResponse.redirect(`https://www.instagram.com/oauth/authorize?${params}`);
  res.cookies.set(STATE_COOKIE, state, { httpOnly: true, sameSite: "lax", secure: true, maxAge: 600, path: "/" });
  return res;
}
