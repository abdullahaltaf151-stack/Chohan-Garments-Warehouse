import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "cg_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyCredentials(username: string, password: string) {
  const expectedUsername = process.env.APP_USERNAME;
  const passwordHash = process.env.APP_PASSWORD_HASH;
  if (!expectedUsername || !passwordHash) return false;

  const [salt, expected] = passwordHash.split(":");
  if (!salt || !expected || !safeEqual(username, expectedUsername)) return false;
  return safeEqual(scryptSync(password, salt, 64).toString("hex"), expected);
}

export function createSession(username: string) {
  const sessionSecret = process.env.APP_SESSION_SECRET;
  if (!sessionSecret) throw new Error("APP_SESSION_SECRET is not configured.");
  const payload = Buffer.from(JSON.stringify({
    username,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  })).toString("base64url");
  const signature = createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySession(token: string | undefined) {
  if (!token || !process.env.APP_SESSION_SECRET) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", process.env.APP_SESSION_SECRET).update(payload).digest("base64url");
  if (!safeEqual(signature, expected)) return null;

  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const session = parsed as { username?: unknown; expiresAt?: unknown };
    if (
      typeof session.username !== "string"
      || session.username !== process.env.APP_USERNAME
      || typeof session.expiresAt !== "number"
      || session.expiresAt <= Math.floor(Date.now() / 1000)
    ) return null;
    return { username: session.username };
  } catch {
    return null;
  }
}
