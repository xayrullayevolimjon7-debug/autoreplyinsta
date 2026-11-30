import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Account } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List all connected accounts (admin only). Tokens are never returned. */
export async function GET() {
  if (!isAdmin()) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await connectDB();
  const accounts = await Account.find({}, { pageAccessToken: 0 }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ accounts });
}
