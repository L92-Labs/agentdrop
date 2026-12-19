import type { AppEnv, Config } from "../config";
import type { SqlDatabase } from "../ports";
import { settingsAdminEmails, quotaCap } from "./instance-settings";

type Account = { id: string; email: string | null };

export async function isAdmin(env: AppEnv, account: Account | null): Promise<boolean> {
  if (!account) return false;
  if (env.SETTINGS_ADMIN_EMAILS?.trim()) {
    return !!account.email && settingsAdminEmails(env.SETTINGS_ADMIN_EMAILS).includes(account.email.toLowerCase());
  }
  return !!await env.DB.prepare("SELECT 1 FROM first_admin WHERE account_id = ?").bind(account.id).first();
}

interface Quotas {
  quota_bytes: number | null;
  quota_artifacts: number | null;
}

export async function accountConfig(db: SqlDatabase, config: Config, id: string): Promise<Config> {
  const row = await db.prepare("SELECT quota_bytes, quota_artifacts FROM accounts WHERE id = ?")
    .bind(id).first<Quotas>();
  if (!row) return config;
  return { ...config, limits: {
    ...config.limits,
    maxStorageBytes: quotaCap(row.quota_bytes, config.limits.maxStorageBytes),
    maxArtifacts: quotaCap(row.quota_artifacts, config.limits.maxArtifacts),
  } };
}

export interface UserUsage extends Account, Quotas {
  devices: number;
  artifacts: number;
  bytes: number;
  admin: number;
  matches: number;
}

export async function userUsage(db: SqlDatabase, offset: number, q: string, role: string, admins?: string) {
  // Filter before pagination. Role follows the same allowlist precedence as isAdmin.
  const matchesAdmin = admins?.trim()
    ? "lower(email) IN (SELECT value FROM json_each(?))"
    : "id IN (SELECT account_id FROM first_admin)";
  const args = admins?.trim() ? [JSON.stringify(settingsAdminEmails(admins))] : [];
  const users = await db.prepare(
    `WITH directory AS (
       SELECT id, email, created_at, quota_bytes, quota_artifacts,
              COALESCE(${matchesAdmin}, 0) AS admin
       FROM accounts WHERE instr(lower(COALESCE(email, id)), lower(?)) > 0
     )
     SELECT u.id, u.email, u.quota_bytes, u.quota_artifacts, u.admin, u.matches,
       (SELECT COUNT(*) FROM devices WHERE account_id = u.id AND revoked_at IS NULL) AS devices,
       COUNT(a.id) AS artifacts, COALESCE(SUM(a.size_bytes), 0) AS bytes
     FROM (SELECT *, COUNT(*) OVER() AS matches FROM directory
           WHERE ? = 'all' OR admin = ? ORDER BY created_at, id LIMIT 25 OFFSET ?) u
     LEFT JOIN artifacts a ON a.account_id = u.id AND a.expires_at > ?
     GROUP BY u.id ORDER BY u.created_at, u.id`,
  ).bind(...args, q, role, role === "admin" ? 1 : 0, offset, Date.now()).all<UserUsage>();
  return users.results ?? [];
}
