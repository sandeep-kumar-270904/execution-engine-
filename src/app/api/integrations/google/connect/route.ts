import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { initiateGoogleOAuthConnect } from "@/server/integrations/google/oauth";
import type { GoogleCapabilityKey } from "@/server/integrations/google/scopes";

const CapabilityArraySchema = z.array(
  z.enum([
    "identity_email",
    "calendar_read",
    "calendar_write",
    "gmail_read",
    "gmail_compose",
    "gmail_send",
    "drive_file",
    "drive_read",
    "docs_rw",
    "sheets_rw",
    "tasks_rw",
  ])
);

const ConnectBodySchema = z.object({
  capabilities: CapabilityArraySchema.default(["identity_email", "calendar_read"]),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const rawCaps = new URL(req.url).searchParams.get("capabilities");
    const parsedCaps = rawCaps
      ? CapabilityArraySchema.parse(rawCaps.split(",").map((s) => s.trim()).filter(Boolean))
      : (["identity_email", "calendar_read"] as GoogleCapabilityKey[]);

    const out = await initiateGoogleOAuthConnect({
      ownerId: session.userId,
      capabilities: parsedCaps,
    });
    return ok(out);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = ConnectBodySchema.parse(await req.json().catch(() => ({})));
    const out = await initiateGoogleOAuthConnect({
      ownerId: session.userId,
      capabilities: body.capabilities,
    });
    return ok(out);
  } catch (err) {
    return handleApiError(err);
  }
}
