import { type NextRequest } from "next/server";
import { AI_USE_LABEL, MAX_INPUT, MAX_OUTPUT } from "@/lib/ai-usage";
import { logEvent, purgeOldEvents } from "@/lib/db-events";

// Anonymous usage beacon from the client: page views, finished sessions,
// AI features used (a summary, see ai-usage.ts) and visible time per page.
// ponytail: unauthenticated, so counts can be spammed; add rate limiting if that happens.

const KINDS = new Set(["page", "done", "use", "time"]);
// ponytail: a tab left open and visible counts up to this much; add idle detection if times look inflated.
const MAX_MS = 2 * 3_600_000;
const DEVICE_RE = /^[0-9a-f-]{8,64}$/i;

const isText = (v: unknown, max: number): v is string | undefined => v === undefined || (typeof v === "string" && v.length <= max);

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const { kind, name, device } = body ?? {};
  if (
    typeof kind !== "string" || !KINDS.has(kind) ||
    typeof name !== "string" || name.length === 0 || name.length > 120 ||
    typeof device !== "string" || !DEVICE_RE.test(device)
  ) {
    return new Response(null, { status: 400 });
  }
  if (kind === "time") {
    const ms = Number(body.ms);
    if (!Number.isFinite(ms) || ms <= 0) return new Response(null, { status: 400 });
    await logEvent({ kind, name, device, ms: Math.round(Math.min(ms, MAX_MS)) });
  } else if (kind === "use") {
    const { ok, input, output } = body;
    if (!Object.hasOwn(AI_USE_LABEL, name) || typeof ok !== "boolean" || !isText(input, MAX_INPUT) || !isText(output, MAX_OUTPUT)) {
      return new Response(null, { status: 400 });
    }
    await logEvent({ kind, name, device, ok, input: input || null, output: output || null });
    // Keeps the 90-day promise without a scheduled job; opening /admin purges too.
    if (Math.random() < 0.02) await purgeOldEvents();
  } else {
    await logEvent({ kind: kind as "page" | "done", name, device });
  }
  return new Response(null, { status: 204 });
}
