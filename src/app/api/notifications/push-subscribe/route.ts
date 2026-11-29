import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { created, handleApiError } from "@/server/http/response";
import { PushSubscriptionSchema } from "@/server/validation/schemas";

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = PushSubscriptionSchema.parse(await req.json());
    const saved = await getBackendRepository().savePushSubscription({
      ownerId: session.userId,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      authSecret: body.keys.auth,
    });
    return created(saved);
  } catch (err) {
    return handleApiError(err);
  }
}
