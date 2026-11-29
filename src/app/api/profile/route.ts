import { SESSION_COOKIE_NAME, requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { bootstrapNewUserWorkspace } from "@/server/modules/auth/auth-service";
import { ProfileUpdateSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();
    let profile = await repo.getProfile(session.userId);
    if (!profile) {
      profile = await bootstrapNewUserWorkspace(
        session.userId,
        session.email,
        session.displayName,
        "Asia/Kolkata"
      );
    }
    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const patch = ProfileUpdateSchema.parse(await req.json());
    const repo = getBackendRepository();
    let existing = await repo.getProfile(session.userId);
    if (!existing) {
      existing = await bootstrapNewUserWorkspace(
        session.userId,
        session.email,
        session.displayName,
        "Asia/Kolkata"
      );
    }
    const updated = await repo.upsertProfile(session.userId, { ...existing, ...patch });
    await repo.recordAuditEvent({
      ownerId: session.userId,
      actor: "user",
      safetyTier: "low_write",
      actionName: "profile.update",
      targetType: "user_profile",
      targetId: session.userId,
      outcome: "completed",
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = (await req.json().catch(() => ({}))) as { confirmDelete?: boolean };
    if (!body.confirmDelete) {
      throw new AppError(400, "CONFIRMATION_REQUIRED", "Explicit confirmDelete: true is required.");
    }
    await getBackendRepository().deleteUserAccount(session.userId);
    const res = ok({ deleted: true, userId: session.userId });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
