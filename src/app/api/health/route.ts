import { getProviderReadiness } from "@/server/config/env";
import { getBackendRepository } from "@/server/db";
import { ok } from "@/server/http/response";

export async function GET() {
  const repo = getBackendRepository();
  const readiness = getProviderReadiness();
  return ok({
    service: "anchor-backend",
    status: "healthy",
    repositoryMode: repo.mode,
    providers: readiness,
    timestamp: new Date().toISOString(),
  });
}
