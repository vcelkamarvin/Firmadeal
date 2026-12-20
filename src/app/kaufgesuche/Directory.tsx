"use client";
import { useEffect, useRef, useState } from "react";
import {
  blankProfile,
  choices,
  labels,
  range,
  normalize,
  type PublicProfile,
  type Profile,
  type Example,
  matches,
} from "@/lib/successors";
import { REGIONS_BY_COUNTRY } from "@/lib/types";
import { createClient } from "@/lib/supabase";

const base = "/kaufgesuche";
const endpoint = "/api/successors";
const button =
  "inline-block px-5 py-3 rounded-xl font-semibold text-white bg-[#214434] hover:bg-[#143329] disabled:opacity-60";
const input =
  "block w-full min-w-0 bg-white rounded-xl border border-[#93a99f] py-3 px-3 mt-2 text-base font-normal";
const link = "underline underline-offset-4 py-2";
type Mine = PublicProfile & {
  state: "draft" | "hidden" | "published";
  revision: string;
};
const countries: Record<string, string> = {
  DE: "Deutschland",
  AT: "Österreich",
  CH: "Schweiz",
};

async function api(body?: object) {
  const response = await fetch(endpoint, {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (response.status === 401)
    throw Error("Bitte melden Sie sich mit bestätigter E-Mail an.");
  if (response.status === 409)
    throw Error(
      "Aktion nicht möglich. Prüfen Sie den aktuellen Stand nach dem Neuladen.",
    );
  if (!response.ok)
    throw Error("Anfrage fehlgeschlagen. Bitte versuchen Sie es erneut.");
  return response.json();
}
function Card({
  p,
  contact = false,
}: {
  p: PublicProfile | Example;
  contact?: boolean;
}) {
  const [note, set] = useState("");
  async function intent(action: string) {
    if (!("id" in p)) return;
    try {
      await api({
        action,
        id: p.id,
        consent: action === "contact",
        inboxConsent: action === "contact",
      });
      set(
        action === "contact"
          ? "Anfrage erfasst. Den aktuellen Stand finden Sie unter „Meine Anfragen“."
          : "Interesse entfernt.",
      );
    } catch (e) {
      set((e as Error).message);
    }
  }
  return (
    <article className="bg-white rounded-2xl p-5 sm:p-7 border border-[#d6dfd8] space-y-4 [overflow-wrap:anywhere]">
      <header>
        <p className="text-sm text-[#385a47]">
          {countries[p.country]} · {p.region || "Landesweit"}
        </p>
        <h2 className="text-2xl font-semibold mt-1">
          {"title" in p ? "Beispiel: " + p.title : p.sector}
        </h2>
        {"area" in p && (
          <p>
            {p.sector} · {p.area} · Fiktiv
          </p>
        )}
      </header>
      <div className="bg-[#edf4ee] rounded-xl px-4 py-3">
        <p className="text-sm">Investitionsbudget · Selbstauskunft</p>
        <strong className="text-lg">{range(p)}</strong>
      </div>
      <dl className="space-y-3">
        {(
          ["management", "experience", "horizon", "intent", "preserve"] as const
        ).map((k) => (
          <div key={k}>
            <dt className="text-sm text-[#496552]">{labels[k]}</dt>
            <dd className="font-semibold">{p[k]}</dd>
          </div>
        ))}
      </dl>
      {contact && "id" in p && (
        <details>
          <summary className="cursor-pointer font-semibold">
            Kontaktwunsch
          </summary>
          <p className="my-3">
            Ihre Anfrage erscheint mit Datum und Profilbezug im persönlichen
            Bereich der Gegenseite. Es werden keine Kontaktdaten weitergegeben
            oder Nachrichten verschickt.
          </p>
          <button className={button} onClick={() => intent("contact")}>
            Anfrage intern stellen
          </button>{" "}
          <button className={link} onClick={() => intent("cancel")}>
            Zurücknehmen
          </button>
          <p role="status">{note}</p>
          <a className={link} href="/login">
            Anmelden
          </a>
        </details>
      )}
    </article>
  );
}

export default function Directory({
  editor = false,
  examples = [],
}: {
  editor?: boolean;
  examples?: Example[];
}) {
  const [d, set] = useState({ ...blankProfile, country: editor ? "DE" : "" });
  const [mine, own] = useState<Mine | null>(null),
    [items, list] = useState<PublicProfile[]>([]);
  const [demo, fill] = useState<Example[]>([]);
  const [step, go] = useState(0),
    [yes, consent] = useState(false),
    [unknown, include] = useState(false);
  const [more, next] = useState(false),
    [page, number] = useState(0),
    [error, warn] = useState(""),
    [busy, wait] = useState(true);
  const [filters, expand] = useState(false);
  const [guest, login] = useState(false),
    [ready, show] = useState(false);
  const seq = useRef(0);
  function load(profile: Mine | null) {
    own(profile);
    consent(false);
    if (profile) {
      const fields = { ...blankProfile };
      for (const k of Object.keys(fields) as (keyof Profile)[])
        fields[k] = String(profile[k] ?? "");
      set(fields);
      go(2);
    } else {
      set(blankProfile);
      go(0);
    }
  }
  async function run(action: string, index = 0) {
    const token = ++seq.current;
    warn("");
    wait(true);
    if (action === "search") {
      list([]);
      next(false);
      show(false);
    }
    try {
      if (action === "save" || action === "search") normalize(d, !editor);
      if (action === "search" && examples.length) {
        const f = normalize(d, true);
        expand(false);
        fill(examples.filter((row) => matches(row, f, unknown)));
        show(true);
        return;
      }
      const data = await api(
        action === "read"
          ? undefined
          : action === "search"
            ? { action, filter: d, page: index, unknown }
            : {
                action,
                revision: mine?.revision,
                fields: action === "save" ? d : undefined,
                consent: yes,
              },
      );
      if (token !== seq.current) return;
      if (editor) load(data.profile);
      else {
        if (document.activeElement?.closest("form")?.id === "dir-filter")
          expand(false);
        list(data.items);
        next(data.more);
        number(index);
        show(true);
      }
    } catch (e) {
      if (token === seq.current) {
        warn((e as Error).message);
        if (action === "read") login(true);
      }
    } finally {
      if (token === seq.current) wait(false);
    }
  }
  const refresh = useRef(() => {});
  refresh.current = () => {
    if (!editor && ready && !busy) void run("search", page);
  };
  useEffect(() => {
    void run(editor ? "read" : "search");
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    const focus = () => refresh.current();
    const interval = window.setInterval(() => {
      if (!document.hidden && !editor) focus();
    }, 60000);
    window.addEventListener("pageshow", restored);
    window.addEventListener("focus", focus);
    // Supabase may emit SIGNED_IN while recovering the cookie, before INITIAL_SESSION.
    let account: string | null | undefined;
    const sub = editor
      ? createClient().auth.onAuthStateChange((event, session) => {
          if (event === "INITIAL_SESSION") account = session?.user.id ?? null;
          if (
            event === "SIGNED_OUT" ||
            (event === "SIGNED_IN" && account !== undefined && account !== session?.user.id)
          )
            location.reload();
        }).data.subscription
      : null;
    return () => {
      sub?.unsubscribe();
      clearInterval(interval);
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("focus", focus);
    };
    // Initial load only. Subsequent requests use the current filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function update(k: keyof Profile, v: string) {
    set({ ...d, [k]: v, ...(k === "country" ? { region: "" } : {}) });
    warn("");
    show(false);
    consent(false);
  }
  function field(k: keyof Profile) {
    const money = k === "lo" || k === "hi";
    const options = money
      ? []
      : k === "region"
        ? REGIONS_BY_COUNTRY[d.country] || []
        : choices[k];
    return (
      <label key={k} className="font-semibold text-sm min-w-0">
        {labels[k]}
        {money ? (
          <input
            className={input}
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            value={d[k]}
            onChange={(e) => update(k, e.target.value)}
            placeholder={editor ? "Auf Anfrage" : "Keine Grenze"}
          />
        ) : (
          <select
            className={input}
            value={d[k]}
            disabled={k === "region" && !d.country}
            required={editor && k !== "region"}
            onChange={(e) => update(k, e.target.value)}
          >
            <option value="">
              {editor
                ? k === "region"
                  ? "Landesweit"
                  : "Bitte auswählen"
                : k === "region" && !d.country
                  ? "Zuerst Land wählen"
                  : "Alle"}
            </option>
            {options.map((o) => (
              <option key={o} value={o}>
                {countries[o] || o}
              </option>
            ))}
          </select>
        )}
      </label>
    );
  }
  const basic = ["sector", "country", "region", "lo", "hi"] as const;
  const detail = [
    "experience",
    "horizon",
    "intent",
    "preserve",
    "management",
  ] as const;
  return (
    <div className="nach-dir min-h-screen bg-[#f3f5ef] px-4 pt-24 pb-16 text-[#19372b]">
      <div
        className={(editor ? "max-w-2xl" : "max-w-6xl") + " mx-auto space-y-6"}
      >
        <header className="flex flex-wrap justify-between gap-5 items-center">
          <div>
            <p className="text-xs tracking-widest font-bold uppercase mb-2">
              Firmadeal · Unternehmensnachfolge
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight">
              {editor ? "Suchprofil erstellen" : "Nachfolger finden"}
            </h1>
          </div>
          <a
            className={editor ? link : button}
            href={editor ? base : base + "/profil"}
          >
            {editor ? "Alle Suchprofile" : "Suchprofil erstellen"}
          </a>
        </header>
        {!!examples.length && (
          <p className="demo-note" data-nosnippet="">
            Nur Beispiele · Alle Suchprofile hier sind erfunden. Keine
            Kontaktaufnahme möglich.
          </p>
        )}
        <a className={link + " block"} href="/kaufgesuche/anfragen">
          Meine Anfragen
        </a>
        <p>
          {editor
            ? "Alle Angaben auf der Karte sind öffentlich, sobald Sie zustimmen. Keine Namen oder Kontaktdaten."
            : "Vergleichen Sie Kaufgesuche nach Branche, Region und geplanter Übergabe. Das Budget ist eine ungeprüfte Selbstauskunft zum Kaufpreis. Eine Beteiligung bedeutet keine Zusage zur Geschäftsführung."}
        </p>
        {!editor && (
          <details>
            <summary className="cursor-pointer font-semibold">
              Wie funktioniert ein Kaufgesuch?
            </summary>
            <p>
              Unter „Suchprofil erstellen“ speichern Sie Ihre Kriterien mit
              einem bestätigten Konto. Erst nach Zustimmung erscheint Ihre
              Karte. Sie können sie jederzeit ausblenden. Kontaktwünsche werden
              intern erfasst. Auch eine Annahme gibt keine Kontaktdaten frei.
            </p>
          </details>
        )}
        {!editor && (
          <button
            className="md:hidden border rounded-xl py-3 px-4 bg-white font-semibold"
            aria-expanded={filters}
            aria-controls="dir-filter"
            onClick={() => expand(!filters)}
          >
            {filters ? "Filter schließen" : "Filter öffnen"}
          </button>
        )}
        {guest ? (
          <div>
            <a className={link} href="/login?redirect=/kaufgesuche/profil">
              Anmelden
            </a>{" "}
            ·{" "}
            <a className={link} href="/register">
              Registrieren
            </a>
          </div>
        ) : editor && step === 2 && mine ? (
          <div className="space-y-4">
            <p role="status" className="font-semibold">
              {
                {
                  draft: "3 / 3 · Privater Entwurf · Vorschau",
                  published: "Öffentlich sichtbar",
                  hidden: "Ausgeblendet",
                }[mine.state]
              }
            </p>
            <Card p={mine} />
            {mine.state === "draft" && (
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0"
                  checked={yes}
                  onChange={(e) => consent(e.target.checked)}
                />
                Ich stimme der öffentlichen Anzeige dieser Profilkarte zu. Ich
                kann die Veröffentlichung jederzeit widerrufen.
              </label>
            )}
            <div className="flex gap-4 flex-wrap">
              {mine.state === "draft" && (
                <button
                  disabled={busy || !yes}
                  className={button}
                  onClick={() => run("publish")}
                >
                  Profil veröffentlichen
                </button>
              )}
              {mine.state === "published" && (
                <button
                  disabled={busy}
                  className={button}
                  onClick={() => run("hide")}
                >
                  Profil ausblenden
                </button>
              )}
              <button
                disabled={busy}
                className={link}
                onClick={() => {
                  go(0);
                  consent(false);
                }}
              >
                Bearbeiten
              </button>
              <button
                disabled={busy}
                className={link}
                onClick={() => {
                  if (confirm("Einwilligung widerrufen und Profil löschen?"))
                    void run("revoke");
                }}
              >
                Widerrufen und löschen
              </button>
            </div>
          </div>
        ) : (
          <form
            id="dir-filter"
            className={
              (editor || filters ? "" : "hidden md:block ") +
              "rounded-2xl p-5 sm:p-6 bg-white shadow-sm"
            }
            onSubmit={(e) => {
              e.preventDefault();
              if (!editor) {
                void run("search");
              } else if (step === 0) {
                try {
                  normalize(d, true);
                  warn("");
                  go(1);
                } catch {
                  warn("Bitte prüfen Sie die Budgetgrenzen.");
                }
              } else void run("save");
            }}
          >
            <fieldset disabled={busy} className="min-w-0 space-y-5">
              {editor && (
                <legend className="font-semibold text-lg mb-3">
                  {step === 0
                    ? "1 / 3 · Suchrahmen"
                    : "2 / 3 · Übernahme und Erfahrung"}
                </legend>
              )}
              <div
                className={
                  "grid gap-4 sm:grid-cols-2 " +
                  (editor ? "" : "lg:grid-cols-4")
                }
              >
                {(editor
                  ? step
                    ? detail
                    : basic
                  : ([...basic, "horizon", "intent", "management"] as const)
                ).map(field)}
              </div>
              {!editor ? (
                <label className="flex gap-3">
                  <input
                    className="w-5 h-5"
                    type="checkbox"
                    checked={unknown}
                    onChange={(e) => {
                      include(e.target.checked);
                      show(false);
                    }}
                  />
                  Bei Budgetfilter auch „Auf Anfrage“ zeigen
                </label>
              ) : step === 0 ? (
                <p>
                  Ganze Euro ohne Trennzeichen. Beide Felder leer bedeutet „Auf
                  Anfrage“. Gemeint ist Ihr Investitionsbudget, nicht der
                  Umsatz.
                </p>
              ) : (
                <p>
                  Speichern setzt das Profil auf privat. Nach jeder Änderung ist
                  eine neue Freigabe erforderlich.
                </p>
              )}
              <div className="flex gap-5 items-center">
                {editor && step === 1 && (
                  <button type="button" className={link} onClick={() => go(0)}>
                    Zurück
                  </button>
                )}
                <button type="submit" className={button}>
                  {editor
                    ? step === 0
                      ? "Weiter"
                      : "Entwurf speichern"
                    : "Profile anzeigen"}
                </button>
              </div>
            </fieldset>
          </form>
        )}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        {busy && <p role="status">Bitte warten …</p>}
        {!editor && ready && (
          <>
            {demo.length ? (
              <div
                data-nosnippet=""
                className="grid md:grid-cols-2 lg:grid-cols-3 gap-5"
              >
                {demo.map((p) => (
                  <Card p={p} key={p.title} />
                ))}
              </div>
            ) : items.length ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((p) => (
                  <Card p={p} key={p.id} contact />
                ))}
              </div>
            ) : (
              <div className="py-8 border-t border-[#cddacc]">
                <h2 className="text-xl font-semibold">
                  {examples.length
                    ? "Keine passenden Beispiele"
                    : "Keine passenden öffentlichen Suchprofile"}
                </h2>
                <p className="mt-2">
                  Ändern Sie die Filter oder{" "}
                  <a className={link} href={base + "/profil"}>
                    erstellen Sie ein Suchprofil
                  </a>
                  .
                </p>
              </div>
            )}
            <div className="flex gap-4">
              {page > 0 && (
                <button
                  className={link}
                  onClick={() => run("search", page - 1)}
                >
                  Vorherige Seite
                </button>
              )}
              {more && (
                <button
                  className={link}
                  onClick={() => run("search", page + 1)}
                >
                  Nächste Seite
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
