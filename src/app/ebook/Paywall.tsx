"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LockKeyhole, X } from "lucide-react";
import s from "./checkout.module.css";
import PremiumPanel from "@/components/guide-premium/PremiumPanel";
import type { Market } from "@/components/guide-premium/server";

type Embedded = { mount: (node: HTMLElement) => void; destroy: () => void };
type StripeFactory = (
  key: string,
  opts: { locale: string },
) => {
  createEmbeddedCheckoutPage: (opts: {
    clientSecret: string;
    onComplete: () => void;
  }) => Promise<Embedded>;
};
let script: Promise<StripeFactory> | undefined;
function load() {
  if (!script) {
    script = new Promise<StripeFactory>((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "https://js.stripe.com/endive/stripe.js";
      el.async = true;
      const fail = () => {
        clearTimeout(timer);
        el.remove();
        script = undefined;
        reject(Error("Stripe.js"));
      };
      const timer = setTimeout(fail, 15000);
      el.onerror = fail;
      el.onload = () => {
        clearTimeout(timer);
        const factory = (window as unknown as { Stripe?: StripeFactory })
          .Stripe;
        if (!factory) return fail();
        resolve(factory);
      };
      document.head.appendChild(el);
    });
  }
  return script;
}
type Order = { nonce: string; receipt: string };
async function post(fields: Record<string, string>) {
  const r = await fetch("/api/guide-test", {
    method: "POST",
    body: new URLSearchParams(fields),
    cache: "no-store",
    signal: AbortSignal.timeout(18000),
  });
  if (!r.ok) throw Error("Checkout unavailable");
  return r.json();
}
export default function Paywall({
  us = false,
  buyer = false,
}: {
  us?: boolean;
  buyer?: boolean;
}) {
  const market: Market = buyer ? (us ? "buyer-us" : "buyer-de") : (us ? "us" : "de");
  const price = us ? "$19.99" : "38 €";
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<
    "loading" | "ready" | "verifying" | "paid" | "error" | "wait"
  >("loading");
  const dialog = useRef<HTMLDialogElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const checkout = useRef<Embedded | null>(null);
  const attempt = useRef(0);
  const order = useRef<Order>({ nonce: "", receipt: "" });
  const key = "fd:guide48:test:" + market;
  const note = us
    ? "Stripe test mode · No charge"
    : "Stripe-Testmodus · Keine Abbuchung";
  const close = us ? "Close" : "Schließen";
  function destroy() {
    checkout.current?.destroy();
    checkout.current = null;
  }
  function hide() {
    attempt.current++;
    destroy();
    dialog.current?.close();
    setOpen(false);
  }
  useEffect(
    () => () => {
      attempt.current++;
      destroy();
    },
    [],
  );
  async function verify(o: Order) {
    const seq = ++attempt.current;
    setPhase("verifying");
    for (let i = 0; i < 4; i++) {
      if (seq !== attempt.current) return;
      try {
        const result = await post({ market, action: "status", ...o });
        if (seq !== attempt.current) return;
        if (result.paid === true) {
          setPhase("paid");
          return;
        }
      } catch {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 1300));
    }
    if (seq === attempt.current) setPhase("wait");
  }
  async function start() {
    const seq = ++attempt.current;
    setPhase("loading");
    try {
      if (!order.current.nonce)
        order.current.nonce = Array.from(
          crypto.getRandomValues(new Uint8Array(32)),
          (x) => x.toString(16).padStart(2, "0"),
        ).join("");
      const nonce = order.current.nonce;
      const [factory, r] = await Promise.all([
        load(),
        post({ market, action: "start", nonce }),
      ]);
      if (seq !== attempt.current) return;
      if (
        !r.pk?.startsWith("pk_test_") ||
        !r.clientSecret?.startsWith("cs_test_") ||
        !r.receipt
      )
        throw Error("Test only");
      const o = { nonce, receipt: r.receipt };
      order.current = o;
      const stripe = factory(r.pk, { locale: us ? "en" : "de" });
      const mounted = await stripe.createEmbeddedCheckoutPage({
        clientSecret: r.clientSecret,
        onComplete: () => {
          if (seq !== attempt.current) return;
          destroy();
          try {
            sessionStorage.setItem(key, JSON.stringify(o));
          } catch {}
          void verify(o);
        },
      });
      if (seq !== attempt.current || !slot.current) {
        mounted.destroy();
        return;
      }
      checkout.current = mounted;
      mounted.mount(slot.current);
      setPhase("ready");
    } catch {
      if (seq === attempt.current) {
        destroy();
        setPhase("error");
      }
    }
  }
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let saved: Order | undefined;
    try {
      saved = JSON.parse(sessionStorage.getItem(key) || "null");
    } catch {}
    if (saved?.receipt && saved.nonce) {
      order.current = saved;
      void verify(saved);
    } else void start();
    return () => {
      document.body.style.overflow = before;
    };
    // One checkout per dialog opening. Re-renders must not recreate its iframe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <>
      <button
        aria-haspopup="dialog"
        type="button"
        className={us || buyer ? undefined : "bookBtn"}
        onClick={() => {
          setPhase("loading");
          setOpen(true);
        }}
      >
        <LockKeyhole size={17} aria-hidden="true" />{" "}
        {us ? "Test checkout" : "Zahlung testen"} · {price} →
      </button>
      <p className={s.caption}>{note}</p>
      <p className={s.caption}>
        {us
          ? buyer
            ? "Included after verified test payment: purchase and loan calculator, negotiation checklist and editable Excel model."
            : "Included after verified test payment: offer comparison calculator, negotiation checklist and editable Excel model."
          : buyer
            ? "Nach bestätigter Testzahlung: Kaufpreis- und Ratenrechner, Verhandlungscheckliste und editierbares Excel-Modell."
            : "Nach bestätigter Testzahlung: Angebotsvergleich mit Sofort- und Ratenzahlung, Verhandlungscheckliste und editierbares Excel-Modell."}
      </p>
      {open &&
        createPortal(
          <dialog
            lang={us ? "en" : "de"}
            className={s.window}
            aria-label={note}
            ref={dialog}
            onCancel={(e) => {
              e.preventDefault();
              hide();
            }}
            data-clarity-mask="true"
          >
            <header>
              <span>
                {us ? "Dealovr" : "Firmadeal"} · {price}
              </span>
              <button aria-label={close} type="button" onClick={hide}>
                <X size={21} />
              </button>
            </header>
            <div className={s.note}>
              <b>{note}</b>
              <br />
              {us ? "Use test data only." : "Nur Testdaten verwenden."}
            </div>
            <div aria-live="polite">
              {phase === "loading" && (
                <p role="status">
                  {us ? "Loading Stripe…" : "Stripe wird geladen …"}
                </p>
              )}
              {phase === "verifying" && (
                <p>{us ? "Verifying payment…" : "Zahlung wird geprüft …"}</p>
              )}
              {phase === "error" && (
                <div role="alert">
                  <p>
                    {us
                      ? "Stripe could not load. Check your connection or try again."
                      : "Stripe konnte nicht geladen werden. Bitte prüfen Sie Ihre Verbindung."}
                  </p>
                  <button className={s.action} onClick={start}>
                    {us ? "Try again" : "Erneut versuchen"}
                  </button>
                </div>
              )}
              {phase === "wait" && (
                <>
                  <p>
                    {us
                      ? "Payment not confirmed. Check again before retrying."
                      : "Noch keine Bestätigung. Bitte zuerst den Status prüfen."}
                  </p>
                  <button
                    className={s.action}
                    onClick={() => verify(order.current)}
                  >
                    {us ? "Check status" : "Status prüfen"}
                  </button>
                </>
              )}
              {phase === "paid" && (
                <>
                  <form method="post" action="/api/guide-test">
                    <input type="hidden" name="action" value="download" />
                    <input type="hidden" name="market" value={market} />
                    <input
                      type="hidden"
                      name="receipt"
                      value={order.current.receipt}
                    />
                    <input
                      type="hidden"
                      name="nonce"
                      value={order.current.nonce}
                    />
                    <p>
                      {us
                        ? "Test payment confirmed. Your PDF is ready."
                        : "Testzahlung bestätigt. Ihr PDF ist bereit."}
                    </p>
                    <button className={s.action}>
                      {us
                        ? "Download all 48 pages"
                        : "Alle 48 Seiten herunterladen"}
                    </button>
                  </form>
                  <PremiumPanel market={market} nonce={order.current.nonce} receipt={order.current.receipt} />
                </>
              )}
            </div>
            <div ref={slot} className={s.mount} />
          </dialog>,
          document.body,
        )}
    </>
  );
}
