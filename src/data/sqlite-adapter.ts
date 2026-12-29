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

/** How long a visitor's request waits for one statement. The page gives up after 20 seconds without a sign of life. */
export const D1_STATEMENT_LIMIT_MS = 5_000;

/**
 * Adapter wrapping Cloudflare D1Database binding. D1 has no time limit of its own to set, so a stalled database would hold
 * a request open past the deadline it is promised (TRD-04). This stops the waiting. The statement may still finish, so
 * the outcome of a write is then unknown and it is never repeated here.
 */
export class D1SqlAdapter implements SqlDatabase {
  constructor(private readonly db: D1Database, private readonly limitMs = D1_STATEMENT_LIMIT_MS) {}

  private async inTime<T>(work: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("DATABASE_TIMEOUT")), this.limitMs);
    });
    try {
      return await Promise.race([work, late]);
    } finally {
      clearTimeout(timer);
    }
  }

  async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql).bind(...params);
    const res = await this.inTime(stmt.all<T>());
    return res.results ?? [];
  }

  async first<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const stmt = this.db.prepare(sql).bind(...params);
    const row = await this.inTime(stmt.first<T>());
    return row ?? null;
  }

  async run(sql: string, params: unknown[] = []): Promise<SqlRunResult> {
    const stmt = this.db.prepare(sql).bind(...params);
    const res = await this.inTime(stmt.run());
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
