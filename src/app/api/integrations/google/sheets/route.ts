import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { appendGoogleSheetRows } from "@/server/integrations/google/adapters";

const SheetsAppendSchema = z.object({
  spreadsheetId: z.string().min(1),
  range: z.string().min(1).default("Sheet1!A1"),
  rows: z.array(z.array(z.union([z.string(), z.number(), z.boolean()]))).min(1).max(200),
  confirm: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = SheetsAppendSchema.parse(await req.json());
    const res = await appendGoogleSheetRows({
      ownerId: session.userId,
      ...body,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
