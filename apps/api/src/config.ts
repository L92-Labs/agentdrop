import { VISIBILITIES, type Visibility } from "./shared";
import { loadLimits, type Limits, type LimitsEnv } from "./limits";
import type { ObjectStore, SqlDatabase } from "./ports";

export interface AppEnv extends LimitsEnv {
  readonly DB: SqlDatabase;
  readonly DATA: ObjectStore;
  readonly CORS_ORIGINS: string;
  /** Public origin for returned links. Empty = the origin of each request. */
  readonly PUBLIC_BASE_URL?: string;
  readonly TOKEN_PEPPER: string;
  /** Optional: when set, creating a device requires this token (private instance). */
  readonly ENROLL_TOKEN?: string;
  readonly TURNSTILE_SITE_KEY?: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly CF_ACCESS_TEAM_DOMAIN?: string;
  readonly CF_ACCESS_AUD?: string;
  /** Visibility applied when an upload does not name one. */
  readonly DEFAULT_VISIBILITY?: string;
  /** Comma-separated visibilities this instance accepts. */
  readonly ALLOWED_VISIBILITIES?: string;
}

export interface VisibilityPolicy {
  /** Applied when an upload names no visibility. Always one of `allowed`. */
  readonly defaultVisibility: Visibility;
  /** Accepted visibilities, most private first. Never empty. */
  readonly allowed: readonly Visibility[];
}

export interface Config {
  readonly corsOrigins: ReadonlySet<string>;
  readonly publicBaseUrl: string;
  readonly limits: Limits;
  readonly visibility: VisibilityPolicy;
  /** Cloudflare Access login (dashboard, device linking) is configured. */
  readonly accessEnabled: boolean;
  /** Turnstile verification is configured. */
  readonly turnstileEnabled: boolean;
}

/** Canonical order, most private first. Also the fallback order when the policy names nothing valid. */
const VISIBILITY_ORDER: readonly Visibility[] = ["private", "secret", "public"];

function parseList(raw: string | undefined): ReadonlySet<string> {
  const out = new Set<string>();
  for (const piece of (raw ?? "").split(",")) {
    const value = piece.trim();
    if (value) out.add(value);
  }
  return out;
}

/**
 * Visibility policy from env, like the limits: a missing or unrecognized value
 * falls back to its default. An allow-list with no recognized name means all
 * three. A default that is not allowed becomes the most private allowed
 * visibility, so a bad setting never publishes more than the operator allowed.
 */
export function loadVisibilityPolicy(env: { DEFAULT_VISIBILITY?: string; ALLOWED_VISIBILITIES?: string }): VisibilityPolicy {
  const named = parseList(env.ALLOWED_VISIBILITIES?.toLowerCase());
  const recognized = VISIBILITY_ORDER.filter((v) => named.has(v));
  const allowed = recognized.length > 0 ? recognized : VISIBILITY_ORDER;
  const requested = (env.DEFAULT_VISIBILITY ?? "").trim().toLowerCase() as Visibility;
  const candidate = VISIBILITIES.includes(requested) ? requested : "public";
  const defaultVisibility = allowed.includes(candidate) ? candidate : allowed[0]!;
  return { defaultVisibility, allowed };
}

export function loadConfig(env: AppEnv, requestUrl?: string): Config {
  const configured = (env.PUBLIC_BASE_URL ?? "").trim().replace(/\/$/, "");
  const fallback = requestUrl ? new URL(requestUrl).origin : "";
  return {
    corsOrigins: parseList(env.CORS_ORIGINS),
    publicBaseUrl: configured || fallback,
    limits: loadLimits(env),
    visibility: loadVisibilityPolicy(env),
    accessEnabled: Boolean(env.CF_ACCESS_TEAM_DOMAIN?.trim() && env.CF_ACCESS_AUD?.trim()),
    turnstileEnabled: Boolean(env.TURNSTILE_SITE_KEY?.trim() && env.TURNSTILE_SECRET_KEY?.trim()),
  };
}

/** Resolve Access-Control-Allow-Origin from configured allow-list. */
export function resolveCorsOrigin(
  allowed: ReadonlySet<string>,
  origin: string | undefined,
): string {
  if (!origin) return "*";
  if (allowed.has("*")) return origin;
  return allowed.has(origin) ? origin : "";
}

/** Secrets the Worker cannot run safely without. Returns the missing names. */
export function missingSecrets(env: Partial<AppEnv>): string[] {
  return (["TOKEN_PEPPER"] as const).filter((name) => !env[name]?.trim());
}
