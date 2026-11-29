import { z } from "zod";

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_NAME: z.string().default("ANCHOR"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),

  // Supabase (Phase 2)
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),

  // AI (Phase 3 + Role-Based Model Registry)
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_FAST_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_REASONING_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_MULTIMODAL_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_EMBEDDING_MODEL: z.string().default("text-embedding-004"),

  // Google Workspace OAuth 2.0 + Encrypted Token Storage
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  GOOGLE_REDIRECT_URI: z.string().optional().default(""),
  GOOGLE_TOKEN_ENCRYPTION_KEY: z.string().optional().default(""),

  // Durable Worker Cron Auth
  CRON_SECRET: z.string().optional().default(""),

  // Email (Resend)
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM_ADDRESS: z.string().optional().default(""),

  // Official WhatsApp Business Platform Cloud API
  WHATSAPP_CLOUD_API_TOKEN: z.string().optional().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(""),
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: z.string().optional().default(""),
  WHATSAPP_APP_SECRET: z.string().optional().default(""),
  WHATSAPP_TEMPLATE_NAME: z.string().default("anchor_reminder_utility"),

  // Web Push (VAPID)
  VAPID_PUBLIC_KEY: z.string().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().optional().default(""),
  VAPID_SUBJECT: z.string().default("mailto:reminders@anchor.example"),

  // Optional Regional SMS Provider
  SMS_PROVIDER_WEBHOOK_URL: z.string().optional().default(""),
  SMS_PROVIDER_API_KEY: z.string().optional().default(""),
  SMS_SENDER_ID: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export function getServerEnv(): ServerEnv {
  return ServerEnvSchema.parse(process.env);
}

export interface ProviderReadiness {
  supabase: boolean;
  supabaseAdmin: boolean;
  gemini: boolean;
  googleOAuth: boolean;
  email: boolean;
  whatsapp: boolean;
  webPush: boolean;
  sms: boolean;
  cronProtected: boolean;
}

export function getProviderReadiness(env = getServerEnv()): ProviderReadiness {
  return {
    supabase: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    supabaseAdmin: Boolean(
      env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY
    ),
    gemini: Boolean(env.GEMINI_API_KEY),
    googleOAuth: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REDIRECT_URI),
    email: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM_ADDRESS),
    whatsapp: Boolean(env.WHATSAPP_CLOUD_API_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
    webPush: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
    sms: Boolean(env.SMS_PROVIDER_WEBHOOK_URL && env.SMS_PROVIDER_API_KEY),
    cronProtected: Boolean(env.CRON_SECRET),
  };
}
