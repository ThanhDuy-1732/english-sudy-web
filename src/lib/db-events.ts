
// Server-only: monitoring events in Neon (table `events`, see db/schema.sql).

export type EventKind = "ai" | "page" | "done" | "use" | "time";

export interface EventInput {
  kind: EventKind;
  name: string;
  device?: string | null;
  ms?: number | null;
  ok?: boolean | null;
  provider?: string | null;
  fallback?: boolean | null;
  repair?: boolean | null;
  input?: string | null;
  output?: string | null;
}

import { type DbRole, type DbStatus, dbConfigured, dbFor } from "./db";

/** Neon client for a role (see db.ts; events live on "logs"), null without a URL. Queries fail over when the role's database is out of quota. */
export async function db(role: DbRole = "logs") {
  return dbFor(role);
}

/** Inserts one event. No-op without DATABASE_URL; never throws. */
export async function logEvent(e: EventInput): Promise<void> {
  try {
    const sql = await db();
    if (!sql) return;
    await sql`INSERT INTO events (kind, name, device, ms, ok, provider, fallback, repair, input, output)
      VALUES (${e.kind}, ${e.name}, ${e.device ?? null}, ${e.ms ?? null}, ${e.ok ?? null},
              ${e.provider ?? null}, ${e.fallback ?? null}, ${e.repair ?? null},
              ${e.input ?? null}, ${e.output ?? null})`;
  } catch (err) {
    console.warn("logEvent failed", (err as Error).message);
  }
}

/** Logs after the response is sent (Next `after`); falls back to fire-and-forget outside a request. */
export function logEventAfter(e: EventInput): void {
  if (!dbConfigured()) return;
  // Lazy import keeps next/server (needs web globals) out of jsdom tests.
  void import("next/server")
    .then(({ after }) => after(() => logEvent(e)))
    .catch(() => logEvent(e));
}

export interface Stats {
  days: number;
  devices: number;
  tasks: { name: string; count: number; p50: number; p95: number; errorPct: number; fallbackPct: number; repairPct: number }[];
  providers: { provider: string; count: number; p50: number; p95: number; errorPct: number }[];
  daily: { day: string; aiCalls: number; aiErrors: number; devices: number; pageViews: number }[];
  pages: { name: string; views: number; devices: number }[];
  done: { name: string; count: number; devices: number }[];
  /** Added by /api/admin/stats, not by getStats. */
  db?: DbStatus;
}

const TZ = "Asia/Ho_Chi_Minh";

/** Aggregates the last `days` days. Throws if the DB is not configured. */
export async function getStats(days: number): Promise<Stats> {
  const sql = await db();
  if (!sql) throw new Error("DATABASE_URL not set");
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const [devices, tasks, providers, daily, pages, done] = await Promise.all([
    sql`SELECT count(DISTINCT device)::int AS n FROM events WHERE at >= ${since} AND device IS NOT NULL`,
    sql`SELECT name, count(*)::int AS count,
          round(percentile_cont(0.5) WITHIN GROUP (ORDER BY ms))::int AS p50,
          round(percentile_cont(0.95) WITHIN GROUP (ORDER BY ms))::int AS p95,
          round(100.0 * count(*) FILTER (WHERE NOT ok) / count(*))::int AS "errorPct",
          round(100.0 * count(*) FILTER (WHERE fallback) / count(*))::int AS "fallbackPct",
          round(100.0 * count(*) FILTER (WHERE repair) / count(*))::int AS "repairPct"
        FROM events WHERE kind = 'ai' AND at >= ${since} GROUP BY name ORDER BY count DESC`,
    sql`SELECT provider, count(*)::int AS count,
          round(percentile_cont(0.5) WITHIN GROUP (ORDER BY ms))::int AS p50,
          round(percentile_cont(0.95) WITHIN GROUP (ORDER BY ms))::int AS p95,
          round(100.0 * count(*) FILTER (WHERE NOT ok) / count(*))::int AS "errorPct"
        FROM events WHERE kind = 'ai' AND provider IS NOT NULL AND at >= ${since}
        GROUP BY provider ORDER BY count DESC`,
    sql`SELECT to_char(date_trunc('day', at AT TIME ZONE ${TZ}), 'YYYY-MM-DD') AS day,
          count(*) FILTER (WHERE kind = 'ai')::int AS "aiCalls",
          count(*) FILTER (WHERE kind = 'ai' AND NOT ok)::int AS "aiErrors",
          count(DISTINCT device)::int AS devices,
          count(*) FILTER (WHERE kind = 'page')::int AS "pageViews"
        FROM events WHERE at >= ${since} GROUP BY 1 ORDER BY 1`,
    sql`SELECT name, count(*)::int AS views, count(DISTINCT device)::int AS devices
        FROM events WHERE kind = 'page' AND at >= ${since} GROUP BY name ORDER BY views DESC LIMIT 20`,
    sql`SELECT name, count(*)::int AS count, count(DISTINCT device)::int AS devices
        FROM events WHERE kind = 'done' AND at >= ${since} GROUP BY name ORDER BY count DESC`,
  ]);

  return {
    days,
    devices: (devices[0]?.n as number) ?? 0,
    tasks: tasks as Stats["tasks"],
    providers: providers as Stats["providers"],
    daily: daily as Stats["daily"],
    pages: pages as Stats["pages"],
    done: done as Stats["done"],
  };
}

/** AI uses hold short texts people typed, so they are kept for 90 days only. */
export async function purgeOldEvents(): Promise<void> {
  try {
    const sql = await db();
    if (sql) await sql`DELETE FROM events WHERE kind = 'use' AND at < now() - interval '90 days'`;
  } catch (err) {
    console.warn("purgeOldEvents failed", (err as Error).message);
  }
}

export interface LogEntry { at: string; device: string; name: string; input: string | null; output: string | null; ok: boolean }

export interface Usage {
  features: { name: string; count: number; devices: number; errorPct: number }[];
  /** Up to 15 most repeated inputs per feature. */
  top: { name: string; input: string; count: number; devices: number }[];
  /** Up to 40 most generated words, for topics and for "Ngẫu nhiên". */
  words: { name: string; word: string; count: number }[];
  recent: LogEntry[];
  visits: { count: number; avgMs: number };
  devices: { device: string; ms: number; visits: number; uses: number; lastAt: string }[];
  pageTime: { name: string; ms: number; avgMs: number; devices: number }[];
}

/** What people did with AI and how long they stayed, over the last `days` days. Throws if the DB is not configured. */
export async function getUsage(days: number): Promise<Usage> {
  const sql = await db();
  if (!sql) throw new Error("DATABASE_URL not set");
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const [features, top, words, recent, devices, pageTime] = await Promise.all([
    sql`SELECT name, count(*)::int AS count, count(DISTINCT device)::int AS devices,
          round(100.0 * count(*) FILTER (WHERE NOT ok) / count(*))::int AS "errorPct"
        FROM events WHERE kind = 'use' AND at >= ${since} GROUP BY name ORDER BY count DESC, name`,
    sql`SELECT name, input, count, devices FROM (
          SELECT name, min(input) AS input, count(*)::int AS count, count(DISTINCT device)::int AS devices,
            row_number() OVER (PARTITION BY name ORDER BY count(*) DESC, max(at) DESC) AS n
          FROM events WHERE kind = 'use' AND input IS NOT NULL AND at >= ${since} GROUP BY name, lower(input)
        ) t WHERE n <= 15 ORDER BY name, n`,
    sql`SELECT name, word, count FROM (
          SELECT name, min(w) AS word, count(*)::int AS count,
            row_number() OVER (PARTITION BY name ORDER BY count(*) DESC, max(at) DESC) AS n
          FROM events, unnest(string_to_array(output, ', ')) AS w
          WHERE kind = 'use' AND name IN ('words', 'words-random') AND at >= ${since} GROUP BY name, lower(w)
        ) t WHERE n <= 40 ORDER BY name, n`,
    sql`SELECT at, device, name, input, output, ok FROM events
        WHERE kind = 'use' AND at >= ${since} ORDER BY at DESC LIMIT 100`,
    // A 'time' event is written when the page is left, so it started at (at - ms). A gap over 30 minutes starts a new visit.
    sql`WITH t AS (
          SELECT device, at, ms, at - ms * interval '1 millisecond' - lag(at) OVER (PARTITION BY device ORDER BY at) AS gap
          FROM events WHERE kind = 'time' AND at >= ${since}
        ), v AS (
          SELECT device, sum(ms)::float8 AS ms, (count(*) FILTER (WHERE gap IS NULL OR gap > interval '30 minutes'))::int AS visits, max(at) AS last
          FROM t GROUP BY device
        ), u AS (
          SELECT device, count(*)::int AS uses, max(at) AS last FROM events WHERE kind = 'use' AND at >= ${since} GROUP BY device
        )
        SELECT device, coalesce(v.ms, 0) AS ms, coalesce(v.visits, 0) AS visits, coalesce(u.uses, 0) AS uses,
          greatest(v.last, u.last) AS "lastAt"
        FROM v FULL JOIN u USING (device) ORDER BY ms DESC, uses DESC`,
    sql`SELECT name, sum(ms)::float8 AS ms, (sum(ms) / count(DISTINCT device))::float8 AS "avgMs", count(DISTINCT device)::int AS devices
        FROM events WHERE kind = 'time' AND at >= ${since} GROUP BY name ORDER BY ms DESC LIMIT 15`,
  ]);

  const rows = devices as Usage["devices"];
  const count = rows.reduce((s, d) => s + d.visits, 0);
  return {
    features: features as Usage["features"],
    top: top as Usage["top"],
    words: words as Usage["words"],
    recent: recent as Usage["recent"],
    visits: { count, avgMs: count ? rows.reduce((s, d) => s + d.ms, 0) / count : 0 },
    devices: rows.slice(0, 50),
    pageTime: pageTime as Usage["pageTime"],
  };
}

/** The last 200 AI uses of one device. */
export async function getDeviceLog(days: number, device: string): Promise<LogEntry[]> {
  const sql = await db();
  if (!sql) throw new Error("DATABASE_URL not set");
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  return (await sql`SELECT at, device, name, input, output, ok FROM events
    WHERE kind = 'use' AND device = ${device} AND at >= ${since} ORDER BY at DESC LIMIT 200`) as LogEntry[];
}
