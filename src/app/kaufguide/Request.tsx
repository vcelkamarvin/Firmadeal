"use client";
import { useState } from "react";
export default function Request({ us }: { us: boolean }) {
  const [state, set] = useState("idle");
  if (state === "sent")
    return (
      <div role="status">
        <strong>
          {us ? "Your guide is on its way." : "Ihr Leitfaden ist unterwegs."}
        </strong>
        <p>
          {us
            ? "Check your inbox, then turn to page 12."
            : "Schauen Sie in Ihr Postfach und starten Sie auf Seite 12."}
        </p>
      </div>
    );
  return (
    <form
      data-clarity-mask="true"
      method="post"
      action="/api/buyer-book"
      onSubmit={async (e) => {
        e.preventDefault();
        if (state === "sending") return;
        const body = new FormData(e.currentTarget);
        set("sending");
        try {
          const r = await fetch("/api/buyer-book", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              market: us ? "us" : "de",
              action: "request",
              variant: "free",
              email: body.get("email"),
              website: body.get("website"),
            }),
            signal: AbortSignal.timeout(20000),
          });
          set(
            r.ok && (await r.json()).ok === true
              ? "sent"
              : r.status === 429
                ? "limit"
                : "error",
          );
        } catch {
          set("error");
        }
      }}
    >
      <label htmlFor="buyer-email">
        {us ? "Email address" : "E-Mail-Adresse"}
      </label>
      <input
        id="buyer-email"
        name="email"
        autoComplete="email"
        type="email"
        maxLength={254}
        required
        placeholder={us ? "you@example.com" : "name@beispiel.de"}
      />
      <input name="website" tabIndex={-1} autoComplete="off" hidden />
      <button type="submit" disabled={state === "sending"}>
        {state === "sending"
          ? us
            ? "Sending…"
            : "Wird gesendet …"
          : us
            ? "Email me the free guide →"
            : "PDF kostenlos erhalten →"}
      </button>
      {state === "error" && (
        <p role="alert">
          {us
            ? "We couldn't confirm delivery. Check your inbox before trying again."
            : "Versand nicht bestätigt. Bitte prüfen Sie zuerst Ihr Postfach."}
        </p>
      )}
      {state === "limit" && (
        <p role="alert">
          {us
            ? "Please try again later."
            : "Bitte versuchen Sie es später erneut."}
        </p>
      )}
      <small>
        {us ? "Just the PDF. No subscription." : "Nur PDF-Versand. Kein Abo."}{" "}
        <a href="/datenschutz">{us ? "Privacy" : "Datenschutz"}</a>
      </small>
    </form>
  );
}
