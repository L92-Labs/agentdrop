import type { Config } from "../config";
import type { SqlDatabase } from "../ports";
import type { Visibility } from "../shared";

interface Settings {
  defaultVisibility?: Visibility;
  allowed?: Visibility[];
  maxArtifacts?: number;
  retentionDays?: number;
  retentionDaysLinked?: number;
  maxRetentionDays?: number;
}

export function settingsAdminEmails(value: string | undefined): string[] {
  return (value ?? "").toLowerCase().split(",").map((email) => email.trim()).filter(Boolean);
}

export function restrictSettings(base: Config, policy: Settings): Config {
  const accepted = Array.isArray(policy.allowed)
    ? base.visibility.allowed.filter((v) => policy.allowed!.includes(v))
    : base.visibility.allowed;
  const requested = policy.defaultVisibility ?? base.visibility.defaultVisibility;
  const rank = ["private", "secret", "public"];
  const defaultVisibility = accepted.includes(requested) &&
    rank.indexOf(requested) <= rank.indexOf(base.visibility.defaultVisibility)
    ? requested
    : (accepted[0] ?? "private");
  const maxArtifacts = Number.isSafeInteger(policy.maxArtifacts) && policy.maxArtifacts! > 0
    ? (base.limits.maxArtifacts === 0 ? policy.maxArtifacts! : Math.min(policy.maxArtifacts!, base.limits.maxArtifacts))
    : base.limits.maxArtifacts;
  function cap(input: number | undefined, limit: number) {
    return Number.isSafeInteger(input) && input! > 0 ? Math.min(input!, limit) : limit;
  }
  const maxRetentionDays = cap(policy.maxRetentionDays, base.limits.maxRetentionDays);
  return {
    ...base,
    visibility: { allowed: accepted, defaultVisibility },
    limits: {
      ...base.limits,
      maxArtifacts,
      maxRetentionDays,
      retentionDays: cap(policy.retentionDays, Math.min(maxRetentionDays, base.limits.retentionDays)),
      retentionDaysLinked: cap(policy.retentionDaysLinked, Math.min(maxRetentionDays, base.limits.retentionDaysLinked)),
    },
  };
}

export async function readSettings(db: SqlDatabase): Promise<Settings> {
  const stored = await db.prepare("SELECT policy FROM instance_settings WHERE id = 1").first<{ policy: string }>();
  return stored ? JSON.parse(stored.policy) as Settings : {};
}

export async function saveSettings(db: SqlDatabase, settings: Settings): Promise<void> {
  await db.prepare(
    "INSERT INTO instance_settings (id, policy) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET policy = excluded.policy",
  ).bind(JSON.stringify(settings)).run();
}
