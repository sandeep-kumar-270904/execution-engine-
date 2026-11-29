import crypto from "crypto";
import { getProviderReadiness, getServerEnv } from "@/server/config/env";
import { getBackendRepository } from "@/server/db";
import type { GoogleConnectionEntity } from "@/server/db/types";
import { AppError } from "@/server/http/response";
import {
  decryptTokenSecret,
  encryptTokenSecret,
  generatePkcePair,
} from "@/server/security/token-crypto";
import {
  assertHasGoogleCapability,
  GOOGLE_CAPABILITY_MATRIX,
  type GoogleCapabilityKey,
  resolveScopesForCapabilities,
} from "./scopes";
import { GOOGLE_SERVICE_REGISTRY } from "./registry";

export interface GoogleTokenExchangeResult {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
  scope: string;
  email?: string;
}

export type GoogleTokenExchanger = (params: {
  code: string;
  codeVerifier: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}) => Promise<GoogleTokenExchangeResult>;

export type GoogleTokenRefresher = (params: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}) => Promise<{ accessToken: string; expiresInSeconds: number }>;

async function defaultGoogleTokenExchanger(params: {
  code: string;
  codeVerifier: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<GoogleTokenExchangeResult> {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    code_verifier: params.codeVerifier,
    grant_type: "authorization_code",
  });

  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const json = (await resp.json()) as Record<string, unknown>;
  if (!resp.ok || typeof json.access_token !== "string") {
    throw new AppError(502, "GOOGLE_OAUTH_EXCHANGE_FAILED", String(json.error_description ?? "Token exchange failed."));
  }
  return {
    accessToken: json.access_token,
    refreshToken: typeof json.refresh_token === "string" ? json.refresh_token : undefined,
    expiresInSeconds: Number(json.expires_in ?? 3600),
    scope: typeof json.scope === "string" ? json.scope : "",
  };
}

async function defaultGoogleTokenRefresher(params: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}): Promise<{ accessToken: string; expiresInSeconds: number }> {
  const body = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    grant_type: "refresh_token",
  });
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const json = (await resp.json()) as Record<string, unknown>;
  if (!resp.ok || typeof json.access_token !== "string") {
    throw new AppError(401, "GOOGLE_TOKEN_REFRESH_FAILED", "Google refresh token was rejected or revoked.");
  }
  return {
    accessToken: json.access_token,
    expiresInSeconds: Number(json.expires_in ?? 3600),
  };
}

export async function initiateGoogleOAuthConnect(opts: {
  ownerId: string;
  capabilities: GoogleCapabilityKey[];
  allowUnconfiguredPreview?: boolean;
}): Promise<{
  authorizationUrl: string;
  state: string;
  requestedScopes: string[];
  pkceChallengeMethod: "S256";
}> {
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);
  if (!readiness.googleOAuth && !opts.allowUnconfiguredPreview) {
    throw new AppError(
      503,
      "NOT_CONFIGURED",
      "Google Workspace OAuth is not configured (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` required)."
    );
  }

  const scopes = resolveScopesForCapabilities(opts.capabilities);
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const state = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

  await getBackendRepository().saveOAuthPendingState({
    state,
    ownerId: opts.ownerId,
    codeVerifier,
    requestedCapabilities: opts.capabilities,
    expiresAt,
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID || "unconfigured-client-id");
  authUrl.searchParams.set("redirect_uri", env.GOOGLE_REDIRECT_URI || `${env.NEXT_PUBLIC_APP_URL}/api/integrations/google/callback`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scopes.join(" "));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("include_granted_scopes", "true");
  authUrl.searchParams.set("prompt", "consent");

  return {
    authorizationUrl: authUrl.toString(),
    state,
    requestedScopes: scopes,
    pkceChallengeMethod: "S256",
  };
}

export async function completeGoogleOAuthCallback(opts: {
  ownerId: string;
  code: string;
  state: string;
  tokenExchanger?: GoogleTokenExchanger;
}): Promise<{
  connected: true;
  googleEmail?: string;
  grantedScopes: string[];
}> {
  const repo = getBackendRepository();
  const pending = await repo.consumeOAuthPendingState(opts.state, opts.ownerId);
  if (!pending) {
    throw new AppError(400, "INVALID_OAUTH_STATE", "OAuth state token is invalid, expired, or belongs to another user.");
  }

  const env = getServerEnv();
  const readiness = getProviderReadiness(env);
  if (!opts.tokenExchanger && !readiness.googleOAuth) {
    throw new AppError(503, "NOT_CONFIGURED", "Google Workspace OAuth credentials are not configured.");
  }

  const exchanger = opts.tokenExchanger ?? defaultGoogleTokenExchanger;
  const exchanged = await exchanger({
    code: opts.code,
    codeVerifier: pending.codeVerifier,
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: env.GOOGLE_REDIRECT_URI,
  });

  const existing = await repo.getGoogleConnection(opts.ownerId);
  const refreshToStore = exchanged.refreshToken
    ? encryptTokenSecret(exchanged.refreshToken)
    : existing?.encryptedRefreshToken;

  if (!refreshToStore) {
    throw new AppError(400, "MISSING_REFRESH_TOKEN", "Google did not return a refresh token; retry with prompt=consent.");
  }

  const grantedScopes = Array.from(
    new Set([
      ...(existing?.grantedScopes ?? []),
      ...exchanged.scope.split(/\s+/).filter(Boolean),
    ])
  );

  const saved = await repo.upsertGoogleConnection({
    ownerId: opts.ownerId,
    provider: "google",
    googleEmail: exchanged.email ?? existing?.googleEmail,
    grantedScopes,
    encryptedRefreshToken: refreshToStore,
    status: "connected",
    lastSyncAt: new Date().toISOString(),
  });

  await repo.recordAuditEvent({
    ownerId: opts.ownerId,
    actor: "user",
    safetyTier: "confirm_important",
    actionName: "google.oauth.connect",
    targetType: "google_connection",
    targetId: saved.id,
    outcome: "completed",
  });

  return {
    connected: true,
    googleEmail: saved.googleEmail,
    grantedScopes: saved.grantedScopes,
  };
}

export async function getGoogleIntegrationStatus(ownerId: string) {
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);
  const conn = await getBackendRepository().getGoogleConnection(ownerId);

  return {
    providerConfigured: readiness.googleOAuth,
    status: !readiness.googleOAuth
      ? conn?.status === "connected"
        ? "connected_test_mode"
        : "not_configured"
      : conn?.status ?? "disconnected",
    googleEmail: conn?.googleEmail ?? null,
    grantedScopes: conn?.grantedScopes ?? [],
    lastSyncAt: conn?.lastSyncAt ?? null,
    capabilityMatrix: Object.values(GOOGLE_CAPABILITY_MATRIX),
    serviceRegistry: GOOGLE_SERVICE_REGISTRY,
  };
}

export async function disconnectGoogleIntegration(
  ownerId: string,
  revoker?: (refreshToken: string) => Promise<void>
): Promise<{ disconnected: boolean }> {
  const repo = getBackendRepository();
  const existing = await repo.getGoogleConnection(ownerId);
  if (!existing) return { disconnected: false };

  try {
    const refreshToken = decryptTokenSecret(existing.encryptedRefreshToken);
    if (revoker) {
      await revoker(refreshToken);
    } else if (getProviderReadiness().googleOAuth) {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refreshToken)}`, {
        method: "POST",
      }).catch(() => undefined);
    }
  } catch {
    // Still delete local connection even if upstream revoke fails
  }

  const deleted = await repo.deleteGoogleConnection(ownerId);
  await repo.recordAuditEvent({
    ownerId,
    actor: "user",
    safetyTier: "confirm_important",
    actionName: "google.oauth.disconnect",
    targetType: "google_connection",
    targetId: existing.id,
    outcome: "completed",
  });

  return { disconnected: deleted };
}

export async function resolveGoogleAccessContext(opts: {
  ownerId: string;
  requiredCapability: GoogleCapabilityKey;
  tokenRefresher?: GoogleTokenRefresher;
}): Promise<{ connection: GoogleConnectionEntity; accessToken: string }> {
  const repo = getBackendRepository();
  const conn = assertHasGoogleCapability(await repo.getGoogleConnection(opts.ownerId), opts.requiredCapability);
  const refreshToken = decryptTokenSecret(conn.encryptedRefreshToken);
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);

  if (!opts.tokenRefresher && !readiness.googleOAuth) {
    throw new AppError(503, "NOT_CONFIGURED", "Google Workspace OAuth credentials are not configured.");
  }

  const refresher = opts.tokenRefresher ?? defaultGoogleTokenRefresher;
  const refreshed = await refresher({
    refreshToken,
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
  });

  return { connection: conn, accessToken: refreshed.accessToken };
}
