import { NextResponse } from "next/server";
import { getSessionAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Rule } from "@/lib/models";
import { parseRuleInput } from "@/lib/rule-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await connectDB();
  const rules = await Rule.find({ accountId: account._id }).sort({ createdAt: 1 }).lean();
  return NextResponse.json({ rules });
}

export async function POST(req: Request) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = parseRuleInput(await req.json().catch(() => ({})));
  if (!data) return NextResponse.json({ error }, { status: 400 });

  await connectDB();
  const rule = await Rule.create({ ...data, accountId: account._id });
  return NextResponse.json({ rule }, { status: 201 });
}
