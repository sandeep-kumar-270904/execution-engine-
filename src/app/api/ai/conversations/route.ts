import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { created, handleApiError, ok } from "@/server/http/response";

const ConversationCreateSchema = z.object({
  title: z.string().min(1).max(160).default("ANCHOR Assistant Session"),
  initialMessage: z.string().max(4000).optional(),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const items = await getBackendRepository().listAiConversations(session.userId);
    return ok({ items, total: items.length });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = ConversationCreateSchema.parse(await req.json());
    const initialMessages = body.initialMessage
      ? [
          {
            role: "user" as const,
            content: body.initialMessage,
            createdAt: new Date().toISOString(),
          },
        ]
      : [];
    const conv = await getBackendRepository().createAiConversation(session.userId, body.title, initialMessages);
    return created(conv);
  } catch (err) {
    return handleApiError(err);
  }
}
