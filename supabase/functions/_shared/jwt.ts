import { SignJWT, jwtVerify } from "https://esm.sh/jose@5.9.6?target=deno";

const ISS = "vm2026-admin";
const AUD = "vm2026-admin";

function getSecretKey(): Uint8Array {
  const explicit = Deno.env.get("ADMIN_JWT_SECRET");
  const pw = Deno.env.get("ADMIN_PASSWORD") ?? "";
  const raw = explicit && explicit.length >= 16 ? explicit : `${pw}|vm2026-admin-jwt`;
  return new TextEncoder().encode(raw);
}

export async function signAdminToken(): Promise<string> {
  const key = getSecretKey();
  return await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISS)
    .setAudience(AUD)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(key);
}

export async function verifyAdminToken(token: string | null): Promise<boolean> {
  if (!token) return false;
  try {
    const key = getSecretKey();
    await jwtVerify(token, key, { issuer: ISS, audience: AUD });
    return true;
  } catch {
    return false;
  }
}

export function getBearer(req: Request): string | null {
  const h = req.headers.get("Authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h.trim());
  return m?.[1] ?? null;
}
