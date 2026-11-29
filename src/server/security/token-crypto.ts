import crypto from "crypto";
import { AppError } from "@/server/http/response";

const ENVELOPE_VERSION = "v1";

function deriveAesKey(rawSecret: string): Buffer {
  return crypto.createHash("sha256").update(rawSecret, "utf8").digest();
}

export function getTokenEncryptionSecret(): string {
  const configured = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY?.trim();
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new AppError(
      503,
      "NOT_CONFIGURED",
      "GOOGLE_TOKEN_ENCRYPTION_KEY (minimum 16 chars) is required in production."
    );
  }
  return "anchor-dev-ephemeral-token-key-change-me";
}

export function encryptTokenSecret(plaintext: string, secret = getTokenEncryptionSecret()): string {
  const key = deriveAesKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENVELOPE_VERSION}:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptTokenSecret(envelope: string, secret = getTokenEncryptionSecret()): string {
  const parts = envelope.split(":");
  if (parts.length !== 4 || parts[0] !== ENVELOPE_VERSION) {
    throw new AppError(400, "INVALID_TOKEN_ENVELOPE", "Corrupted encrypted token payload.");
  }
  const [, ivB64, tagB64, dataB64] = parts;
  const key = deriveAesKey(secret);
  const iv = Buffer.from(ivB64, "base64url");
  const tag = Buffer.from(tagB64, "base64url");
  const ciphertext = Buffer.from(dataB64, "base64url");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

export function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
  return { codeVerifier, codeChallenge };
}
