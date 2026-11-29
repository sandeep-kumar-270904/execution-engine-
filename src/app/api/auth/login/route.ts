import { SESSION_COOKIE_NAME } from "@/server/auth/context";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { loginUser } from "@/server/modules/auth/auth-service";
import { checkRateLimit } from "@/server/security/rate-limit";
import { LoginSchema } from "@/server/validation/schemas";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const limit = checkRateLimit(`auth-login:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      throw new AppError(429, "RATE_LIMITED", "Too many login attempts. Please wait.");
    }
    const body = LoginSchema.parse(await req.json());
    const result = await loginUser(body);
    const res = ok(result);
    res.cookies.set(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
