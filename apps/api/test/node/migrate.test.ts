import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyMigrations } from "../../src/node/migrate";
import { openSqlite } from "../../src/node/sqlite";

const REAL_MIGRATIONS = path.resolve(import.meta.dirname, "../../migrations");

describe("applyMigrations (D1 files on SQLite)", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "agentdrop-migrate-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("applies every shipped migration once, in order", () => {
    const connection = openSqlite(path.join(dir, "m.sqlite"));
    const first = applyMigrations(connection, REAL_MIGRATIONS);
    expect(first).toEqual(readdirSync(REAL_MIGRATIONS).filter((name) => name.endsWith(".sql")).sort());
    expect(applyMigrations(connection, REAL_MIGRATIONS)).toEqual([]);
    const tables = connection
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => row.name);
    expect(tables).toEqual(expect.arrayContaining(["accounts", "artifacts", "devices", "multipart_uploads", "rate_counters", "audit_outbox", "instance_settings"]));
    connection.close();
  });

  it("pins the earliest verified account on upgrade and never reassigns it", () => {
    const db = openSqlite(":memory:");
    db.exec(readFileSync(path.join(REAL_MIGRATIONS, "0001_init.sql"), "utf8"));
    db.exec(`INSERT INTO accounts (id, access_sub, created_at) VALUES
      ('device-only', NULL, 1), ('second', 'sub2', 3), ('first', 'sub1', 2)`);
    db.exec(readFileSync(path.join(REAL_MIGRATIONS, "0009_account_admin.sql"), "utf8"));
    db.exec("DELETE FROM accounts WHERE id = 'first'");
    db.exec("INSERT INTO accounts (id, access_sub, created_at) VALUES ('late', 'sub3', 4)");
    expect(db.prepare("SELECT account_id FROM first_admin").all()).toEqual([{ account_id: "first" }]);
    db.close();
  });

  it("rolls a failing migration back and names it", () => {
    const migrations = path.join(dir, "migrations");
    mkdirSync(migrations);
    writeFileSync(path.join(migrations, "0001_ok.sql"), "CREATE TABLE ok (id TEXT);");
    writeFileSync(path.join(migrations, "0002_bad.sql"), "CREATE TABLE half (id TEXT); SELECT * FROM nope;");

    const connection = openSqlite(path.join(dir, "bad.sqlite"));
    expect(() => applyMigrations(connection, migrations)).toThrow(/migration 0002_bad\.sql failed/);
    const tables = connection
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => row.name);
    expect(tables).toEqual(["ok", "schema_migrations"]);
    connection.close();
  });

  it("ignores non-SQL files", () => {
    const migrations = path.join(dir, "migrations");
    mkdirSync(migrations);
    writeFileSync(path.join(migrations, "README.md"), "not sql");
    const connection = openSqlite(path.join(dir, "empty.sqlite"));
    expect(applyMigrations(connection, migrations)).toEqual([]);
    connection.close();
  });
});
