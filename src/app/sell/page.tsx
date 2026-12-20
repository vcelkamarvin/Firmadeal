"use client";
import { useEffect, useRef, useState } from "react";
import {
  blank,
  complete,
  problem,
  project,
  stage,
  transitions,
  type Sale,
} from "@/lib/sale";
import { takeCategory } from "@/lib/sellerHandoff";
import { CATEGORIES, REGIONS_BY_COUNTRY } from "@/lib/types";
import { createClient } from "@/lib/supabase";

import LocalPhoto, { type Photo } from "@/components/LocalPhoto";
const titles: Record<number, string> = {
  0: "Betrieb",
  1: "Inserat",
  4: "Käuferansicht",
  5: "Konto und Entwurf",
  6: "Zusammenfassung",
};
const localPhoto =
  process.env.NEXT_PUBLIC_FD_PHOTO_DEMO === "local" &&
  /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.NEXT_PUBLIC_SITE_URL ?? "");
type Order = {
  id: string;
  revision: string;
  fields: Sale;
  retry_needed?: boolean;
  state: "draft" | "checkout" | "paid";
};
const field =
  "mt-2 block w-full min-w-0 border border-[#93a99f] rounded-xl bg-white px-3 py-3 text-base font-normal";
const button =
  "rounded-xl bg-[#1a392e] text-white px-5 py-3 font-semibold disabled:opacity-60";
const link = "underline underline-offset-4 py-2";
const euro = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
function Preview({ data }: { data: Sale }) {
  const p = project(data);
  return (
    <article className="bg-[#eef4ef] rounded-xl p-5 [overflow-wrap:anywhere]">
      <p className="text-sm">
        {p.category} · {p.region} · {p.country}
      </p>
      <h2 className="font-bold text-xl mt-3">{p.title}</h2>
      <p className="my-4 whitespace-pre-wrap">{p.description}</p>
      {p.employees && <p>{p.employees} Beschäftigte</p>}
      <strong>
        Kaufpreis {p.asking_price ? euro.format(p.asking_price) : "auf Anfrage"}
      </strong>
    </article>
  );
}
async function request(path: string, body?: object) {
  const r = await fetch("/api/" + path, {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (r.status === 401 && !body) return {};
  if (!r.ok)
    throw new Error(
      r.status === 409
        ? "Der Entwurf hat sich geändert. Bitte prüfen Sie den Stand in einem zweiten Tab."
        : r.status === 401
          ? "Bitte melden Sie sich erneut an."
          : "Der Dienst ist derzeit nicht verfügbar. Bitte versuchen Sie es erneut.",
    );
  return r.json();
}
export default function Sell() {
  const [photo, picture] = useState<Photo>();
  const [quote, rate] = useState<number | null>(null);
  const [intent, choose] = useState("Verkauf");
  const suggestion = useRef("");
  useEffect(() => () => photo?.bitmap.close(), [photo]);
  const [d, set] = useState(blank),
    [step, go] = useState(0),
    [uid, user] = useState(""),
    [order, store] = useState<Order>();
  const [error, warn] = useState(""),
    [busy, wait] = useState(true),
    [ok, approve] = useState(false),
    [dirty, change] = useState(false),
    [resume, saveFrom] = useState(-1);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let alive = true;
    const category = takeCategory();
    if (category) set({ ...blank, category });
    for (const k of ["firmadeal_wizard_draft", "firmadeal_lead_email"])
      try {
        localStorage.removeItem(k);
      } catch {}
    request("seller")
      .then(({ uid, order, testCents }) => {
        if (!alive) return;
        user(uid || "");
        if (order) {
          store(order);
          rate(testCents);
          if (
            [" zum Verkauf", " zur Nachfolge"].some(
              (end) =>
                order.fields.title ===
                order.fields.category + " in " + order.fields.region + end,
            )
          )
            suggestion.current = order.fields.title;
          if (order.fields.title.endsWith(" zur Nachfolge"))
            choose("Nachfolge");
          set(order.fields);
          go(order.state === "draft" ? (complete(order.fields) ? 4 : 0) : 6);
        }
      })
      .catch(() => {
        if (alive) warn("Gespeicherte Entwürfe konnten nicht geladen werden.");
      })
      .finally(() => {
        if (alive) wait(false);
      });
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") location.replace("/sell");
    });
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      alive = false;
      subscription.unsubscribe();
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    if (!uid) return;
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((_, s) => {
      if (s?.user.id && s.user.id !== uid) location.replace("/sell");
    });
    return () => subscription.unsubscribe();
  }, [uid]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  useEffect(() => {
    heading.current?.focus();
    if (step === 4) stage("draft_preview");
  }, [step]);
  function update(key: keyof Sale, value: string) {
    if (!dirty && !order) stage("draft_start");
    set({ ...d, [key]: value });
    change(true);
    approve(false);
    warn("");
  }
  function input(k: keyof Sale, label: string, numeric = false) {
    return (
      <label className="block font-semibold">
        {label}
        <input
          className={field}
          autoComplete="off"
          maxLength={numeric ? 12 : 90}
          inputMode={numeric ? "numeric" : "text"}
          value={d[k]}
          onChange={(e) => update(k, e.target.value)}
          placeholder={
            numeric
              ? "Weiß ich noch nicht"
              : "z. B. Fachbetrieb für Innenausbau"
          }
        />
      </label>
    );
  }
  function select(k: keyof Sale, label: string, list: string[]) {
    return (
      <label className="block font-semibold">
        {label}
        <select
          className={field}
          value={d[k]}
          onChange={(e) => update(k, e.target.value)}
        >
          <option value="">Bitte auswählen</option>
          {list.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  async function submit(form: HTMLFormElement) {
    warn("");
    if (step === 0) {
      const issue = problem(d, 0);
      if (issue) return warn(issue);
      const title =
        d.category +
        " in " +
        d.region +
        (intent === "Verkauf" ? " zum Verkauf" : " zur Nachfolge");
      const auto = !d.title || d.title === suggestion.current;
      if (auto && title !== d.title) {
        change(true);
        approve(false);
      }
      if (auto) suggestion.current = title;
      set({
        ...d,
        title: auto ? title : d.title,
        handover: d.handover || transitions[0],
      });
      go(1);
      return;
    }
    if (step === 1) {
      const issue = problem(d, 1) || problem(d, 2) || problem(d, 3);
      if (issue) return warn(issue);
      go(4);
      return;
    }
    if (step === 4) {
      if (!ok) return warn("Bitte bestätigen Sie die Vorschau.");
      saveFrom(-1);
      go(5);
      return;
    }
    wait(true);
    try {
      if (step === 5) {
        const values = new FormData(form);
        if (!uid && values.get("email")) {
          const { error } = await createClient().auth.signInWithPassword({
            email: String(values.get("email")),
            password: String(values.get("password")),
          });
          if (error)
            throw new Error(
              "Anmeldung fehlgeschlagen. Bitte prüfen Sie Ihre Angaben und bestätigen Sie Ihre E-Mail.",
            );
        }
        const current = await request("seller");
        if (!current.uid || (uid && current.uid !== uid))
          throw new Error(
            "Bitte bestätigen Sie Ihr Konto und melden Sie sich an.",
          );
        user(current.uid);
        if (
          current.order &&
          current.order.state !== "paid" &&
          current.order.id !== order?.id
        )
          throw new Error(
            "Es gibt bereits einen Entwurf. Öffnen Sie ihn in einem neuen Tab. Ihre Eingaben bleiben hier erhalten.",
          );
        const saved = await request("seller", {
          fields: d,
          recap: resume < 0,
          id: order?.id,
          revision: order?.revision,
          uid: current.uid,
        });
        store(saved.order);
        rate(saved.testCents);
        set(saved.order.fields);
        change(false);
        go(resume >= 0 ? resume : 6);
        saveFrom(-1);
      } else {
        if (!quote || !order || (!ok && order.state !== "checkout")) return;
        const result = await request("create-checkout-session", {
          uid,
          id: order.id,
          revision: order.revision,
          approved: true,
        });
        if (result.url) {
          if (order.state === "draft") stage("checkout_start");
          location.assign(result.url);
        } else
          warn(
            "Die Bestätigung steht noch aus. Bitte aktualisieren Sie den Status später.",
          );
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : "Bitte erneut versuchen.");
    } finally {
      wait(false);
    }
  }
  const paid = order?.state === "paid",
    locked = order?.state === "checkout";
  return (
    <div
      data-clarity-mask="true"
      className="nach-sell bg-[#f3f5ef] min-h-screen px-3 pt-24 pb-16 text-[#19372b]"
    >
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between text-sm mb-3">
          <strong>Unternehmen verkaufen</strong>
          <span>
            {step <= 4
              ? (step === 4 ? 3 : step + 1) + " / 3"
              : resume >= 0
                ? "Privat speichern"
                : "Inserat geprüft"}
          </span>
        </div>
        <div className="flex gap-1 mb-5">
          {[0, 1, 4].map((v) => (
            <div
              key={v}
              className={
                "h-1 flex-1 rounded " +
                (step >= v ? "bg-[#326545]" : "bg-[#d3dfd4]")
              }
            />
          ))}
        </div>
        <form
          autoComplete="off"
          className="bg-white rounded-2xl shadow-sm p-5 sm:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void submit(e.currentTarget);
          }}
        >
          <h1
            tabIndex={-1}
            ref={heading}
            className="scroll-mt-24 text-2xl sm:text-3xl font-semibold tracking-tight mb-5 outline-none"
          >
            {paid ? "Zahlung bestätigt" : titles[step]}
          </h1>
          {order?.retry_needed && step === 4 && (
            <p role="status" className="mb-5">
              Zahlung fehlgeschlagen oder Sitzung abgelaufen. Ihr Entwurf bleibt
              privat. Bitte prüfen Sie ihn vor dem nächsten Versuch erneut.
            </p>
          )}
          <fieldset disabled={busy} className="space-y-4 min-w-0">
            {paid ? (
              <>
                <p>
                  Den aktuellen Veröffentlichungsstatus sehen Sie im{" "}
                  <a className={link} href="/dashboard">
                    Dashboard
                  </a>
                  .
                </p>
                <button
                  type="button"
                  className={button}
                  onClick={() => {
                    store(undefined);
                    set(blank);
                    picture(undefined);
                    approve(false);
                    rate(null);
                    suggestion.current = "";
                    go(0);
                  }}
                >
                  Neues Inserat
                </button>
              </>
            ) : (
              <>
                {step === 0 && (
                  <>
                    <p>
                      Entwurf kostenlos · Veröffentlichung kostenpflichtig.{" "}
                      <a
                        href="/pricing"
                        className={link}
                        target="_blank"
                        rel="noopener"
                      >
                        Preise
                      </a>
                    </p>
                    <fieldset>
                      <legend className="font-semibold">Übergabe planen</legend>
                      <div className="flex gap-3 mt-2">
                        {["Verkauf", "Nachfolge"].map((v) => (
                          <label key={v} className="flex gap-2 items-center">
                            <input
                              type="radio"
                              name="intent"
                              checked={v === intent}
                              onChange={() => choose(v)}
                            />
                            {v}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {select("category", "Branche", CATEGORIES)}
                    {select(
                      "region",
                      "Bundesland oder Kanton",
                      Object.values(REGIONS_BY_COUNTRY).flat(),
                    )}
                  </>
                )}
                {step === 1 && (
                  <>
                    {input("title", "Öffentlicher Titel")}
                    <label className="block font-semibold">
                      Kurzbeschreibung · öffentlich
                      <span className="block font-normal text-sm">
                        Mindestens 30 Zeichen. Keine Namen, Adressen oder
                        Kontaktdaten.
                      </span>
                      <textarea
                        className={field}
                        rows={3}
                        maxLength={1500}
                        value={d.description}
                        onChange={(e) => update("description", e.target.value)}
                        placeholder="Was macht den Betrieb aus? Was soll bleiben?"
                      />
                    </label>
                    <details className="space-y-4">
                      <summary className="cursor-pointer font-semibold">
                        Zahlen und Übergabe · optional
                      </summary>
                      {input(
                        "price",
                        "Wunschpreis für den Betrieb in € · öffentlich",
                        true,
                      )}
                      <p>
                        Leer lassen für „auf Anfrage“. Eine Schätzung wird nicht
                        übernommen.
                      </p>
                      {input("employees", "Beschäftigte · öffentlich", true)}
                      {input("revenue", "Jahresumsatz in € · privat", true)}
                      {select("handover", "Übergabe · öffentlich", transitions)}
                    </details>
                    {localPhoto && (
                      <details open={!!photo}>
                        <summary className="cursor-pointer font-semibold">
                          Foto · optional{photo ? " (lokal)" : ""}
                        </summary>
                        <LocalPhoto value={photo} change={picture} />
                      </details>
                    )}
                  </>
                )}
                {step === 4 && (
                  <>
                    <Preview data={d} />
                    {photo && (
                      <LocalPhoto
                        value={photo}
                        draft={order && !dirty ? order : undefined}
                      />
                    )}
                    <p>
                      Diese Angaben werden öffentlich. Auch ohne Namen kann Ihr
                      Betrieb erkennbar sein. Privat bleiben Ihr Konto, die
                      E-Mail-Adresse und der separat eingegebene Umsatz. Prüfen
                      Sie auch den Freitext.
                    </p>
                    <label className="flex gap-3">
                      <input
                        type="checkbox"
                        className="w-5 h-5 shrink-0 accent-green-900"
                        checked={ok}
                        onChange={(e) => approve(e.target.checked)}
                      />
                      Ich habe die Angaben geprüft und gebe diese Vorschau zur
                      Veröffentlichung nach Zahlung frei.
                    </label>
                  </>
                )}
                {step === 5 && (
                  <>
                    {uid ? (
                      <p>
                        Sie sind angemeldet. Der Entwurf wird privat in Ihrem
                        Konto gespeichert.
                      </p>
                    ) : (
                      <>
                        <p>
                          Melden Sie sich zum Speichern an.{" "}
                          <a
                            target="_blank"
                            rel="noopener"
                            href="/register"
                            className={link}
                          >
                            Konto erstellen
                          </a>{" "}
                          öffnet einen neuen Tab. Bestätigen Sie Ihre E-Mail und
                          kehren Sie hierher zurück.
                        </p>
                        <label className="block">
                          E-Mail
                          <input
                            type="email"
                            name="email"
                            autoComplete="username"
                            className={field}
                          />
                        </label>
                        <label className="block">
                          Passwort
                          <input
                            type="password"
                            name="password"
                            autoComplete="current-password"
                            className={field}
                          />
                        </label>
                        <p>
                          Schon im anderen Tab angemeldet? Lassen Sie die Felder
                          leer.
                        </p>
                      </>
                    )}
                  </>
                )}
                {step === 6 && (
                  <>
                    <Preview data={d} />
                    <p className="font-bold text-lg">
                      {quote
                        ? "1 Inserat · einmalig " +
                          euro.format(quote / 100) +
                          " (Test)"
                        : "Endpreis und Umsatzsteuer noch offen · Kasse gesperrt"}
                    </p>
                    <p>
                      Ein öffentliches Inserat für bis zu 365 Tage nach
                      bestätigter Zahlung. Kein Abo, keine Verkaufsprovision.
                      Testbetrag ohne echten Kauf. Die AGB nennen zusätzlich
                      Umsatzsteuer. Der verbindliche Endpreis ist noch offen.
                    </p>
                    {locked && (
                      <>
                        <p>
                          Zahlung ausstehend. Ihr Inserat ist noch nicht
                          öffentlich. Bei Abbruch können Sie dieselbe Kasse
                          erneut öffnen. Nach Ablauf ist der Entwurf wieder
                          bearbeitbar.
                        </p>
                        <a className={link} href="/sell">
                          Status aktualisieren
                        </a>
                      </>
                    )}
                  </>
                )}
                {error && (
                  <p role="alert" className="text-red-800">
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap gap-3 justify-between items-center">
                  {step > 0 && !locked && (
                    <button
                      type="button"
                      className={link}
                      onClick={() => {
                        warn("");
                        go(
                          step === 5 && resume >= 0
                            ? resume
                            : step === 6
                              ? 4
                              : step === 4
                                ? 1
                                : step - 1,
                        );
                        saveFrom(-1);
                      }}
                    >
                      {step === 4 ? "Bearbeiten" : "Zurück"}
                    </button>
                  )}
                  <button
                    type="submit"
                    className={button}
                    disabled={step === 6 && !quote}
                  >
                    {step === 6
                      ? locked
                        ? "Kasse erneut öffnen"
                        : "Zur Kasse"
                      : step === 5
                        ? resume >= 0
                          ? "Privat speichern"
                          : "Speichern und zur Abrechnung"
                        : step === 4
                          ? "Weiter zur Abrechnung"
                          : step === 1
                            ? "Zur Vorschau"
                            : "Weiter"}
                  </button>
                </div>
                {step < 5 && (
                  <>
                    <button
                      type="button"
                      className={link}
                      onClick={() => {
                        warn("");
                        saveFrom(step);
                        go(5);
                      }}
                    >
                      Entwurf speichern
                    </button>
                    <p className="text-sm">
                      {order && !dirty
                        ? "Privat gespeichert. Sie können hier später fortfahren."
                        : "Ungespeicherte Eingaben bleiben nur bis zum Verlassen oder Neuladen dieser Seite erhalten."}
                    </p>
                  </>
                )}
              </>
            )}
          </fieldset>
        </form>
      </div>
    </div>
  );
}
