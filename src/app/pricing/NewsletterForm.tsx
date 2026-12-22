"use client";

import { useState, type FormEvent } from "react";

type State = "idle" | "loading" | "success" | "duplicate" | "error";

export default function NewsletterForm() {
  const [state, setState] = useState<State>("idle");

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    setState("loading");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(response.status === 409 ? "duplicate" : response.ok ? "success" : "error");
    } catch {
      setState("error");
    }
  }

  return <div className="fd-sale-newsletter-form">
    {state !== "success" && <form onSubmit={subscribe}>
      <label htmlFor="pricing-newsletter-email">E-Mail-Adresse</label>
      <div className="fd-sale-input-row">
        <input id="pricing-newsletter-email" name="email" type="email" autoComplete="email" required/>
        <button type="submit" className="fd-button" disabled={state === "loading"}>{state === "loading" ? "Wird gespeichert…" : "Anmelden"}</button>
      </div>
    </form>}
    <div role="status">
      {state === "success" ? "Sie sind angemeldet." : state === "duplicate" ? "Sie sind bereits angemeldet."
        : state === "error" ? "Die Anmeldung hat nicht geklappt. Bitte versuchen Sie es erneut." : ""}
    </div>
  </div>;
}
