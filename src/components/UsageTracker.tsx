"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";

/** Anonymous page views, and how long each page was on screen (not for /admin). */
export default function UsageTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    track("page", pathname);

    let since = document.hidden ? null : Date.now();
    const flush = () => {
      const ms = since === null ? 0 : Date.now() - since;
      since = null;
      if (ms >= 1000) track("time", pathname, { ms });
    };
    const onVisibility = () => {
      if (document.hidden) flush();
      else since ??= Date.now();
    };
    // Back/forward cache: the page returns without a new mount.
    const onShow = () => { if (!document.hidden) since ??= Date.now(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    window.addEventListener("pageshow", onShow);
    return () => {
      flush();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("pageshow", onShow);
    };
  }, [pathname]);
  return null;
}
