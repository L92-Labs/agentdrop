import { mkdirSync } from "node:fs";
import path from "node:path";
import type { AppEnv } from "../config";
import { configureAuditExporter } from "./bigquery-audit";
import { configuredCloudStore } from "./cloud-objects";
import { verifyIapAssertion } from "./iap";
import { applyMigrations } from "./migrate";
import { diskObjectStore } from "./objects";
import { openSqlite, SqliteDatabase } from "./sqlite";

export interface NodeRuntimeOptions {
  /** Holds `agentdrop.sqlite` and the object files. Created if missing. */
  dataDir: string;
  /** Directory of the D1-format `.sql` migrations. Applied on every start. */
  migrationsDir: string;
  /** Plain configuration, normally `process.env`. */
  vars: Record<string, string | undefined>;
}

export interface NodeRuntime {
  /** Worker-style bindings: `DB` and `DATA`, plus the configuration vars. */
  readonly env: AppEnv;
  drainAudit: (() => Promise<void>) | null;
  close(): void;
}

/** Builds the bindings the app expects on Node: SQLite for D1, local disk for R2. */
export function createNodeRuntime(options: NodeRuntimeOptions): NodeRuntime {
  mkdirSync(options.dataDir, { recursive: true });
  const data = configuredCloudStore(options.vars) ?? diskObjectStore(options.dataDir);
  const connection = openSqlite(path.join(options.dataDir, "agentdrop.sqlite"));
  applyMigrations(connection, options.migrationsDir);
  const db = new SqliteDatabase(connection);
  const audience = options.vars.IAP_AUDIENCE?.trim();
  const env = {
    ...options.vars,
    DB: db,
    DATA: data,
    VERIFY_PROXY_IDENTITY: audience ? (assertion: string | undefined) => verifyIapAssertion(assertion, audience) : undefined,
  } as unknown as AppEnv;
  const drainAudit = configureAuditExporter(options.vars, db);
  connection.exec(drainAudit
    ? "INSERT OR IGNORE INTO audit_export_enabled (id) VALUES (1)"
    : "DELETE FROM audit_export_enabled WHERE id = 1");
  return { env, drainAudit, close: () => db.close() };
}
