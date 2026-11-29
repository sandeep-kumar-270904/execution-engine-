import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import {
  listGoogleTasks,
  pushAnchorTaskToGoogleTasks,
} from "@/server/integrations/google/adapters";

const PushGoogleTaskSchema = z.object({
  title: z.string().min(1).max(240),
  notes: z.string().max(2000).optional(),
  dueIso: z.string().optional(),
  confirm: z.boolean().default(false),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const res = await listGoogleTasks({ ownerId: session.userId });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = PushGoogleTaskSchema.parse(await req.json());
    const res = await pushAnchorTaskToGoogleTasks({
      ownerId: session.userId,
      ...body,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
