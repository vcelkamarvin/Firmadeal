"use client";
import { useState } from "react";
import "../book.css";
export default function Confirm() {
  const [state, set] = useState("");
  return (
    <div className="bookDE">
      <section className="bookInside">
        <p className="bookTag">Firmadeal Research</p>
        <h2>{state === "ok" ? "Vielen Dank!" : "Vormerkung bestätigen"}</h2>
        {state === "ok" ? (
          <p>
            Wir informieren Sie einmalig zum Verkaufsstart.{" "}
            <a href="/unternehmenswert">Jetzt den Firmenwert einschätzen →</a>
          </p>
        ) : (
          <>
            <p>
              Ich möchte einmalig per E-Mail erfahren, wann „Unternehmensverkauf
              &amp; Nachfolge“ erscheint. Die Vormerkung ist kostenlos und
              jederzeit über info@firmadeal.de widerrufbar.
            </p>
            <button
              className="bookBtn"
              disabled={state === "running"}
              onClick={async () => {
                set("running");
                try {
                  const r = await fetch("/api/buch", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "confirm",
                      token: location.hash.slice(1),
                    }),
                  });
                  if (r.ok) history.replaceState(null, "", location.pathname);
                  set(r.ok ? "ok" : "fail");
                } catch {
                  set("fail");
                }
              }}
            >
              Ja, bitte informieren
            </button>
            {state === "fail" && (
              <p role="alert">
                Link ungültig oder abgelaufen.{" "}
                <a href="/ebook">Erneut vormerken</a>
              </p>
            )}
          </>
        )}
        <footer>
          <a href="/impressum">Impressum</a>
          <a href="/datenschutz">Datenschutz</a>
        </footer>
      </section>
    </div>
  );
}
