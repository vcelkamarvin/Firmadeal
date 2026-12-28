"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
export default function LeadForm({ free }: { free: boolean }) {
  const variant = free ? "free" : "paid";
  const [state, set] = useState("idle");
  const seen = useRef(false);
  useEffect(() => {
    if (!seen.current) {
      seen.current = true;
      fetch("/api/buch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant, action: "view" }),
      }).catch(() => {});
    }
  }, [variant]);
  if (state === "sent")
    return (
      <div className="bookDone" role="status">
        <h3>Prüfen Sie Ihr Postfach.</h3>
        <p>
          {free
            ? "Ihr PDF ist auf dem Weg zu Ihnen."
            : "Bitte bestätigen Sie Ihre Vormerkung über den Link in der E-Mail."}
        </p>
        <a href="/unternehmenswert">Jetzt den Firmenwert einschätzen →</a>
      </div>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (state === "sending") return;
        const data = new FormData(e.currentTarget);
        set("sending");
        try {
          const r = await fetch("/api/buch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "request",
              variant,
              email: data.get("email"),
              website: data.get("website"),
              seller: data.has("seller"),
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
      />
      <input
        hidden
        tabIndex={-1}
        autoComplete="off"
        name="website"
        aria-hidden="true"
      />
      <label className="bookSeller">
        <input name="seller" type="checkbox" /> Ich plane einen Verkauf in den
        nächsten 12 Monaten.
      </label>
      <button className="bookBtn" type="submit" disabled={state === "sending"}>
        {state === "sending"
          ? "Wird gesendet …"
          : free
            ? "PDF kostenlos erhalten"
            : "Unverbindlich vormerken"}{" "}
        <ArrowRight size={19} />
      </button>
      {["error", "limit"].includes(state) && (
        <p role="alert">
          {state === "limit"
            ? "Zu viele Anfragen. Bitte versuchen Sie es später erneut."
            : "Versand nicht möglich. Prüfen Sie Ihre E-Mail-Adresse oder versuchen Sie es später erneut."}
        </p>
      )}
      <p className="bookInfo">
        {free
          ? "PDF per E-Mail. Kein Abo."
          : "Einmalige Nachricht zum Verkaufsstart. Kein Kauf."}{" "}
        <a
          href="#daten"
          onClick={(e) => {
            e.preventDefault();
            const node = document.querySelector<HTMLDetailsElement>("#daten");
            if (node) node.open = !node.open;
          }}
        >
          Datennutzung
        </a>
      </p>
      <details id="daten">
        <summary>Wie werden meine Angaben verwendet?</summary>
        <p>
          Firmadeal nutzt Ihre E-Mail-Adresse für{" "}
          {free
            ? "den Versand des PDFs"
            : "die Bestätigung und die einmalige Startnachricht"}
          . Die Angabe zum Verkauf ist freiwillig und hilft uns, die Nachfrage
          auszuwerten. Versand über Resend, Speicherung über Supabase. Keine
          Newsletter-Anmeldung. Widerruf und Löschung über info@firmadeal.de.{" "}
          <a href="/datenschutz">Datenschutz</a>
        </p>
      </details>
    </form>
  );
}
