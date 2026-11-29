import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { getProviderReadiness, getServerEnv } from "@/server/config/env";
import { AppError } from "@/server/http/response";

export const SESSION_COOKIE_NAME = "anchor_session_token";

export interface AuthSession {
  userId: string;
  email: string;
  displayName: string;
  provider: "supabase" | "local_signed";
}

function getSigningSecret(): string {
  const env = getServerEnv();
  return env.SUPABASE_SERVICE_ROLE_KEY || env.CRON_SECRET || "anchor-local-dev-ephemeral-signing-key";
}

export function signLocalSessionToken(payload: { userId: string; email: string; displayName: string }): string {
  const data = Buffer.from(
    JSON.stringify({ ...payload, iat: Date.now() }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyLocalSessionToken(token: string): AuthSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSigningSecret()).update(data).digest("base64url");
  const bufA = Buffer.from(sig, "utf8");
  const bufB = Buffer.from(expectedSig, "utf8");
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as {
      userId: string;
      email: string;
      displayName: string;
    };
    if (!parsed.userId || !parsed.email) return null;
    return {
      userId: parsed.userId,
      email: parsed.email,
      displayName: parsed.displayName || parsed.email,
      provider: "local_signed",
    };
  } catch {
    return null;
  }
}

export async function resolveOptionalAuthSession(req?: Request): Promise<AuthSession | null> {
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);

  let bearerToken: string | null = null;
  let cookieToken: string | null = null;

  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      bearerToken = authHeader.slice(7).trim();
    }
    const cookieHeader = req.headers.get("cookie") || "";
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
    if (match) {
      cookieToken = decodeURIComponent(match[1]);
    }
  } else {
    try {
      const hdrs = await headers();
      const authHeader = hdrs.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        bearerToken = authHeader.slice(7).trim();
      }
      const cookieStore = await cookies();
      cookieToken = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
    } catch {
      // Outside Next request scope (e.g., direct unit tests)
    }
  }

  const rawToken = bearerToken || cookieToken;
  if (!rawToken) return null;

  if (readiness.supabase) {
    const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${rawToken}` } },
    });
    const { data, error } = await client.auth.getUser(rawToken);
    if (!error && data.user) {
      return {
        userId: data.user.id,
        email: data.user.email ?? "",
        displayName: (data.user.user_metadata?.full_name as string) || data.user.email || "User",
        provider: "supabase",
      };
    }
    return null;
  }

  return verifyLocalSessionToken(rawToken);
}

export async function requireAuthSession(req?: Request): Promise<AuthSession> {
  const session = await resolveOptionalAuthSession(req);
  if (!session) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication is required to access this resource.");
  }
  return session;
}

export function requireWorkerCronAuth(req: Request): void {
  const env = getServerEnv();
  const authHeader = req.headers.get("authorization");
  const expected = env.CRON_SECRET ? `Bearer ${env.CRON_SECRET}` : null;

  if (expected) {
    if (authHeader !== expected) {
      throw new AppError(401, "INVALID_CRON_SECRET", "Invalid worker authorization secret.");
    }
    return;
  }

  if (env.NODE_ENV === "production") {
    throw new AppError(503, "CRON_NOT_CONFIGURED", "CRON_SECRET must be set in production.");
  }
}
