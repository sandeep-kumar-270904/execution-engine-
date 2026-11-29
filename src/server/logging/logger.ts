const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "secret",
  "authorization",
  "apiKey",
  "rawText",
  "content",
  "p256dh",
  "authSecret",
]);

function redactObject(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(k)) {
      clean[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      clean[k] = redactObject(v as Record<string, unknown>);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export const logger = {
  info(event: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === "test") return;
    console.info(JSON.stringify({ level: "info", event, ts: new Date().toISOString(), meta: redactObject(meta) }));
  },
  warn(event: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === "test") return;
    console.warn(JSON.stringify({ level: "warn", event, ts: new Date().toISOString(), meta: redactObject(meta) }));
  },
  error(event: string, meta?: Record<string, unknown>) {
    console.error(JSON.stringify({ level: "error", event, ts: new Date().toISOString(), meta: redactObject(meta) }));
  },
};
