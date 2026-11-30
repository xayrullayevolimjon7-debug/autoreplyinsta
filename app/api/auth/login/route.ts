import crypto from "crypto";
import { NextResponse } from "next/server";
import { STATE_COOKIE } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // read env at request time, never at build time

const SCOPES = [
  "pages_show_list",
  "pages_messaging",
  "pages_manage_metadata",
  "instagram_basic",
  "instagram_manage_comments",
  "instagram_manage_messages",
].join(",");

/** Starts Facebook Login for Business (no passwords are ever stored). */
export async function GET() {
  const state = crypto.randomBytes(16).toString("hex");
  const version = process.env.META_API_VERSION || "v21.0";
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID ?? "",
    redirect_uri: `${process.env.APP_URL}/api/auth/callback`,
    state,
    scope: SCOPES,
    response_type: "code",
  });

  const res = NextResponse.redirect(`https://www.facebook.com/${version}/dialog/oauth?${params}`);
  res.cookies.set(STATE_COOKIE, state, { httpOnly: true, sameSite: "lax", secure: true, maxAge: 600, path: "/" });
  return res;
}
