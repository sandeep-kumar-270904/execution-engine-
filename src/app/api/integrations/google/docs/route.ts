import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { exportSnapshotToGoogleDoc } from "@/server/integrations/google/adapters";

const DocsCreateSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().max(40_000).default(""),
  confirm: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = DocsCreateSchema.parse(await req.json());
    const res = await exportSnapshotToGoogleDoc({
      ownerId: session.userId,
      ...body,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
