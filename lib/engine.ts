import { connectDB } from "./db";
import { Account, Rule, Log, type AccountDoc, type RuleDoc } from "./models";
import { replyToComment, privateReplyToComment, sendDirectMessage } from "./meta";

/* ------------------------------------------------------------------ */
/* Trigger matching (ManyChat-style keyword rules)                     */
/* ------------------------------------------------------------------ */

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function matchesTrigger(rule: RuleDoc, rawText: string): boolean {
  const text = normalize(rawText || "");
  if (!text) return false;

  // Exclusion words always win (e.g. keyword "price" but not "price?? spam")
  if (rule.excludeWords?.some((w) => w && text.includes(normalize(w)))) return false;

  if (rule.triggerType === "any") return true;
  if (rule.triggerType === "default") return true;

  const keywords = (rule.keywords || []).map(normalize).filter(Boolean);
  if (keywords.length === 0) return false;

  return keywords.some((kw) => {
    switch (rule.matchMode) {
      case "exact":
        return text === kw;
      case "begins":
        return text.startsWith(kw);
      case "full_word":
        // Unicode-aware word boundaries (works for Uzbek Latin/Cyrillic)
        return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(kw)}([^\\p{L}\\p{N}]|$)`, "u").test(text);
      case "contains":
      default:
        return text.includes(kw);
    }
  });
}

const pick = <T,>(items: T[]): T | undefined =>
  items.length ? items[Math.floor(Math.random() * items.length)] : undefined;

/* ------------------------------------------------------------------ */
/* Guards: idempotency + daily quota                                   */
/* ------------------------------------------------------------------ */

/** Returns false if this source event was already processed (Meta retries). */
async function claimEvent(accountId: string, kind: "comment" | "dm", sourceId: string, ruleId: string, text: string) {
  try {
    const doc = await Log.create({
      accountId,
      dedupeKey: `${kind}:${sourceId}`,
      kind,
      ruleId,
      sourceText: text.slice(0, 500),
      status: "pending",
    });
    return doc._id as string;
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return null; // duplicate → already handled
    throw err;
  }
}

/** Atomically reserves one unit of today's quota. */
async function reserveQuota(account: AccountDoc): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);

  if (account.dayKey !== today) {
    await Account.updateOne({ _id: account._id, dayKey: { $ne: today } }, { $set: { dayKey: today, repliesToday: 0 } });
  }
  const res = await Account.updateOne(
    { _id: account._id, dayKey: today, repliesToday: { $lt: account.dailyLimit ?? 1000 } },
    { $inc: { repliesToday: 1 } }
  );
  return res.modifiedCount === 1;
}

async function activeAccount(igUserId: string): Promise<AccountDoc | null> {
  const account = await Account.findOne({ igUserId });
  if (!account || !account.isActive) return null;
  if (account.expiresAt && account.expiresAt.getTime() < Date.now()) return null;
  return account;
}

async function finishLog(logId: string, status: "sent" | "failed" | "skipped_quota", error = "") {
  await Log.updateOne({ _id: logId }, { $set: { status, error } });
}

/* ------------------------------------------------------------------ */
/* Event handlers                                                      */
/* ------------------------------------------------------------------ */

export type IncomingComment = {
  commentId: string;
  text: string;
  mediaId: string;
  fromId: string;
};

export async function handleComment(igUserId: string, c: IncomingComment) {
  await connectDB();
  const account = await activeAccount(igUserId);
  if (!account) return;
  if (c.fromId === igUserId) return; // never reply to ourselves (loop protection)

  const rules = await Rule.find({ accountId: account._id, channel: "comment", enabled: true }).sort({ createdAt: 1 });
  const rule = rules.find(
    (r) =>
      (r.scope === "any_post" || r.mediaId === c.mediaId) &&
      r.triggerType !== "default" &&
      matchesTrigger(r, c.text)
  );
  if (!rule) return;

  const logId = await claimEvent(String(account._id), "comment", c.commentId, String(rule._id), c.text);
  if (!logId) return;

  if (!(await reserveQuota(account))) {
    return finishLog(logId, "skipped_quota", "daily limit reached");
  }

  try {
    const reply = pick(rule.commentReplies || []);
    if (reply) await replyToComment(c.commentId, account.accessToken, reply);

    if (rule.sendPrivateReply && rule.dmMessage) {
      await privateReplyToComment(igUserId, c.commentId, account.accessToken, rule.dmMessage);
    }
    await finishLog(logId, "sent");
  } catch (err) {
    await finishLog(logId, "failed", (err as Error).message);
  }
}

export type IncomingDM = {
  messageId: string;
  senderId: string;
  text: string;
};

export async function handleDirectMessage(igUserId: string, m: IncomingDM) {
  await connectDB();
  const account = await activeAccount(igUserId);
  if (!account) return;
  if (m.senderId === igUserId) return;

  const rules = await Rule.find({ accountId: account._id, channel: "dm", enabled: true }).sort({ createdAt: 1 });

  // Keyword/any rules take priority; the "default" rule is the fallback (like ManyChat Default Reply)
  const rule =
    rules.find((r) => r.triggerType !== "default" && matchesTrigger(r, m.text)) ||
    rules.find((r) => r.triggerType === "default");
  if (!rule) return;

  const logId = await claimEvent(String(account._id), "dm", m.messageId, String(rule._id), m.text);
  if (!logId) return;

  if (!(await reserveQuota(account))) {
    return finishLog(logId, "skipped_quota", "daily limit reached");
  }

  try {
    // DM rules send their dmMessage; comment rules use commentReplies (random pick)
    const reply = rule.dmMessage;
    if (reply) await sendDirectMessage(igUserId, m.senderId, account.accessToken, reply);
    await finishLog(logId, "sent");
  } catch (err) {
    await finishLog(logId, "failed", (err as Error).message);
  }
}
