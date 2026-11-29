import { getProviderReadiness, getServerEnv } from "@/server/config/env";
import { InMemoryBackendRepository } from "./in-memory-repository";
import { SupabaseBackendRepository } from "./supabase-repository";
import type { IBackendRepository } from "./types";

let singletonRepo: IBackendRepository | null = null;

export function getBackendRepository(): IBackendRepository {
  if (singletonRepo) return singletonRepo;
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);

  if (readiness.supabase && (env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    singletonRepo = new SupabaseBackendRepository(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  } else {
    singletonRepo = new InMemoryBackendRepository();
  }
  return singletonRepo;
}

export function resetBackendRepositoryForTests() {
  singletonRepo = new InMemoryBackendRepository();
}
