"use client";
import { useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import { LockKeyhole } from "lucide-react";

type Phase =
  | "ready"
  | "loading"
  | "form"
  | "pending"
  | "paid"
  | "wait"
  | "error"
  | "closed";
const storageKey = "fd:book-order";
async function request(action: string, params: Record<string, string>) {
  const res = await fetch("/api/ebook/" + action, {
    method: "POST",
    body: new URLSearchParams(params),
    cache: "no-store",
  });
  if (!res.ok) throw Error("checkout");
  return res.json();
}
export default function Paywall({
  mode,
}: {
  mode: "closed" | "sandbox" | "live" | "drain";
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [order, setOrder] = useState("");
  const slot = useRef<HTMLDivElement>(null);
  const active = useRef<StripeEmbeddedCheckout | null>(null);
  const nonce = useRef("");
  const busy = useRef(false);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved && /^[a-f0-9]{64}$/.test(saved) && mode !== "closed") {
        setOrder(saved);
        setPhase("pending");
      }
    } catch {}
    return () => {
      active.current?.destroy();
      active.current = null;
    };
  }, [mode]);
  useEffect(() => {
    if (!order || phase !== "pending") return;
    let cancelled = false,
      tries = 0,
      timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      let status = "pending";
      try {
        status = (await request("status", { id: order })).status;
      } catch {}
      if (cancelled) return;
      if (status === "paid") {
        setPhase("paid");
        return;
      }
      if (
        ["used", "expired", "revoked", "missing", "failed"].includes(status)
      ) {
        try {
          sessionStorage.removeItem(storageKey);
        } catch {}
        setPhase("closed");
        return;
      }
      if (++tries >= 12) {
        setPhase("wait");
        return;
      }
      timer = setTimeout(poll, 1600);
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [order, phase]);
  async function open() {
    if (busy.current) return;
    busy.current = true;
    setPhase("loading");
    try {
      if (!nonce.current)
        nonce.current = Array.from(
          crypto.getRandomValues(new Uint8Array(32)),
          (x) => x.toString(16).padStart(2, "0"),
        ).join("");
      const { clientSecret, id, pk } = await request("checkout", {
        nonce: nonce.current,
      });
      const { loadStripe } = await import("@stripe/stripe-js/pure");
      const stripe = await loadStripe(pk, { locale: "de" });
      if (!stripe || !slot.current) throw Error();
      const embedded = await stripe.initEmbeddedCheckout({
        clientSecret,
        onComplete: () => {
          active.current?.destroy();
          active.current = null;
          try {
            sessionStorage.setItem(storageKey, id);
          } catch {}
          setOrder(id);
          setPhase("pending");
        },
      });
      if (!slot.current) {
        embedded.destroy();
        return;
      }
      active.current = embedded;
      embedded.mount(slot.current);
      setPhase("form");
      slot.current.scrollIntoView({ block: "start" });
    } catch {
      active.current?.destroy();
      active.current = null;
      setPhase("error");
    } finally {
      busy.current = false;
    }
  }
  if (mode === "closed" || (mode === "drain" && !order))
    return (
      <div className="bookDone">
        <p>Der Verkauf ist noch nicht freigeschaltet.</p>
        <a href="#leseprobe">Zwei Seiten kostenlos lesen ↓</a>
      </div>
    );
  return (
    <div data-clarity-mask="true">
      {mode === "sandbox" && (
        <p role="status">Stripe-Testmodus · Nur Testdatei</p>
      )}
      {["ready", "loading", "error"].includes(phase) && (
        <>
          <button
            className="bookBtn"
            type="button"
            disabled={phase === "loading"}
            onClick={open}
          >
            <LockKeyhole size={17} />
            {phase === "loading"
              ? "Zahlung wird geladen …"
              : phase === "error"
                ? "Erneut versuchen"
                : "Zur Zahlung · 38 €"}
          </button>
          {phase === "error" && (
            <p role="alert">Zahlung konnte nicht geladen werden.</p>
          )}
          <p className="bookInfo">
            Einmalig · Nur Deutschland · PDF nach Zahlung
          </p>
        </>
      )}
      <div ref={slot} style={{ scrollMarginTop: 20 }} />
      <div aria-live="polite">
        {phase === "pending" && <p>Zahlung wird geprüft …</p>}
        {phase === "wait" && (
          <>
            <p>Bestätigung steht noch aus. Bitte nicht erneut bezahlen.</p>
            <button className="bookBtn" onClick={() => setPhase("pending")}>
              Status prüfen
            </button>
          </>
        )}
        {phase === "paid" && (
          <form method="post" action="/api/ebook/download">
            <input type="hidden" name="id" value={order} />
            <button className="bookBtn">PDF herunterladen</button>
            <p className="bookInfo">
              Ein Download innerhalb von 24 Stunden in diesem Browser.
            </p>
          </form>
        )}
        {phase === "closed" && (
          <p>
            Kein Download verfügbar. Bei Fragen zu Ihrer Zahlung schreiben Sie
            an <a href="mailto:info@firmadeal.de">info@firmadeal.de</a>.
          </p>
        )}
      </div>
    </div>
  );
}
