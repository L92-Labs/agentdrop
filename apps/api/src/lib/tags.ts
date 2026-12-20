import type { SqlDatabase } from "../ports";
import type { Config } from "../config";
import { parseExpires } from "./expiry";

export interface TagPolicy {
  approvedOnly: boolean;
  hardLimit: boolean;
  rules: Record<string, string>;
}

// One value per dimension. Keep display names and non-Latin values intact.
export function normalizeTag(input: string) {
  const tag = input.trim().normalize("NFC");
  if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,31}=[\p{L}\p{N}][\p{L}\p{M}\p{N}_.-]{0,63}$/u.test(tag)) return null;
  const [key, value] = tag.split("=");
  return key.toLowerCase() + "=" + value;
}

export function parseRules(form: FormData, maxDays: number): TagPolicy | null {
  const rules: Record<string, string> = {};
  const lines = String(form.get("tagRules") ?? "").trim().split(/\r?\n/);
  if (lines.length > 200) return null;
  for (const line of lines) {
    if (!line.trim()) continue;
    const [raw, ttl = "", extra] = line.trim().split(/\s+/);
    const tag = normalizeTag(raw);
    const days = parseExpires(ttl);
    if (!tag || tag in rules || extra || (ttl && (!days || days < 1 / 24 || days > maxDays))) return null;
    rules[tag] = ttl;
  }
  return { rules, approvedOnly: form.has("approvedOnly"), hardLimit: form.has("hardLimit") };
}

export function uploadTags(input: unknown, config: Config) {
  const policy = config.tagPolicy;
  const tags: string[] = [];
  const keys = new Set<string>();
  let days: number | null = null;
  if (input !== undefined) {
    if (!Array.isArray(input) || input.length > 12) return null;
    for (const raw of input) {
      const tag = typeof raw === "string" && normalizeTag(raw);
      if (!tag || (policy?.approvedOnly && !(tag in policy.rules))) return null;
      const key = tag.split("=")[0];
      if (keys.has(key)) return null;
      keys.add(key);
      tags.push(tag);
      const ttl = parseExpires(policy?.rules[tag]);
      if (ttl) days = Math.min(days ?? Infinity, ttl, config.limits.maxRetentionDays);
    }
  }
  const cap = policy?.hardLimit ? days : null;
  return { tags, days, cap };
}

export async function tagCatalog(db: SqlDatabase, owner: { account_id: string } | { account_id: string | null; id: string }, policy?: TagPolicy) {
  const tags = new Set(Object.keys(policy?.rules ?? {}));
  if (!policy?.approvedOnly) {
    const scope = owner.account_id ? "a.account_id = ?" : "a.device_id = ? AND a.account_id IS NULL";
    const rows = await db.prepare(`SELECT DISTINCT j.value AS tag FROM artifacts a, json_each(a.tags) j
      WHERE ${scope} AND a.expires_at > ? ORDER BY tag LIMIT 500`)
      .bind("id" in owner ? owner.account_id ?? owner.id : owner.account_id, Date.now()).all<{ tag: string }>();
    for (const row of rows.results ?? []) tags.add(row.tag);
  }
  return { tags: [...tags].sort(), approved_only: !!policy?.approvedOnly,
    hard_limit: !!policy?.hardLimit, rules: policy?.rules ?? {} };
}

export async function changeExpiry(db: SqlDatabase, id: string, expiry: number) {
  return db.prepare(`UPDATE artifacts SET expires_at = ? WHERE id = ?
    AND (retention_deadline IS NULL OR ? <= retention_deadline) RETURNING id`)
    .bind(expiry, id, expiry).first();
}
