// Geeta AI — Unified SQLite/D1 Database Interface
// Runs identically over Cloudflare D1Database in production and Node 24 node:sqlite locally.

export interface SqlRunResult {
  changes: number;
}

export interface SqlDatabase {
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<SqlRunResult>;
  exec(sql: string): Promise<void>;
}

/** Adapter wrapping Cloudflare D1Database binding. */
export class D1SqlAdapter implements SqlDatabase {
  constructor(private readonly db: D1Database) {}

  async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql).bind(...params);
    const res = await stmt.all<T>();
    return res.results ?? [];
  }

  async first<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const stmt = this.db.prepare(sql).bind(...params);
    const row = await stmt.first<T>();
    return row ?? null;
  }

  async run(sql: string, params: unknown[] = []): Promise<SqlRunResult> {
    const stmt = this.db.prepare(sql).bind(...params);
    const res = await stmt.run();
    return { changes: res.meta?.changes ?? 0 };
  }

  async exec(sql: string): Promise<void> {
    await this.db.exec(sql);
  }
}

/** Minimal Node 24 node:sqlite DatabaseSync structural interface (avoiding bundler issues in Workers). */
export interface NodeSqliteLike {
  prepare(sql: string): {
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown;
    run(...params: unknown[]): { changes: number | bigint };
  };
  exec(sql: string): void;
  close(): void;
}

/** Adapter wrapping Node 24 built-in node:sqlite DatabaseSync for local dev, tests & evals. */
export class NodeSqlAdapter implements SqlDatabase {
  constructor(private readonly db: NodeSqliteLike) {}

  async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    return this.db.prepare(sql).all(...params) as T[];
  }

  async first<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const row = this.db.prepare(sql).get(...params);
    return (row as T | undefined) ?? null;
  }

  async run(sql: string, params: unknown[] = []): Promise<SqlRunResult> {
    const res = this.db.prepare(sql).run(...params);
    return { changes: Number(res.changes ?? 0) };
  }

  async exec(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  close(): void {
    this.db.close();
  }
}
