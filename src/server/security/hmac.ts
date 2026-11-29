import crypto from "crypto";

export function verifyHmacSha256Signature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
  prefix = "sha256="
): boolean {
  if (!signatureHeader || !secret) return false;
  const expectedHex = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expected = `${prefix}${expectedHex}`;
  const providedBuf = Buffer.from(signatureHeader, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
