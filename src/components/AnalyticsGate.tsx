"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const isAdmin = (pathname: string | null) => pathname?.startsWith("/admin") ?? false;

/** Renders Google Analytics everywhere except /admin. */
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
  return isAdmin(pathname) ? null : children;
}
