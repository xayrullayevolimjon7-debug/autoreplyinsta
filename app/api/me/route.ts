import { NextResponse } from "next/server";
import { getSessionAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Log } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Account status, today's quota usage and recent activity for the dashboard. */
export async function GET() {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  await connectDB();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [recent, sentToday] = await Promise.all([
    Log.find({ accountId: account._id }).sort({ createdAt: -1 }).limit(20).lean(),
    Log.countDocuments({ accountId: account._id, status: "sent", createdAt: { $gte: since } }),
  ]);

  return NextResponse.json({
    username: account.username,
    isActive: account.isActive,
    expiresAt: account.expiresAt,
    dailyLimit: account.dailyLimit,
    repliesToday: account.dayKey === new Date().toISOString().slice(0, 10) ? account.repliesToday : 0,
    sentLast24h: sentToday,
    recent,
  });
}
