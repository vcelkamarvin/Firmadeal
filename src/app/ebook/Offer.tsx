"use client";
import Paywall from "./Paywall";
import { useState } from "react";
export default function Offer({ us, free }: { us: boolean; free: boolean }) {
  const [step, set] = useState("start");
  const market = us ? "us" : "de";
  if (free && us) {
    if (step === "sent")
      return (
        <div role="status">
          <p>Check your inbox for all 48 pages.</p>
          <a href="https://dealovr.vercel.app/sell">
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
            set(r.ok ? "sent" : r.status === 429 ? "limit" : r.status >= 500 ? "unavailable" : "error");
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
        {step === "unavailable" && (
          <p role="alert">The guide is temporarily unavailable. Please try again later.</p>
        )}
        {step === "error" && (
          <p role="alert">
            Delivery failed. Check your email address and try again.
          </p>
        )}
      </form>
    );
  }
  return <Paywall us={us} />;
}
