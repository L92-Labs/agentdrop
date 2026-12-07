import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openSqlite, SqliteDatabase } from "../../src/node/sqlite";

describe("SqliteDatabase (D1-shaped adapter)", () => {
  let dir: string;
  let db: SqliteDatabase;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "agentdrop-sqlite-"));
    db = new SqliteDatabase(openSqlite(path.join(dir, "t.sqlite")));
    db.prepare("CREATE TABLE kv (k TEXT PRIMARY KEY NOT NULL, v INTEGER)").run();
  });

  afterEach(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("binds values and returns rows through first and all", async () => {
    await db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("a", 1).run();
    await db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("b", 2).run();

    expect(await db.prepare("SELECT v FROM kv WHERE k = ?").bind("a").first()).toEqual({ v: 1 });
    expect(await db.prepare("SELECT v FROM kv WHERE k = ?").bind("missing").first()).toBeNull();
    const all = await db.prepare("SELECT k, v FROM kv ORDER BY k").all<{ k: string; v: number }>();
    expect(all.results).toEqual([
      { k: "a", v: 1 },
      { k: "b", v: 2 },
    ]);
  });

  it("treats an unbound value as NULL, like D1", async () => {
    await db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("n", undefined).run();
    expect(await db.prepare("SELECT v FROM kv WHERE k = ?").bind("n").first()).toEqual({ v: null });
  });

  it("batch commits every statement", async () => {
    await db.batch([
      db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("x", 1),
      db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("y", 2),
    ]);
    expect((await db.prepare("SELECT COUNT(*) AS n FROM kv").first<{ n: number }>())?.n).toBe(2);
  });

  it("batch rolls back everything when one statement fails", async () => {
    await expect(
      db.batch([
        db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("ok", 1),
        db.prepare("INSERT INTO kv (k, v) VALUES (?, ?)").bind("ok", 2), // duplicate primary key
      ]),
    ).rejects.toThrow();
    expect((await db.prepare("SELECT COUNT(*) AS n FROM kv").first<{ n: number }>())?.n).toBe(0);
  });

  it("batch refuses statements from another database", async () => {
    await expect(
      db.batch([{ run: async () => null } as unknown as ReturnType<SqliteDatabase["prepare"]>]),
    ).rejects.toThrow(/another database/);
  });

  it("reuses prepared statements for the same query text", () => {
    const first = db.statement("SELECT 1");
    expect(db.statement("SELECT 1")).toBe(first);
  });
});
