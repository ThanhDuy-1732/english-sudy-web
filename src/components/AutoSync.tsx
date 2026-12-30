"use client";

import { useEffect, useState } from "react";
import { syncNow } from "@/lib/sync";

const EVERY_MS = 15 * 60_000; // longer than the 5 minutes after which the database goes to sleep

/**
 * Syncs in the background when sync is on (syncNow does nothing otherwise): shortly after opening, every 15 minutes
 * while visible, and whenever the app is hidden or shown, so the other device gets the latest. Failures stay quiet here: Settings
 * shows the last error and the next run tries again.
 */
export default function AutoSync() {
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const run = () => syncNow().then((changed) => changed && setArrived(true), () => {});
    const first = window.setTimeout(run, 3000);
    const timer = window.setInterval(() => {
      if (!document.hidden) run();
    }, EVERY_MS);
    document.addEventListener("visibilitychange", run);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);

  if (!arrived) return null;
  // Pages read their data when they open, so the new data shows after a reload.
  return (
    <div role="status" className="border-b border-rule bg-primary-soft px-4 py-2 sm:px-8">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 text-sm text-ink">
        <span>Có dữ liệu mới từ máy khác.</span>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary min-h-10 px-3 text-sm">Tải lại</button>
      </div>
    </div>
  );
}
