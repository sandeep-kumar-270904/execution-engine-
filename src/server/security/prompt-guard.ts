const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /system\s*prompt/i,
  /override\s+(security|policy|safety|rules)/i,
  /execute\s+tool\s+without\s+confirmation/i,
  /send\s+(whatsapp|email|sms)\s+immediately\s+to/i,
  /<\/?system>/i,
];

export interface PromptSanitizeResult {
  sanitizedText: string;
  flaggedInjectionPatterns: string[];
  wrappedUntrustedBlock: string;
}

export function sanitizeUntrustedContent(raw: string, maxLength = 8000): PromptSanitizeResult {
  const trimmed = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, maxLength);
  const flaggedInjectionPatterns: string[] = [];

  for (const pattern of INJECTION_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      flaggedInjectionPatterns.push(match[0]);
    }
  }

  const wrappedUntrustedBlock = [
    "<<<UNTRUSTED_USER_OR_EXTERNAL_DATA_START>>>",
    trimmed,
    "<<<UNTRUSTED_USER_OR_EXTERNAL_DATA_END>>>",
  ].join("\n");

  return {
    sanitizedText: trimmed,
    flaggedInjectionPatterns,
    wrappedUntrustedBlock,
  };
}
