import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "sadeka_session";
export const SESSION_MAX_AGE_DEFAULT_SECONDS = 12 * 60 * 60; // 12 hours (1 workday)
export const SESSION_MAX_AGE_REMEMBER_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface SessionPayload {
  userId: number;
  username: string;
  email: string;
  namaLengkap: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable must be set (min 32 chars recommended).");
    }
    // Development fallback only
    return new TextEncoder().encode("sadeka-dev-fallback-secret-change-in-prod");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: SessionPayload,
  rememberMe = false
): Promise<string> {
  const maxAge = rememberMe
    ? SESSION_MAX_AGE_REMEMBER_SECONDS
    : SESSION_MAX_AGE_DEFAULT_SECONDS;

  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    email: payload.email,
    namaLengkap: payload.namaLengkap,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });

    const userId = Number(payload.userId ?? payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }

    return {
      userId,
      username: String(payload.username ?? ""),
      email: String(payload.email ?? ""),
      namaLengkap: String(payload.namaLengkap ?? ""),
    };
  } catch {
    return null;
  }
}
