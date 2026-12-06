import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";
import type { SqlDatabase, SqlStatement } from "../ports";

/**
 * SqlDatabase over node:sqlite. node:sqlite is synchronous: an async method
 * with no `await` runs its whole statement before it returns, so `run()` from
 * several statements in a row executes them in order without yielding. The
 * promises only match the D1-shaped port.
 */
export class SqliteStatement implements SqlStatement {
  constructor(
    private readonly database: SqliteDatabase,
    private readonly query: string,
    private readonly params: readonly SQLInputValue[] = [],
  ) {}

  bind(...values: unknown[]): SqlStatement {
    // D1 treats an unbound value as NULL; match that instead of throwing.
    return new SqliteStatement(
      this.database,
      this.query,
      values.map((v) => (v ?? null) as SQLInputValue),
    );
  }

  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const row = this.database.statement(this.query).get(...this.params);
    return (row as T | undefined) ?? null;
  }

  async all<T = Record<string, unknown>>(): Promise<{ results?: T[] }> {
    return { results: this.database.statement(this.query).all(...this.params) as T[] };
  }

  async run(): Promise<unknown> {
    return this.runSync();
  }

  /** Synchronous execution (throws on error). Used by batch so nothing yields mid-transaction. */
  runSync(): unknown {
    return this.database.statement(this.query).run(...this.params);
  }
}

export class SqliteDatabase implements SqlDatabase {
  private readonly cache = new Map<string, StatementSync>();

  constructor(private readonly connection: DatabaseSync) {}

  prepare(query: string): SqlStatement {
    return new SqliteStatement(this, query);
  }

  /** Prepared statement, cached by query text. */
  statement(query: string): StatementSync {
    let stmt = this.cache.get(query);
    if (!stmt) {
      stmt = this.connection.prepare(query);
      this.cache.set(query, stmt);
    }
    return stmt;
  }

  /**
   * One transaction, like D1 batch: every statement commits or none does.
   * BEGIN through COMMIT runs without an await, so no other request can run
   * inside the transaction.
   */
  async batch(statements: SqlStatement[]): Promise<unknown[]> {
    const own = statements.map((s) => {
      if (!(s instanceof SqliteStatement)) throw new Error("batch: statement from another database");
      return s;
    });
    this.connection.exec("BEGIN");
    try {
      const results = own.map((s) => s.runSync());
      this.connection.exec("COMMIT");
      return results;
    } catch (error) {
      this.connection.exec("ROLLBACK");
      throw error;
    }
  }

  close(): void {
    this.cache.clear();
    this.connection.close();
  }
}

/** Opens (or creates) the database file with the pragmas the app depends on. */
export function openSqlite(file: string): DatabaseSync {
  const connection = new DatabaseSync(file);
  connection.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  return connection;
}
