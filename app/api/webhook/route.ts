import { NextResponse } from "next/server";
import { verifyMetaSignature } from "@/lib/meta";
import { handleComment, handleDirectMessage } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Meta webhook verification handshake (GET). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

type CommentChange = {
  field: string;
  value: {
    id: string;
    text?: string;
    from?: { id: string; username?: string };
    media?: { id: string };
  };
};

type MessagingEvent = {
  sender: { id: string };
  message?: { mid: string; text?: string; is_echo?: boolean };
};

type WebhookBody = {
  object: string;
  entry: Array<{
    id: string; // IG business account id that received the event
    changes?: CommentChange[];
    messaging?: MessagingEvent[];
  }>;
};

/** Event delivery (POST). Always answers 200 quickly so Meta does not retry storms. */
export async function POST(req: Request) {
  const raw = await req.text();

  if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return new NextResponse("Bad JSON", { status: 400 });
  }

  // Process each event; errors are logged, never returned to Meta as failures.
  for (const entry of body.entry ?? []) {
    const igUserId = entry.id;

    for (const change of entry.changes ?? []) {
      if (change.field !== "comments") continue;
      const v = change.value;
      if (!v?.id || !v.text) continue;
      try {
        await handleComment(igUserId, {
          commentId: v.id,
          text: v.text,
          mediaId: v.media?.id ?? "",
          fromId: v.from?.id ?? "",
        });
      } catch (err) {
        console.error("[webhook] comment error", err);
      }
    }

    for (const ev of entry.messaging ?? []) {
      const msg = ev.message;
      if (!msg?.mid || !msg.text || msg.is_echo) continue;
      try {
        await handleDirectMessage(igUserId, {
          messageId: msg.mid,
          senderId: ev.sender.id,
          text: msg.text,
        });
      } catch (err) {
        console.error("[webhook] dm error", err);
      }
    }
  }

  return NextResponse.json({ status: "EVENT_RECEIVED" }, { status: 200 });
}
