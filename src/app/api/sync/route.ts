import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db-events";
import { badJson, readJson } from "@/lib/read-json";
import { clientKey, countAttempt } from "@/lib/unlock-limit";

const MAX_TABLE_BYTES = 200 * 1024 * 1024; // Neon's free plan holds 1 GB per project; sync_copies lives in the "userdata" database (see db.ts)
const KEEP_DAYS = 7;
const KEEP_SAVED_DAYS = 3; // kept however old they are, so a long break leaves something to go back to

const isVersion = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < 2 ** 31 - 1;
const fail = (error: string, status: number, headers?: HeadersInit) => NextResponse.json({ error }, { status, headers });

/**
 * Encrypted copies of one learner's data, by hashed sync code (table `sync_copies`).
 * { id, have?, get? } reads the latest copy (or version `get`); no data when the device already has it (`have`).
 * { id, base, data } saves version base + 1; 409 when another device saved first, so the caller merges again.
 */
export async function POST(req: NextRequest) {
  const body = await readJson<{ id: unknown; have: unknown; get: unknown; base: unknown; data: unknown }>(req);
  if (!body) return badJson();
  const { id, have = 0, get = 0, base, data } = body;
  if (typeof id !== "string" || !/^[0-9a-f]{64}$/.test(id) || !isVersion(have) || !isVersion(get)) return fail("Mã đồng bộ không hợp lệ.", 400);
  const saving = data !== undefined;
  if (saving && (!isVersion(base) || typeof data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(data))) return fail("Dữ liệu đồng bộ không hợp lệ.", 400);

  try {
    const sql = await db("userdata");
    if (!sql) return fail("Máy chủ chưa bật đồng bộ.", 503);

    if (!saving) {
      const rows = (await sql`SELECT version, at,
          CASE WHEN version = coalesce(nullif(${get}::int, 0), max(version) OVER ()) AND version <> ${have}::int THEN data END AS data
        FROM sync_copies WHERE id = ${id} ORDER BY version DESC`) as { version: number; at: string; data: string | null }[];
      return NextResponse.json(
        {
          version: rows[0]?.version ?? 0,
          data: rows.find((row) => row.data)?.data ?? null,
          history: rows.map(({ version, at }) => ({ version, at })),
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (base === 0) {
      // Anyone can create a code, so cap how fast one address does and how big the table gets.
      const wait = await countAttempt(`sync:${clientKey(req)}`);
      if (wait) return fail("Tạo mã đồng bộ quá nhiều lần. Vui lòng thử lại sau.", 429, { "Retry-After": String(wait) });
      const [size] = (await sql`SELECT pg_total_relation_size('sync_copies') > ${MAX_TABLE_BYTES}::bigint AS full`) as { full: boolean }[];
      if (size?.full) return fail("Máy chủ đồng bộ đã đầy.", 503);
    }
    const [saved] = (await sql`INSERT INTO sync_copies (id, version, data)
      SELECT ${id}::text, ${base}::int + 1, ${data}::text
      WHERE (SELECT coalesce(max(version), 0) FROM sync_copies WHERE id = ${id}) = ${base}::int
      ON CONFLICT DO NOTHING RETURNING version`) as { version: number }[];
    if (!saved) return fail("Máy khác vừa đồng bộ.", 409);
    // To recover from a bad merge, keep the newest copy of each day: every day in the last KEEP_DAYS, and always the last KEEP_SAVED_DAYS days with a save.
    await sql`DELETE FROM sync_copies old WHERE id = ${id} AND version < ${saved.version} AND ((at < now() - make_interval(days => ${KEEP_DAYS})
        AND (SELECT count(DISTINCT newer.at::date) FROM sync_copies newer WHERE newer.id = old.id AND newer.at::date > old.at::date) >= ${KEEP_SAVED_DAYS})
      OR EXISTS (SELECT 1 FROM sync_copies newer WHERE newer.id = old.id AND newer.version > old.version AND newer.at::date = old.at::date))`.catch(
      (err: unknown) => console.error("sync cleanup failed", err)
    );
    return NextResponse.json({ version: saved.version });
  } catch (err) {
    console.error("sync failed", (err as Error).message);
    return fail("Không kết nối được máy chủ đồng bộ.", 503);
  }
}
