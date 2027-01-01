"use client";
import { useEffect, useRef } from "react";
import Offer from "../../ebook/Offer";

type EventName = "page_view" | "checkout_open" | "free_request";
export default function GuideEvents({ free }: { free: boolean }) {
  const viewed = useRef(false);
  const send = (event: EventName) => {
    try { if (localStorage.getItem("cookie_consent") !== "all") return; } catch { return; }
    // Deliberately omit URL, cookies, user IDs, form data and payment references.
    void fetch("/api/us-guide-events", {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variant: free ? "free" : "paid", event }),
      keepalive: true,
    }).catch(() => {});
  };
  useEffect(() => {
    const view = () => {
      try { if (localStorage.getItem("cookie_consent") !== "all") return; } catch { return; }
      if (!viewed.current) { viewed.current = true; send("page_view"); }
    };
    view();
    window.addEventListener("storage", view);
    return () => window.removeEventListener("storage", view);
    // Count rendered variant, not the visitor or a cross-page identifier.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div onClickCapture={free ? undefined : (e) => {
    if ((e.target as Element).closest('button[aria-haspopup="dialog"]')) send("checkout_open");
  }} onSubmitCapture={free ? () => send("free_request") : undefined}>
    <Offer us free={free} />
  </div>;
}
