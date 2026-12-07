import type { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Applies the D1-format migrations in `dir` to a SQLite connection, in name
 * order, each in its own transaction. Applied names are recorded in
 * `schema_migrations`, so running it again does nothing. Returns the names it
 * applied this time.
 */
export function applyMigrations(connection: DatabaseSync, dir: string): string[] {
  connection.exec(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY NOT NULL, applied_at INTEGER NOT NULL)",
  );
  const applied = new Set(
    connection
      .prepare("SELECT name FROM schema_migrations")
      .all()
      .map((row) => String(row.name)),
  );

  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  const ran: string[] = [];
  for (const name of files) {
    if (applied.has(name)) continue;
    const sql = readFileSync(path.join(dir, name), "utf8");
    connection.exec("BEGIN");
    try {
      connection.exec(sql);
      connection
        .prepare("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)")
        .run(name, Date.now());
      connection.exec("COMMIT");
    } catch (error) {
      connection.exec("ROLLBACK");
      throw new Error(`migration ${name} failed: ${(error as Error).message}`);
    }
    ran.push(name);
  }
  return ran;
}
