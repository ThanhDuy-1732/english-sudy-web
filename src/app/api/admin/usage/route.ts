import { type NextRequest, NextResponse } from "next/server";
import { checkAdmin } from "@/lib/admin-auth";
import { getDeviceLog, getUsage, purgeOldEvents } from "@/lib/db-events";

export const dynamic = "force-dynamic";

/** What people used AI for and how long they stayed; with `device`, that device's log only. */
export async function GET(req: NextRequest) {
  const denied = checkAdmin(req);
  if (denied) return denied;
  const raw = Number(req.nextUrl.searchParams.get("days") ?? 7);
  const days = Number.isFinite(raw) ? Math.min(90, Math.max(1, Math.round(raw))) : 7;
  const device = req.nextUrl.searchParams.get("device");
  try {
    if (device) return NextResponse.json({ recent: await getDeviceLog(days, device) });
    await purgeOldEvents();
    return NextResponse.json(await getUsage(days));
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
