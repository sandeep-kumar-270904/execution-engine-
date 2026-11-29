import { SESSION_COOKIE_NAME } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { registerUser } from "@/server/modules/auth/auth-service";
import { checkRateLimit } from "@/server/security/rate-limit";
import { AppError } from "@/server/http/response";
import { RegisterSchema } from "@/server/validation/schemas";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const limit = checkRateLimit(`auth-reg:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      throw new AppError(429, "RATE_LIMITED", "Too many registration attempts. Please wait a minute.");
    }
    const body = RegisterSchema.parse(await req.json());
    const result = await registerUser(body);
    const res = ok(result, 201);
    if (result.token) {
      res.cookies.set(SESSION_COOKIE_NAME, result.token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
