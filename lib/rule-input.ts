/** Validates and normalizes rule payloads coming from the dashboard. */

const MATCH_MODES = ["contains", "exact", "begins", "full_word"] as const;
const TRIGGERS = ["keyword", "any", "default"] as const;
const CHANNELS = ["comment", "dm"] as const;
const SCOPES = ["any_post", "specific_post"] as const;

export type RuleInput = {
  name: string;
  enabled: boolean;
  channel: (typeof CHANNELS)[number];
  triggerType: (typeof TRIGGERS)[number];
  keywords: string[];
  matchMode: (typeof MATCH_MODES)[number];
  excludeWords: string[];
  scope: (typeof SCOPES)[number];
  mediaId: string;
  commentReplies: string[];
  sendPrivateReply: boolean;
  dmMessage: string;
};

const list = (v: unknown, max = 50) =>
  (Array.isArray(v) ? v : String(v ?? "").split(/[\n,]/))
    .map((s) => String(s).trim())
    .filter(Boolean)
    .slice(0, max);

const oneOf = <T extends readonly string[]>(v: unknown, allowed: T, fallback: T[number]): T[number] =>
  (allowed as readonly string[]).includes(String(v)) ? (String(v) as T[number]) : fallback;

export function parseRuleInput(body: Record<string, unknown>): { data?: RuleInput; error?: string } {
  const name = String(body.name ?? "").trim();
  if (!name) return { error: "Qoida nomi kerak" };

  const channel = oneOf(body.channel, CHANNELS, "comment");
  const triggerType = oneOf(body.triggerType, TRIGGERS, "keyword");
  const scope = oneOf(body.scope, SCOPES, "any_post");

  // "default" makes sense only for DMs; "any" on comments would answer every comment
  if (triggerType === "default" && channel !== "dm") {
    return { error: "Standart javob faqat DM kanali uchun" };
  }

  const keywords = list(body.keywords);
  if (triggerType === "keyword" && keywords.length === 0) {
    return { error: "Kamida bitta kalit so'z kiriting" };
  }

  const commentReplies = list(body.commentReplies, 20);
  const dmMessage = String(body.dmMessage ?? "").trim().slice(0, 1000);
  if (channel === "comment" && commentReplies.length === 0 && !(body.sendPrivateReply && dmMessage)) {
    return { error: "Izohga javob matni yoki shaxsiy DM matni kerak" };
  }
  if (channel === "dm" && !dmMessage) {
    return { error: "DM javob matni kerak" };
  }

  const mediaId = String(body.mediaId ?? "").trim();
  if (scope === "specific_post" && !mediaId) {
    return { error: "Aniq post uchun media ID kiriting" };
  }

  return {
    data: {
      name: name.slice(0, 100),
      enabled: body.enabled !== false,
      channel,
      triggerType,
      keywords,
      matchMode: oneOf(body.matchMode, MATCH_MODES, "contains"),
      excludeWords: list(body.excludeWords),
      scope: channel === "comment" ? scope : "any_post",
      mediaId: scope === "specific_post" ? mediaId : "",
      commentReplies,
      sendPrivateReply: Boolean(body.sendPrivateReply) && channel === "comment",
      dmMessage,
    },
  };
}
