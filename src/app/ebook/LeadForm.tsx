"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
export function BookView({ variant }: { variant: "free" | "paid" }) {
  const seen = useRef(false);
  useEffect(() => {
    const view = () => {
      try { if (localStorage.getItem("cookie_consent") !== "all") return; } catch { return; }
      if (seen.current) return;
    seen.current = true;
    fetch("/api/buch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "view", variant }),
    }).catch(() => {});
    };
    view();
    window.addEventListener("storage", view);
    return () => window.removeEventListener("storage", view);
  }, [variant]);
  return null;
}
export default function LeadForm() {
  const [state, set] = useState("idle");
  if (state === "sent")
    return (
      <div className="bookDone" role="status">
        <h3>Ihr PDF ist unterwegs.</h3>
        <p>Prüfen Sie Ihr Postfach.</p>
        <a href="/unternehmenswert">Firmenwert berechnen →</a>
      </div>
    );
  return (
    <form
      data-clarity-mask="true"
      onSubmit={async (e) => {
        e.preventDefault();
        if (state === "sending") return;
        const values = new FormData(e.currentTarget);
        set("sending");
        try {
          const r = await fetch("/api/buch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "request",
              variant: "free",
              email: values.get("email"),
              website: values.get("website"),
            }),
          });
          set(r.ok ? "sent" : r.status === 429 ? "limit" : "error");
        } catch {
          set("error");
        }
      }}
    >
      <label htmlFor="book-email" className="sr-only">
        E-Mail-Adresse
      </label>
      <input
        id="book-email"
        autoComplete="email"
        type="email"
        name="email"
        maxLength={254}
        required
        placeholder="Ihre E-Mail-Adresse"
        style={{ marginBottom: 12 }}
      />
      <input
        hidden
        tabIndex={-1}
        autoComplete="off"
        name="website"
        aria-hidden="true"
      />
      <button className="bookBtn" disabled={state === "sending"}>
        {state === "sending" ? "Wird gesendet …" : "PDF kostenlos erhalten"}
        <ArrowRight size={19} />
      </button>
      {["error", "limit"].includes(state) && (
        <p role="alert">
          {state === "limit"
            ? "Bitte versuchen Sie es später erneut."
            : "Versand nicht möglich. Bitte prüfen Sie Ihre Adresse und versuchen Sie es erneut."}
        </p>
      )}
      <p className="bookInfo">
        Nur für den PDF-Versand · Kein Abo ·{" "}
        <a href="/datenschutz">Datenschutz</a>
      </p>
    </form>
  );
}
