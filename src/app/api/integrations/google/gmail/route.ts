import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import {
  createOrSendGmailMessage,
  searchGmailAndExtractDrafts,
} from "@/server/integrations/google/adapters";

const GmailActionSchema = z.object({
  mode: z.enum(["draft", "send"]).default("draft"),
  to: z.string().email(),
  subject: z.string().min(1).max(240),
  bodyText: z.string().min(1).max(16_000),
  confirm: z.boolean().default(false),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const q = new URL(req.url).searchParams.get("q") ?? "is:unread";
    const res = await searchGmailAndExtractDrafts({
      ownerId: session.userId,
      query: q,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = GmailActionSchema.parse(await req.json());
    const res = await createOrSendGmailMessage({
      ownerId: session.userId,
      ...body,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
