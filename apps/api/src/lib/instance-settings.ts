import type { Config } from "../config";
import type { SqlDatabase } from "../ports";
import type { Visibility } from "../shared";

export const MB = 1024 * 1024;
export const fields = [
  ["maxFileBytes", "File size (MB)", MB, "positive"],
  ["maxStorageBytes", "Storage per owner (MB)", MB, "quota"],
  ["maxTotalStorageBytes", "Instance storage (MB)", MB, "quota"],
  ["maxArtifacts", "Artifacts per owner", 1, "quota"],
  ["retentionDays", "New devices (days)", 1, "positive"],
  ["retentionDaysLinked", "Linked devices (days)", 1, "positive"],
  ["maxRetentionDays", "Maximum lifetime (days)", 1, "positive"],
  ["uploadsPerHour", "New device / hour", 1, "rate"],
  ["uploadsPerDayVerified", "Verified device / day", 1, "rate"],
  ["uploadsPerDayLinked", "Linked device / day", 1, "positive"],
] as const;

export type Settings = Partial<Record<typeof fields[number][0], number>> & {
  defaultVisibility?: Visibility;
  allowed?: Visibility[];
  tagPolicy?: Config['tagPolicy'];
};

export function quotaCap(value: number | null | undefined, ceiling: number) {
  return value && value > 0 ? Math.min(value, ceiling || value) : ceiling;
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
  const defaults = accepted.filter(v => rank.indexOf(v) <= rank.indexOf(base.visibility.defaultVisibility));
  const defaultVisibility = defaults.includes(requested) ? requested : (defaults[0] ?? "private");
  const limits = { ...base.limits };
  for (const [key, , , kind] of fields) {
    const value = policy[key];
    if (value == null || !Number.isFinite(value) || value < 0) continue;
    if (kind === "quota") limits[key] = quotaCap(value, limits[key]);
    else if (value > 0 || kind === "rate") limits[key] = Math.min(value, limits[key]);
  }
  limits.retentionDays = Math.min(limits.retentionDays, limits.maxRetentionDays);
  limits.retentionDaysLinked = Math.min(limits.retentionDaysLinked, limits.maxRetentionDays);
  return { ...base, tagPolicy: policy.tagPolicy, visibility: { allowed: accepted, defaultVisibility }, limits };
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
