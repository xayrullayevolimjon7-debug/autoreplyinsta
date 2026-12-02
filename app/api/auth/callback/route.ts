import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Account } from "@/lib/models";
import { signPayload, SESSION_COOKIE, SESSION_TTL, STATE_COOKIE } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API_VERSION = process.env.META_API_VERSION || "v21.0";

function fail(msg: string) {
  return NextResponse.redirect(`${process.env.APP_URL}/?error=${encodeURIComponent(msg)}`);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("error")) return fail("oauth_denied");

  // Instagram appends "#_" to the code; strip it.
  const code = url.searchParams.get("code")?.replace(/#_$/, "");
  const state = url.searchParams.get("state");
  const cookieState = req.headers.get("cookie")?.match(new RegExp(`${STATE_COOKIE}=([^;]+)`))?.[1];
  if (!code || !state || state !== cookieState) return fail("oauth_state");

  const clientId = process.env.INSTAGRAM_APP_ID ?? "";
  const clientSecret = process.env.INSTAGRAM_APP_SECRET ?? "";
  const redirectUri = `${process.env.APP_URL}/api/auth/callback`;

  // 1) Short-lived user token (also returns the Instagram user id)
  const tokenRes = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code,
    }),
    cache: "no-store",
  });
  const tokenJson = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; user_id?: number | string };
  if (!tokenJson.access_token || !tokenJson.user_id) return fail("token_exchange");

  // 2) Exchange for a long-lived token (valid ~60 days)
  const llRes = await fetch(
    `https://graph.instagram.com/access_token?` +
      new URLSearchParams({
        grant_type: "ig_exchange_token",
        client_secret: clientSecret,
        access_token: tokenJson.access_token,
      }),
    { cache: "no-store" }
  );
  const ll = (await llRes.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
  const accessToken = ll.access_token ?? tokenJson.access_token;
  const expiresIn = ll.expires_in ?? 3600;

  // 3) Profile (username)
  const igUserId = String(tokenJson.user_id);
  let username = "";
  try {
    const meRes = await fetch(
      `https://graph.instagram.com/${API_VERSION}/me?fields=user_id,username&access_token=${encodeURIComponent(accessToken)}`,
      { cache: "no-store" }
    );
    username = ((await meRes.json()) as { username?: string }).username ?? "";
  } catch {
    // username is cosmetic; continue without it
  }

  // 4) Persist account
  await connectDB();
  const account = await Account.findOneAndUpdate(
    { igUserId },
    {
      $set: {
        igUserId,
        username,
        accessToken,
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      },
      $setOnInsert: { isActive: false, expiresAt: null },
    },
    { upsert: true, new: true }
  );

  // 5) Session cookie → dashboard
  const res = NextResponse.redirect(`${process.env.APP_URL}/dashboard`);
  res.cookies.set(SESSION_COOKIE, signPayload({ accountId: String(account._id) }, SESSION_TTL), {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    maxAge: SESSION_TTL,
    path: "/",
  });
  res.cookies.delete(STATE_COOKIE);
  return res;
}
