"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";

const states = {
  pending: "Offen",
  accepted: "Interesse bestätigt",
  declined: "Abgelehnt",
};
type Item = {
  ticket: string;
  incoming: boolean;
  sector: string;
  country: string;
  region: string;
  requested_at: string;
  decision: keyof typeof states;
};
const btn = "underline underline-offset-4 py-3";
async function call(data: object) {
  const r = await fetch("/api/successors", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Bitte melden Sie sich mit bestätigter E-Mail an."
        : "Anfrage nicht verfügbar. Bitte aktualisieren Sie die Liste.",
    );
  return r.json();
}
export default function Box() {
  const [items, set] = useState<Item[]>([]),
    [error, warn] = useState(""),
    [busy, wait] = useState(true),
    [more, next] = useState(false),
    [page, number] = useState(0);
  const seq = useRef(0);
  const load = useCallback(
    async (action?: string, ticket?: string) => {
      const id = ++seq.current;
      wait(true);
      warn("");
      next(false);
      set([]);
      try {
        if (action) await call({ action, ticket });
        const data = await call({ action: "inbox", page });
        if (seq.current === id) {
          set(data.items);
          next(data.more);
        }
      } catch (e) {
        if (seq.current === id) warn((e as Error).message);
      } finally {
        if (seq.current === id) wait(false);
      }
    },
    [page],
  );
  useEffect(() => {
    const refresh = () => {
      void load();
    };
    refresh();
    const change = () => {
      if (document.hidden) {
        ++seq.current;
        set([]);
        wait(true);
      } else refresh();
    };
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) refresh();
    };
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 60000);
    document.addEventListener("visibilitychange", change);
    window.addEventListener("pageshow", restore);
    // Supabase may emit SIGNED_IN while recovering the cookie, before INITIAL_SESSION.
    let account: string | null | undefined;
    const sub = createClient().auth.onAuthStateChange((event, s) => {
      if (event === "INITIAL_SESSION") account = s?.user.id ?? null;
      if (
        event === "SIGNED_OUT" ||
        (event === "SIGNED_IN" && account !== undefined && account !== s?.user.id)
      )
        location.reload();
    }).data.subscription;
    return () => {
      clearInterval(timer);
      sub.unsubscribe();
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("pageshow", restore);
    };
  }, [load]);
  return (
    <div className="min-h-screen bg-[#f3f5ef] px-4 pt-24 pb-16 text-[#19372b]">
      <div className="mx-auto max-w-2xl space-y-5">
        <a className={btn} href="/kaufgesuche">
          ← Nachfolger finden
        </a>
        <h1 className="text-3xl font-semibold">Meine Anfragen</h1>
        <p>
          Beide Seiten sehen hier den Stand. Eine Annahme bestätigt nur das
          Interesse. Es werden keine Kontaktdaten freigegeben und keine
          Nachrichten oder E-Mails versendet.
        </p>
        <p className="text-sm">
          Bei Rücknahme oder wenn das Profil geändert, ausgeblendet oder
          gelöscht wird, verschwindet die Anfrage auf beiden Seiten.
        </p>
        <button className={btn} disabled={busy} onClick={() => load()}>
          Aktualisieren
        </button>
        {busy ? (
          <p role="status">Anfragen werden geladen …</p>
        ) : error ? (
          <p role="alert">
            {error}{" "}
            <a className={btn} href="/login?redirect=/kaufgesuche/anfragen">
              Anmelden
            </a>
          </p>
        ) : !items.length ? (
          <p>Keine Anfragen auf dieser Seite.</p>
        ) : (
          items.map((i) => (
            <article
              key={i.ticket}
              className="rounded-2xl bg-white shadow-sm p-5 space-y-3"
            >
              <p>
                {i.incoming ? "Erhalten" : "Gestellt"} ·{" "}
                {new Date(i.requested_at).toLocaleString("de-DE")} · Nr.{" "}
                {i.ticket.slice(0, 8)}
              </p>
              <h2 className="text-xl font-semibold">
                {i.sector} · {i.region || "Landesweit"} ({i.country})
              </h2>
              <p role="status">{states[i.decision]}</p>
              {i.incoming ? (
                i.decision === "pending" && (
                  <div className="flex flex-wrap gap-5">
                    <button
                      className="bg-[#214434] text-white rounded-xl px-4 py-3"
                      onClick={() => load("accepted", i.ticket)}
                    >
                      Annehmen
                    </button>
                    <button
                      className={btn}
                      onClick={() => load("declined", i.ticket)}
                    >
                      Ablehnen
                    </button>
                  </div>
                )
              ) : (
                <button
                  className={btn}
                  onClick={() => load("withdraw", i.ticket)}
                >
                  Anfrage zurücknehmen
                </button>
              )}
            </article>
          ))
        )}
        <div className="flex gap-5">
          {page > 0 && (
            <button className={btn} onClick={() => number(page - 1)}>
              Zurück
            </button>
          )}
          {more && (
            <button className={btn} onClick={() => number(page + 1)}>
              Weiter
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
