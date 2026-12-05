import { createHmac, timingSafeEqual } from "node:crypto";

const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const sign = (data, secret) => createHmac("sha256", secret).update(data).digest("base64url");
const HEADER = b64({ alg: "HS256", typ: "JWT" });

export function signToken(payload, secret, ttlSeconds, now = Date.now()) {
  const iat = Math.floor(now / 1000);
  const body = b64({ ...payload, iat, exp: iat + ttlSeconds });
  return `${HEADER}.${body}.${sign(`${HEADER}.${body}`, secret)}`;
}

// Returns the payload, or null for anything invalid, tampered or expired.
export function verifyToken(token, secret, now = Date.now()) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3 || parts[0] !== HEADER) return null; // pins alg to HS256 (rejects "none")
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`, secret));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    return typeof payload.exp === "number" && payload.exp > now / 1000 ? payload : null;
  } catch {
    return null;
  }
}
