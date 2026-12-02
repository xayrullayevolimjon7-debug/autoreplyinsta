import crypto from "crypto";

// Instagram API with Instagram Login: all calls go to graph.instagram.com
const API_VERSION = process.env.META_API_VERSION || "v21.0";
const GRAPH = `https://graph.instagram.com/${API_VERSION}`;

export class MetaApiError extends Error {
  constructor(message: string, public code?: number) {
    super(message);
    this.name = "MetaApiError";
  }
}

async function graph<T = unknown>(
  method: "GET" | "POST",
  path: string,
  token: string,
  body?: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${GRAPH}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    error?: { message: string; code?: number };
  } & T;
  if (!res.ok || json.error) {
    throw new MetaApiError(json.error?.message || `Meta API ${res.status}`, json.error?.code);
  }
  return json;
}

/** Public reply under a comment. */
export function replyToComment(commentId: string, token: string, message: string) {
  return graph("POST", `/${commentId}/replies`, token, { message });
}

/**
 * Private reply (DM tied to a comment). Only one per comment, and it must be
 * sent soon after the comment.
 */
export function privateReplyToComment(igUserId: string, commentId: string, token: string, text: string) {
  return graph("POST", `/${igUserId}/messages`, token, {
    recipient: { comment_id: commentId },
    message: { text },
  });
}

/** DM to a user who messaged the account (inside the 24h messaging window). */
export function sendDirectMessage(igUserId: string, igsid: string, token: string, text: string) {
  return graph("POST", `/${igUserId}/messages`, token, {
    recipient: { id: igsid },
    message: { text },
  });
}

/** Verify X-Hub-Signature-256 so only real Meta requests are processed. */
export function verifyMetaSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.INSTAGRAM_APP_SECRET;
  if (!secret || !header) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
