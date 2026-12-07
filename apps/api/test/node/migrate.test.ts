import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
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
    expect(first).toEqual([
      "0001_init.sql",
      "0002_lifecycle.sql",
      "0003_multipart.sql",
      "0004_password.sql",
      "0005_plans.sql",
      "0006_device_upload_limits.sql",
    ]);
    expect(applyMigrations(connection, REAL_MIGRATIONS)).toEqual([]);
    const tables = connection
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => row.name);
    expect(tables).toEqual(expect.arrayContaining(["accounts", "artifacts", "devices", "multipart_uploads", "rate_counters"]));
    connection.close();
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
