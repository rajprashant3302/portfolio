"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

let landed = false;
/** Tells the server a page was opened. Sets no cookies. */
export function Count() {
  const path = usePathname();
  useEffect(() => {
    const from = !landed && document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : undefined;
    const t = setTimeout(() => { landed = true; fetch("/api/visit", { method: "POST", keepalive: true, body: JSON.stringify({ path, from }) }).catch(() => {}); }, 1200); // a real look, not a bounce through
    return () => clearTimeout(t);
  }, [path]);
  return null;
}
