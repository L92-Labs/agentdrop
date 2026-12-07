const ISSUER = "https://cloud.google.com/iap";
const KEYS_URL = "https://www.gstatic.com/iap/verify/public_key-jwk";
const KEY_TTL_MS = 300_000;
const REFRESH_GAP_MS = 30_000;

let keys = new Map<string, CryptoKey>();
let expiresAt = 0;
let nextRefreshAt = 0;
let refreshing: Promise<void> | undefined;

function decode(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid JWT encoding");
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

async function refresh(now: number): Promise<void> {
  if (!refreshing && nextRefreshAt <= now) {
    nextRefreshAt = now + REFRESH_GAP_MS;
    refreshing = (async () => {
      const res = await fetch(KEYS_URL, { signal: AbortSignal.timeout(5_000), redirect: "error" });
      if (!res.ok) return;
      const payload = await res.json() as { keys?: Array<JsonWebKey & { kid?: string }> };
      const next = new Map<string, CryptoKey>();
      for (const jwk of payload.keys ?? []) {
        if (jwk.kid && jwk.kty === "EC" && jwk.crv === "P-256") {
          next.set(jwk.kid, await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]));
        }
      }
      if (next.size) {
        keys = next;
        expiresAt = Date.now() + KEY_TTL_MS;
      }
    })().catch(() => {}).finally(() => { refreshing = undefined; });
  }
  await refreshing;
}

export async function verifyIapAssertion(jwt: string | undefined, audience: string) {
  if (!jwt || !audience || jwt.length > 8192) return null;
  try {
    const parts = jwt.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts as [string, string, string];
    const decoder = new TextDecoder();
    const { alg, kid } = JSON.parse(decoder.decode(decode(header)));
    if (alg !== "ES256" || typeof kid !== "string" || !kid) return null;
    const claims = JSON.parse(decoder.decode(decode(payload)));
    const now = Date.now();
    const nowSec = now / 1000;
    if (claims.iss !== ISSUER || claims.aud !== audience || typeof claims.sub !== "string" ||
        !claims.sub || !Number.isSafeInteger(claims.exp) || !Number.isSafeInteger(claims.iat) ||
        claims.exp <= nowSec || claims.iat > nowSec + 30 || claims.exp <= claims.iat ||
        claims.exp - claims.iat > 630) return null;
    if (expiresAt <= now || !keys.has(kid)) await refresh(now);
    const key = expiresAt > Date.now() ? keys.get(kid) : undefined;
    if (!key || !(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key,
      decode(signature), new TextEncoder().encode(header + "." + payload)))) return null;
    return { subject: "iap:" + claims.sub, email: typeof claims.email === "string" ? claims.email : null };
  } catch {
    return null;
  }
}
