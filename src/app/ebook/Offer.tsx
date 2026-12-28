"use client";
import { useState } from "react";
export default function Offer({ us, free }: { us: boolean; free: boolean }) {
  const [step, set] = useState("start");
  const market = us ? "us" : "de";
  if (free && us) {
    if (step === "sent")
      return (
        <div role="status">
          <p>Check your inbox for all 48 pages.</p>
          <a href="https://dealovr.vercel.app/valuation">
            Estimate my business value →
          </a>
        </div>
      );
    return (
      <form
        data-clarity-mask="true"
        onSubmit={async (e) => {
          e.preventDefault();
          if (step === "sending") return;
          const form = new FormData(e.currentTarget);
          set("sending");
          try {
            const r = await fetch("/api/buch", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                market,
                action: "request",
                variant: "free",
                email: form.get("email"),
                website: form.get("website"),
              }),
            });
            set(r.ok ? "sent" : r.status === 429 ? "limit" : "error");
          } catch {
            set("error");
          }
        }}
      >
        <input
          autoComplete="email"
          type="email"
          aria-label="Email address"
          name="email"
          required
          maxLength={254}
          placeholder="Email address"
        />
        <input type="hidden" name="website" />
        <button disabled={step === "sending"}>
          {step === "sending" ? "Sending…" : "Email me the free guide →"}
        </button>
        <small>
          One PDF from Dealovr by Firmadeal. No subscription.{" "}
          <a href="/datenschutz">Privacy</a>
        </small>
        {step === "limit" && (
          <p role="alert">Too many attempts. Please try again later.</p>
        )}
        {step === "error" && (
          <p role="alert">
            Delivery failed. Check your email address and try again.
          </p>
        )}
      </form>
    );
  }
  return (
    <div aria-live="polite">
      <p className={us ? undefined : "bookInfo"}>
        {us
          ? "Payment simulation only. No card or charge."
          : "Nur ein Zahlungstest. Keine Karte, keine Abbuchung."}
      </p>
      {step === "start" ? (
        <button
          type="button"
          className={us ? undefined : "bookBtn"}
          onClick={() => set("choose")}
        >
          {us ? "Test checkout · $19.99 →" : "Zahlung testen · 38 € →"}
        </button>
      ) : step === "confirmed" ? (
        <form method="post" action="/api/guide-test">
          <input type="hidden" name="market" value={market} />
          <input type="hidden" name="demo" value="confirmed" />
          <button className={us ? undefined : "bookBtn"}>
            {us ? "Download all 48 pages" : "Alle 48 Seiten herunterladen"}
          </button>
        </form>
      ) : (
        <>
          <button
            type="button"
            className={us ? undefined : "bookBtn"}
            onClick={() => set("confirmed")}
          >
            {us
              ? "Confirm test payment · $19.99"
              : "Testzahlung bestätigen · 38 €"}
          </button>
          <button
            type="button"
            onClick={() => set("declined")}
            style={{
              background: "none",
              color: "inherit",
              padding: "12px",
              textDecoration: "underline",
              fontSize: "14px",
            }}
          >
            {us ? "Simulate a decline" : "Ablehnung testen"}
          </button>
          {step === "declined" && (
            <p role="alert">
              {us
                ? "Test payment declined. Try again."
                : "Testzahlung abgelehnt. Bitte erneut versuchen."}
            </p>
          )}
        </>
      )}
      {step !== "start" && (
        <button
          type="button"
          onClick={() => set("start")}
          style={{
            background: "none",
            color: "inherit",
            padding: "12px",
            fontSize: "14px",
          }}
        >
          {us ? "Restart test" : "Neuer Test"}
        </button>
      )}
    </div>
  );
}
