import mongoose, { Schema, model, models, type InferSchemaType } from "mongoose";

/* ------------------------------------------------------------------ */
/* Account: one connected Instagram business account (multi-tenant)    */
/* ------------------------------------------------------------------ */
const accountSchema = new Schema(
  {
    igUserId: { type: String, required: true, unique: true, index: true },
    username: { type: String, default: "" },
    // NOTE: in production encrypt this at rest (e.g. with a KMS-backed key).
    accessToken: { type: String, required: true },
    tokenExpiresAt: { type: Date, default: null }, // long-lived token ~60 days

    // Subscription controls (managed manually from /admin)
    isActive: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },

    // Daily quota (Meta rate limits + spam protection)
    dailyLimit: { type: Number, default: 1000 },
    dayKey: { type: String, default: "" }, // YYYY-MM-DD (UTC)
    repliesToday: { type: Number, default: 0 },
  },
  { timestamps: true }
);

/* ------------------------------------------------------------------ */
/* Rule: a ManyChat-style automation (trigger + actions)               */
/* ------------------------------------------------------------------ */
const ruleSchema = new Schema(
  {
    accountId: { type: Schema.Types.ObjectId, ref: "Account", required: true, index: true },
    name: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },

    // "comment" = Instagram post/reel comments, "dm" = direct messages
    channel: { type: String, enum: ["comment", "dm"], required: true },

    // keyword = match words, any = every message/comment, default = fallback DM reply
    triggerType: { type: String, enum: ["keyword", "any", "default"], default: "keyword" },
    keywords: { type: [String], default: [] },
    matchMode: {
      type: String,
      enum: ["contains", "exact", "begins", "full_word"],
      default: "contains",
    },
    excludeWords: { type: [String], default: [] },

    // Target: all posts or one specific media id (comment channel only)
    scope: { type: String, enum: ["any_post", "specific_post"], default: "any_post" },
    mediaId: { type: String, default: "" },

    // Actions
    commentReplies: { type: [String], default: [] }, // one is picked at random
    sendPrivateReply: { type: Boolean, default: false },
    dmMessage: { type: String, default: "" },
  },
  { timestamps: true }
);

/* ------------------------------------------------------------------ */
/* Log: idempotency + audit trail (prevents double replies on retries) */
/* ------------------------------------------------------------------ */
const logSchema = new Schema(
  {
    accountId: { type: Schema.Types.ObjectId, ref: "Account", required: true, index: true },
    dedupeKey: { type: String, required: true, unique: true }, // e.g. "comment:<id>"
    kind: { type: String, enum: ["comment", "dm"], required: true },
    ruleId: { type: Schema.Types.ObjectId, ref: "Rule", default: null },
    status: { type: String, enum: ["pending", "sent", "failed", "skipped_quota"], default: "pending" },
    error: { type: String, default: "" },
    sourceText: { type: String, default: "" },
  },
  { timestamps: true }
);
logSchema.index({ accountId: 1, createdAt: -1 });

export type AccountDoc = InferSchemaType<typeof accountSchema> & { _id: mongoose.Types.ObjectId };
export type RuleDoc = InferSchemaType<typeof ruleSchema> & { _id: mongoose.Types.ObjectId };

export const Account = (models.Account as mongoose.Model<AccountDoc>) || model<AccountDoc>("Account", accountSchema);
export const Rule = (models.Rule as mongoose.Model<RuleDoc>) || model<RuleDoc>("Rule", ruleSchema);
export const Log = models.Log || model("Log", logSchema);
