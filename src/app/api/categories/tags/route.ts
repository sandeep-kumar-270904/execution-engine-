import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { created, handleApiError, ok } from "@/server/http/response";
import { CustomTagCreateSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const tags = await getBackendRepository().listTags(session.userId);
    return ok({ tags });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = CustomTagCreateSchema.parse(await req.json());
    const tags = await getBackendRepository().addTag(session.userId, body.name);
    return created({ tags });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { searchParams } = new URL(req.url);
    const name = searchParams.get("name") || "";
    const tags = await getBackendRepository().removeTag(session.userId, name);
    return ok({ tags });
  } catch (err) {
    return handleApiError(err);
  }
}
