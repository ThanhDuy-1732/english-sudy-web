"use client";

import { useEffect } from "react";
import { initializeFirebaseAnalytics } from "@/lib/firebase";

export function FirebaseInitializer() {
  useEffect(() => {
    // Firebase Analytics is GA4 too, and runs on /admin: with both, every visit would count twice.
    if (process.env.NEXT_PUBLIC_GA_ID) return;
    void initializeFirebaseAnalytics();
  }, []);

  return null;
}
