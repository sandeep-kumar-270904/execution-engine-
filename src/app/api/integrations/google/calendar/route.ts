import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import {
  createGoogleCalendarEvent,
  listGoogleCalendarEvents,
} from "@/server/integrations/google/adapters";

const CreateEventSchema = z.object({
  summary: z.string().min(1).max(240),
  startIso: z.string().min(10),
  endIso: z.string().min(10),
  description: z.string().max(2000).optional(),
  confirm: z.boolean().default(false),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { searchParams } = new URL(req.url);
    const res = await listGoogleCalendarEvents({
      ownerId: session.userId,
      timeMin: searchParams.get("timeMin") ?? undefined,
      timeMax: searchParams.get("timeMax") ?? undefined,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = CreateEventSchema.parse(await req.json());
    const res = await createGoogleCalendarEvent({
      ownerId: session.userId,
      ...body,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
