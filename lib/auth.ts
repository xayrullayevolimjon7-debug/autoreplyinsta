import { cookies } from "next/headers";
import { connectDB } from "./db";
import { Account, type AccountDoc } from "./models";
import { verifyPayload, SESSION_COOKIE, ADMIN_COOKIE } from "./session";

/** Returns the Account for the signed session cookie, or null. */
export async function getSessionAccount(): Promise<AccountDoc | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const payload = verifyPayload<{ accountId: string }>(token);
  if (!payload?.accountId) return null;
  await connectDB();
  return Account.findById(payload.accountId);
}

export function isAdmin(): boolean {
  return verifyPayload<{ role: string }>(cookies().get(ADMIN_COOKIE)?.value)?.role === "admin";
}
