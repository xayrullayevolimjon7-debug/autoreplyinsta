import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Account } from "@/lib/models";
import { subscribePageToWebhooks } from "@/lib/meta";
import { signPayload, SESSION_COOKIE, SESSION_TTL, STATE_COOKIE } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GRAPH = `https://graph.facebook.com/${process.env.META_API_VERSION || "v21.0"}`;

type PageRow = {
  id: string;
  access_token: string;
  instagram_business_account?: { id: string; username?: string };
};

function fail(msg: string) {
  return NextResponse.redirect(`${process.env.APP_URL}/?error=${encodeURIComponent(msg)}`);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.headers.get("cookie")?.match(new RegExp(`${STATE_COOKIE}=([^;]+)`))?.[1];

  if (!code || !state || state !== cookieState) return fail("oauth_state");

  // 1) Exchange code -> short-lived user token
  const redirectUri = `${process.env.APP_URL}/api/auth/callback`;
  const tokenRes = await fetch(
    `${GRAPH}/oauth/access_token?` +
      new URLSearchParams({
        client_id: process.env.META_APP_ID ?? "",
        client_secret: process.env.META_APP_SECRET ?? "",
        redirect_uri: redirectUri,
        code,
      }),
    { cache: "no-store" }
  );
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) return fail("token_exchange");

  // 2) Find the Page that has an Instagram business account attached
  const pagesRes = await fetch(
    `${GRAPH}/me/accounts?fields=id,access_token,instagram_business_account{id,username}&access_token=${tokenJson.access_token}`,
    { cache: "no-store" }
  );
  const pages = ((await pagesRes.json()) as { data?: PageRow[] }).data ?? [];
  const page = pages.find((p) => p.instagram_business_account?.id);
  if (!page || !page.instagram_business_account) return fail("no_instagram_business");

  const igUserId = page.instagram_business_account.id;

  // 3) Persist account and subscribe the Page to comment/message webhooks
  await connectDB();
  const account = await Account.findOneAndUpdate(
    { igUserId },
    {
      $set: {
        igUserId,
        username: page.instagram_business_account.username ?? "",
        pageId: page.id,
        pageAccessToken: page.access_token,
      },
      $setOnInsert: { isActive: false, expiresAt: null },
    },
    { upsert: true, new: true }
  );

  try {
    await subscribePageToWebhooks(page.id, page.access_token);
  } catch (err) {
    console.error("[auth] subscribe failed", err);
  }

  // 4) Session cookie → dashboard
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
