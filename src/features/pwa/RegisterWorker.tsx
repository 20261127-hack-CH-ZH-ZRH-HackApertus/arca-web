"use client";

import { useEffect } from "react";

/** Register once per page load. The worker handles only public offline assets. */
export function RegisterWorker() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !window.isSecureContext ||
      !("serviceWorker" in navigator)
    )
      return;
    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        console.warn("ARCA offline access is unavailable on this device.");
      });
  }, []);
  return null;
}
