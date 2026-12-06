import { mkdirSync } from "node:fs";
import path from "node:path";
import type { AppEnv } from "../config";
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
  close(): void;
}

/** Builds the bindings the app expects on Node: SQLite for D1, local disk for R2. */
export function createNodeRuntime(options: NodeRuntimeOptions): NodeRuntime {
  mkdirSync(options.dataDir, { recursive: true });
  const connection = openSqlite(path.join(options.dataDir, "agentdrop.sqlite"));
  applyMigrations(connection, options.migrationsDir);
  const db = new SqliteDatabase(connection);
  const env = {
    ...options.vars,
    DB: db,
    DATA: diskObjectStore(options.dataDir),
  } as unknown as AppEnv;
  return { env, close: () => db.close() };
}
