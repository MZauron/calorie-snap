"use client";

import { useEffect } from "react";

/** Turns on the offline page (T21). Production builds only: in development it would get in the way of reloads. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Private windows can refuse it; the app works the same without it, only the offline page is missing.
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
