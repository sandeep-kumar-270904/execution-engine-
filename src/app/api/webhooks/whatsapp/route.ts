import { NextResponse } from "next/server";
import { getServerEnv } from "@/server/config/env";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { verifyHmacSha256Signature } from "@/server/security/hmac";

export async function GET(req: Request) {
  const env = getServerEnv();
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && env.WHATSAPP_WEBHOOK_VERIFY_TOKEN && token === env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return NextResponse.json({ ok: false, error: "Webhook verification failed" }, { status: 403 });
}

export async function POST(req: Request) {
  try {
    const env = getServerEnv();
    const rawBody = await req.text();
    const sig = req.headers.get("x-hub-signature-256");

    if (!env.WHATSAPP_APP_SECRET) {
      throw new AppError(503, "WEBHOOK_NOT_CONFIGURED", "WHATSAPP_APP_SECRET is not configured.");
    }
    if (!verifyHmacSha256Signature(rawBody, sig, env.WHATSAPP_APP_SECRET)) {
      throw new AppError(401, "INVALID_SIGNATURE", "Invalid WhatsApp webhook signature.");
    }

    const payload = JSON.parse(rawBody) as {
      entry?: {
        changes?: {
          value?: {
            statuses?: { id: string; status: string }[];
            messages?: { from: string; text?: { body?: string } }[];
          };
        }[];
      }[];
    };

    const repo = getBackendRepository();
    let statusUpdates = 0;

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const st of change.value?.statuses ?? []) {
          if (st.status === "delivered" || st.status === "read") {
            const matched = await repo.updateAttemptByProviderMessageId(st.id, "delivered");
            if (matched) statusUpdates += 1;
          } else if (st.status === "failed") {
            const matched = await repo.updateAttemptByProviderMessageId(st.id, "failed");
            if (matched) statusUpdates += 1;
          }
        }
      }
    }

    return ok({ received: true, statusUpdates });
  } catch (err) {
    return handleApiError(err);
  }
}
