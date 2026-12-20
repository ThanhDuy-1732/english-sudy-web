"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

const isAdmin = (pathname: string | null) => pathname?.startsWith("/admin") ?? false;

/** Renders Google Analytics everywhere except /admin, and sends a page_view per client navigation. */
export default function AnalyticsGate({ gaId, children }: { gaId: string; children: React.ReactNode }) {
  const pathname = usePathname();
  useEffect(() => {
    // A loaded gtag script survives client navigation and logs history changes itself,
    // so unmounting is not enough: it reads this opt-out flag before every hit.
    Object.defineProperty(window, `ga-disable-${gaId}`, {
      configurable: true,
      get: () => isAdmin(window.location.pathname),
    });
  }, [gaId]);

  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    // GA's own config call already counts the first page it loads on.
    const first = lastPath.current === null;
    if (isAdmin(pathname)) {
      if (!first) lastPath.current = pathname;
      return;
    }
    lastPath.current = pathname;
    // No query string: /translate?text=… holds what the learner typed.
    if (!first) track("page_view", { page_location: window.location.origin + pathname });
  }, [pathname]);
  return isAdmin(pathname) ? null : children;
}
