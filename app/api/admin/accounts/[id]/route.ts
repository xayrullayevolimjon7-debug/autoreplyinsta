import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { isAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Account } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Manual subscription control (client pays outside the platform).
 * Body: { isActive?: boolean, expiresAt?: string | null, dailyLimit?: number }
 */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as {
    isActive?: boolean;
    expiresAt?: string | null;
    dailyLimit?: number;
  };

  const set: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") set.isActive = body.isActive;
  if (body.expiresAt === null) set.expiresAt = null;
  else if (typeof body.expiresAt === "string") {
    const d = new Date(body.expiresAt);
    if (isNaN(d.getTime())) return NextResponse.json({ error: "bad date" }, { status: 400 });
    set.expiresAt = d;
  }
  if (typeof body.dailyLimit === "number" && body.dailyLimit >= 0 && body.dailyLimit <= 100000) {
    set.dailyLimit = Math.floor(body.dailyLimit);
  }

  await connectDB();
  const account = await Account.findByIdAndUpdate(params.id, { $set: set }, { new: true, projection: { pageAccessToken: 0 } });
  if (!account) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ account });
}
