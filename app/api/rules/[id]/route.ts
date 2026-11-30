import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { getSessionAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Rule } from "@/lib/models";
import { parseRuleInput } from "@/lib/rule-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: { id: string } };

export async function PUT(req: Request, { params }: Ctx) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const { data, error } = parseRuleInput(await req.json().catch(() => ({})));
  if (!data) return NextResponse.json({ error }, { status: 400 });

  await connectDB();
  const rule = await Rule.findOneAndUpdate({ _id: params.id, accountId: account._id }, { $set: data }, { new: true });
  if (!rule) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ rule });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ error: "bad id" }, { status: 400 });

  await connectDB();
  await Rule.deleteOne({ _id: params.id, accountId: account._id });
  return NextResponse.json({ ok: true });
}
