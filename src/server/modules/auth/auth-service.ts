import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import type { UserProfile } from "@/domain/models";
import { getProviderReadiness, getServerEnv } from "@/server/config/env";
import { getBackendRepository } from "@/server/db";
import { signLocalSessionToken } from "@/server/auth/context";
import { AppError } from "@/server/http/response";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(derived, "hex");
  const b = Buffer.from(expectedHex, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function bootstrapNewUserWorkspace(
  ownerId: string,
  email: string,
  displayName: string,
  timezone: string
) {
  const repo = getBackendRepository();
  const existingProfile = await repo.getProfile(ownerId);
  if (existingProfile) return existingProfile;

  const now = new Date().toISOString();
  const defaultProfile: UserProfile = {
    name: displayName,
    timezone,
    email,
    emailVerified: false,
    phone: "",
    workStartHour: 9,
    workEndHour: 21,
    bufferMinutesPerDay: 90,
    dailyPriorityCap: 3,
    quietHoursStart: "22:30",
    quietHoursEnd: "07:00",
    maxDailyNotifications: 6,
    notificationsPaused: false,
    adaptiveMode: "normal",
    aiAssistanceEnabled: true,
    analyticsEnabled: true,
    onboardingCompleted: false,
  };

  const saved = await repo.upsertProfile(ownerId, defaultProfile);

  const defaultAreas = [
    { name: "Academics & Learning", color: "#1B6B82", description: "Coursework, exams & study" },
    { name: "Career & Build", color: "#2B6E4F", description: "Internships, projects & interviews" },
    { name: "Relationships", color: "#B86B1B", description: "People, promises & follow-ups" },
    { name: "Health & Routines", color: "#4D6A88", description: "Movement, rest & daily anchors" },
    { name: "Life Admin", color: "#7B6148", description: "Bills, renewals, documents & errands" },
  ];

  for (const area of defaultAreas) {
    await repo.lifeAreas.create(ownerId, {
      id: crypto.randomUUID(),
      ...area,
      createdAt: now,
      updatedAt: now,
    });
  }

  await repo.rules.create(ownerId, {
    id: "rule-priority-cap",
    name: "Limit daily major priorities",
    description: "Flags when more than N top priorities are scheduled today.",
    conditionSummary: "Top priorities planned for today > threshold",
    actionSummary: "Show gentle overload notice and suggest moving extras",
    enabled: true,
    approvalPolicy: "automatic_notice",
    thresholdValue: 3,
  });

  await repo.rules.create(ownerId, {
    id: "rule-project-next-action",
    name: "Every active project needs a next action",
    description: "Catches projects drifting without an active next step.",
    conditionSummary: "Project is active/stalled AND nextActionTaskId missing",
    actionSummary: "Highlight project in Today attention signals",
    enabled: true,
    approvalPolicy: "automatic_notice",
  });

  await repo.rules.create(ownerId, {
    id: "rule-postpone-breakdown",
    name: "Prompt First-Move breakdown after repeated postponements",
    description: "Suggest shrinking or splitting tasks moved 2+ times.",
    conditionSummary: "Task postponeCount >= threshold",
    actionSummary: "Offer 5-min First Move starter or subtask split",
    enabled: true,
    approvalPolicy: "ask_before_changing",
    thresholdValue: 2,
  });

  return saved;
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
  timezone: string;
}) {
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);
  const repo = getBackendRepository();

  if (readiness.supabase) {
    const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    const { data, error } = await client.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { full_name: input.displayName, timezone: input.timezone } },
    });
    if (error || !data.user) {
      throw new AppError(400, "AUTH_REGISTER_FAILED", error?.message ?? "Registration failed.");
    }
    await bootstrapNewUserWorkspace(data.user.id, input.email, input.displayName, input.timezone);
    return {
      user: { id: data.user.id, email: input.email, displayName: input.displayName },
      token: data.session?.access_token ?? null,
      emailConfirmationRequired: !data.session,
      provider: "supabase" as const,
    };
  }

  const existing = await repo.findAuthUserByEmail(input.email);
  if (existing) {
    throw new AppError(409, "EMAIL_IN_USE", "An account with this email already exists.");
  }

  const userId = crypto.randomUUID();
  await repo.createAuthUser({
    id: userId,
    email: input.email.toLowerCase(),
    displayName: input.displayName,
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  });

  await bootstrapNewUserWorkspace(userId, input.email.toLowerCase(), input.displayName, input.timezone);
  const token = signLocalSessionToken({
    userId,
    email: input.email.toLowerCase(),
    displayName: input.displayName,
  });

  return {
    user: { id: userId, email: input.email.toLowerCase(), displayName: input.displayName },
    token,
    emailConfirmationRequired: false,
    provider: "local_signed" as const,
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);
  const repo = getBackendRepository();

  if (readiness.supabase) {
    const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    const { data, error } = await client.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (error || !data.user || !data.session) {
      throw new AppError(401, "INVALID_CREDENTIALS", error?.message ?? "Invalid email or password.");
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? input.email,
        displayName: (data.user.user_metadata?.full_name as string) || input.email,
      },
      token: data.session.access_token,
      provider: "supabase" as const,
    };
  }

  const found = await repo.findAuthUserByEmail(input.email);
  if (!found || !verifyPassword(input.password, found.passwordHash)) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const token = signLocalSessionToken({
    userId: found.id,
    email: found.email,
    displayName: found.displayName,
  });

  return {
    user: { id: found.id, email: found.email, displayName: found.displayName },
    token,
    provider: "local_signed" as const,
  };
}

export async function recoverUserPassword(email: string) {
  const env = getServerEnv();
  const readiness = getProviderReadiness(env);

  if (readiness.supabase) {
    const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
    });
    return { dispatched: true, provider: "supabase" as const };
  }

  return {
    dispatched: false,
    provider: "local_signed" as const,
    note: "Password recovery email requires Supabase Auth configuration in .env.local.",
  };
}
