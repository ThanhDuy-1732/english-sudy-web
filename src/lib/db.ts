// Server-only, edge-safe (middleware imports it through shared-rate-limit.ts): which Neon database serves which job.
//   DATABASE_URL_A (falls back to DATABASE_URL) and DATABASE_URL_B are two Neon projects.
//   role "logs"     = tables events, unlock_attempts: written a lot, losing them is fine. DB_LOGS = "a" | "b", default "b".
//   role "userdata" = table sync_copies (later account data): written rarely, must not be lost. DB_USERDATA, default "a".
// Same letter for both roles = one database, as before. A role whose database has no URL uses the other one.
import type { NeonQueryFunction } from "@neondatabase/serverless";

export type DbRole = "logs" | "userdata";
type Which = "a" | "b";
type Sql = NeonQueryFunction<false, false>;

const MOVE_MS = 10 * 60_000;
// ponytail: per instance, not shared between serverless instances; each one finds out the same way on its first failed call.
const moved: Partial<Record<DbRole, { to: Which; until: number }>> = {};

const urlOf = (which: Which) => (which === "a" ? process.env.DATABASE_URL_A || process.env.DATABASE_URL : process.env.DATABASE_URL_B) || undefined;
const other = (which: Which): Which => (which === "a" ? "b" : "a");
const configured = (role: DbRole): Which => {
  const v = (role === "logs" ? process.env.DB_LOGS : process.env.DB_USERDATA)?.toLowerCase();
  return v === "a" || v === "b" ? v : role === "logs" ? "b" : "a";
};

/** The database a role uses now: its setting, the other one while a failover is remembered, or the only one with a URL. */
function pick(role: DbRole): Which | null {
  const m = moved[role];
  const want = m && m.until > Date.now() && urlOf(m.to) ? m.to : configured(role);
  return urlOf(want) ? want : urlOf(other(want)) ? other(want) : null;
}

export function dbConfigured(): boolean {
  return Boolean(urlOf("a") || urlOf("b"));
}

async function connect(which: Which, fetchOptions?: Record<string, unknown>): Promise<Sql | null> {
  const url = urlOf(which);
  if (!url) return null;
  // Lazy import: the driver needs Node/edge globals and must not load in jsdom tests or client bundles.
  const { neon } = await import("@neondatabase/serverless");
  return neon(url, fetchOptions ? { fetchOptions } : undefined);
}

/** The Neon client of the database holding `role`, or null without a URL. `fetchOptions` goes to the driver (e.g. a timeout signal). */
export async function getSql(role: DbRole, opts?: { fetchOptions?: Record<string, unknown> }): Promise<Sql | null> {
  const which = pick(role);
  return which ? connect(which, opts?.fetchOptions) : null;
}

/** Out of quota or unreachable. Plain SQL errors (syntax, constraints) carry a 5-character SQLSTATE code and are not this. */
export function isOutage(err: unknown): boolean {
  const e = err as { status?: number; statusCode?: number; code?: unknown; name?: string; message?: string; cause?: unknown } | null;
  if (!e) return false;
  const status = e.status ?? e.statusCode;
  const msg = String(e.message ?? "");
  if (status === 402 || /exceeded the quota|\b402\b/i.test(msg)) return true;
  if (typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) return false;
  if (e.name === "AbortError" || e.name === "TimeoutError" || /fetch failed|timed? ?out|aborted|ECONN|ENOTFOUND|network/i.test(msg)) return true;
  return e.cause ? isOutage(e.cause) : false;
}

const userdataFailover = () => process.env.USERDATA_FAILOVER === "1";

/**
 * Runs `fn` on the database of `role`. When that one is out of quota or unreachable and the other has a URL:
 * "logs" retries once there and stays there for 10 minutes; "userdata" does so only with USERDATA_FAILOVER=1
 * (default off, so synced data is not split over two databases) and otherwise throws, so the route answers 503.
 * `timeoutMs` gives every attempt its own timeout.
 */
export async function withDb<T>(role: DbRole, fn: (sql: Sql) => Promise<T>, opts?: { timeoutMs?: number }): Promise<T> {
  const first = pick(role);
  if (!first) throw new Error("DATABASE_URL not set");
  const run = async (which: Which) => {
    const sql = await connect(which, opts?.timeoutMs ? { signal: AbortSignal.timeout(opts.timeoutMs) } : undefined);
    return fn(sql as Sql);
  };
  try {
    return await run(first);
  } catch (err) {
    const next = other(first);
    if (!isOutage(err) || !urlOf(next) || (role === "userdata" && !userdataFailover())) throw err;
    console.warn(`db ${role}: ${first} unavailable, trying ${next}`);
    const result = await run(next);
    if (role === "logs") moved.logs = { to: next, until: Date.now() + MOVE_MS };
    return result;
  }
}

/** A tagged-template client for `role` whose every query goes through withDb. Null without any URL. */
export function dbFor(role: DbRole): Sql | null {
  if (!dbConfigured()) return null;
  return ((strings: TemplateStringsArray, ...values: unknown[]) =>
    withDb(role, (sql) => sql(strings, ...values) as unknown as Promise<unknown>)) as unknown as Sql;
}

export interface DbStatus {
  logs: { db: Which | null; configured: Which; covering: boolean };
  userdata: { db: Which | null; configured: Which; covering: boolean };
  failoverUserdata: boolean;
}

/** For /admin: which database serves each role, and whether one is covering for the other. */
export function dbStatus(): DbStatus {
  const one = (role: DbRole) => {
    const m = moved[role];
    return { db: pick(role), configured: configured(role), covering: Boolean(m && m.until > Date.now()) };
  };
  return { logs: one("logs"), userdata: one("userdata"), failoverUserdata: userdataFailover() };
}

/** Test hook: forget a remembered failover. */
export function resetDbState(): void {
  delete moved.logs;
  delete moved.userdata;
}
