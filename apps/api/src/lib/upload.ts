/** Shared upload domain helpers for HTTP + MCP. */

import type { Config } from "../config";
import type { Limits } from "../limits";
import type { SqlDatabase } from "../ports";
import { UPLOAD, type DeviceRecord, type Visibility } from "../shared";
import { artifactUrls, ownerUsage, totalStorageUsed, withinLimit } from "./device";
import { resolveRetentionDays } from "./expiry";
import { expiresAt, iso, randomId } from "./ids";
import { hashPassword } from "./password";
import { checkRateLimit, consumeRateLimit, type RateTier } from "./rate-limit";

export type VisibilityResult =
  | { ok: true; visibility: string }
  | { ok: false; error: string; hint?: string };

/**
 * Picks the visibility for an upload. A missing or unknown value takes the
 * instance default, and the default is then checked like an explicit choice:
 * a device that cannot use it gets an error rather than a more public link.
 *
 * Private links need a linked device (only the owner can open them, via the
 * dashboard). Secret links need one too, unless Access is not configured on
 * this instance — then nobody can link, so every device may create them.
 */
export function normalizeVisibility(
  raw: string | null | undefined,
  claimed: boolean,
  config: Pick<Config, "accessEnabled" | "visibility">,
): VisibilityResult {
  const visibility = typeof raw === "string"
    ? (raw.trim().toLowerCase() || config.visibility.defaultVisibility) as Visibility
    : raw == null ? config.visibility.defaultVisibility : undefined;
  if (!visibility || !config.visibility.allowed.includes(visibility)) {
    return {
      ok: false,
      error: "visibility_not_allowed",
      hint: `This instance accepts: ${config.visibility.allowed.join(", ")}`,
    };
  }
  if (claimed) return { ok: true, visibility };
  if (visibility === "private" && !config.accessEnabled) {
    return { ok: false, error: "private_requires_access", hint: "Use --secret: this instance has no account login" };
  }
  if (visibility === "private" || (visibility === "secret" && config.accessEnabled)) {
    return { ok: false, error: "private_requires_claimed_device", hint: "Run agentdrop link" };
  }
  return { ok: true, visibility };
}

export async function optionalPasswordHash(
  raw: string | null | undefined,
  pepper: string,
): Promise<string | null> {
  const pw = (raw ?? "").trim();
  if (!pw) return null;
  if (pw.length > 200) throw new Error("password_too_long");
  return hashPassword(pw, pepper);
}

export function mintShareToken(visibility: string): string | null {
  return visibility === "secret" ? randomId("sec_", 16) : null;
}

export type RatePeek = {
  allowed: boolean;
  tier: RateTier;
  remaining: number;
  key: string;
};

export type UploadAllowed = {
  ok: true;
  rate: RatePeek;
};

export type UploadDenied = {
  ok: false;
  status: 413 | 429 | 507;
  body: Record<string, unknown>;
};

/** Rate limit peek + file size cap + per-owner and instance quotas. */
export async function assertUploadAllowed(
  db: SqlDatabase,
  device: DeviceRecord,
  sizeBytes: number,
  limits: Limits,
): Promise<UploadAllowed | UploadDenied> {
  const rate = await checkRateLimit(
    db,
    device.id,
    {
      tier: "cold",
      accountId: device.account_id,
      turnstileVerifiedAt: device.turnstile_verified_at,
      dailyUploadLimit: device.daily_upload_limit,
    },
    limits,
    { consume: false },
  );
  if (!rate.allowed) {
    return { ok: false, status: 429, body: { error: "rate_limit_exceeded", tier: rate.tier } };
  }

  if (sizeBytes > limits.maxFileBytes) {
    return {
      ok: false,
      status: 413,
      body: { error: "file_too_large", max_bytes: limits.maxFileBytes, size_bytes: sizeBytes },
    };
  }

  const usage = await ownerUsage(db, device);
  if (!withinLimit(usage.bytes, sizeBytes, limits.maxStorageBytes)) {
    return {
      ok: false,
      status: 413,
      body: {
        error: "storage_quota_exceeded",
        used_bytes: usage.bytes,
        max_bytes: limits.maxStorageBytes,
        incoming_bytes: sizeBytes,
      },
    };
  }
  if (!withinLimit(usage.count, 1, limits.maxArtifacts)) {
    return {
      ok: false,
      status: 413,
      body: { error: "artifact_limit_exceeded", count: usage.count, max_artifacts: limits.maxArtifacts },
    };
  }

  if (limits.maxTotalStorageBytes > 0) {
    const total = await totalStorageUsed(db);
    if (!withinLimit(total, sizeBytes, limits.maxTotalStorageBytes)) {
      return { ok: false, status: 507, body: { error: "instance_storage_full" } };
    }
  }

  return { ok: true, rate };
}

export type ArtifactInsert = {
  tags?: string[];
  retentionCap?: number | null;
  id: string;
  deviceId: string;
  accountId: string | null;
  title: string | null;
  filename: string;
  mime: string;
  sizeBytes: number;
  r2Key: string;
  visibility: string;
  shareToken: string | null;
  expiresAt: number;
  passwordHash: string | null;
};

export async function insertArtifact(db: SqlDatabase, row: ArtifactInsert): Promise<void> {
  await db
    .prepare(
      `INSERT INTO artifacts (id, device_id, account_id, title, filename, mime, size_bytes, r2_key, visibility, share_token, expires_at, created_at, password_hash, tags, retention_deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      row.id,
      row.deviceId,
      row.accountId,
      row.title,
      row.filename,
      row.mime,
      row.sizeBytes,
      row.r2Key,
      row.visibility,
      row.shareToken,
      row.expiresAt,
      Date.now(),
      row.passwordHash,
      JSON.stringify(row.tags ?? []),
      row.retentionCap ? Date.now() + row.retentionCap * 86_400_000 : null,
    )
    .run();
}

export function toUploadResponse(
  base: string,
  row: {
    id: string;
    filename: string;
    visibility: string;
    shareToken: string | null;
    expiresAt: number;
    passwordHash: string | null;
    mime: string;
    sizeBytes: number;
    accountId: string | null;
  },
  extras: { tier?: RateTier; uploadsRemaining?: number } = {},
) {
  const urls = artifactUrls(base, row.id, row.filename, { shareToken: row.shareToken });
  return {
    id: row.id,
    ...urls,
    visibility: row.visibility,
    share_token: row.shareToken,
    expires_at: iso(row.expiresAt),
    password_protected: Boolean(row.passwordHash),
    mime: row.mime,
    size_bytes: row.sizeBytes,
    claimed: Boolean(row.accountId),
    ...(extras.tier != null ? { tier: extras.tier } : {}),
    ...(extras.uploadsRemaining != null ? { uploads_remaining: extras.uploadsRemaining } : {}),
  };
}

export function newArtifactId(): string {
  return randomId("art_", 10);
}

export function artifactR2Key(deviceId: string, id: string, filename: string): string {
  return `artifacts/${deviceId}/${id}/${filename}`;
}

export function deviceRetentionDays(
  device: DeviceRecord,
  limits: Limits,
  expiresRaw?: string | null,
  retentionDaysRaw?: string | number | null,
  metadata?: { days: number | null; cap: number | null },
): number {
  const days = resolveRetentionDays({
    claimed: Boolean(device.account_id),
    defaultDays: device.account_id ? (metadata?.days ?? limits.retentionDaysLinked) : Math.min(limits.retentionDays, metadata?.days ?? Infinity),
    maxDays: limits.maxRetentionDays,
    expiresRaw,
    retentionDaysRaw,
  });
  return Math.min(days, metadata?.cap ?? Infinity);
}

export { expiresAt, consumeRateLimit, UPLOAD };
