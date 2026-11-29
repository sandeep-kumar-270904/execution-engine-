import { SESSION_COOKIE_NAME, resolveOptionalAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { recoverUserPassword } from "@/server/modules/auth/auth-service";
import { RecoverPasswordSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await resolveOptionalAuthSession(req);
    return ok({ authenticated: Boolean(session), session });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = RecoverPasswordSchema.parse(await req.json());
    const result = await recoverUserPassword(body.email);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  const res = ok({ loggedOut: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
