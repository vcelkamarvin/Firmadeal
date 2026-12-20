"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";
import { BRANCHEN, REGIONEN, getBranche } from "./pseoData";
import { categoryBySlug, prepareCategory } from "@/lib/sellerHandoff";
import { euros, rounded } from "@/lib/estimate";
import { stage } from "@/lib/sale";

type Props = {
  initialBranche?: string;
  initialRegion?: string;
  hideHero?: boolean;
  compact?: boolean;
};
export default function Rechner({
  initialBranche,
  initialRegion,
  hideHero,
  compact,
}: Props) {
  const [slug, choose] = useState(
    BRANCHEN.find((b) => b.calc === initialBranche)?.slug ?? "",
  );
  const [input, enter] = useState(""),
    [at, setDate] = useState(""),
    [consent, set] = useState(false),
    [error, warn] = useState("");
  const [dependent, depend] = useState("");
  const started = useRef(false);
  const sector = getBranche(slug),
    amount = euros(input),
    region = REGIONEN.find((r) => r.name === initialRegion);
  const base = (amount ?? 0) * (region?.f ?? 1);
  function change() {
    if (!started.current) {
      stage("estimate_start");
      started.current = true;
    }
    setDate("");
    warn("");
    set(false);
  }
  const Heading = compact || hideHero ? "h2" : "h1";
  const panel = (
    <div className="nach-calc" data-clarity-mask="true">
      <div className="nach-row split">
        <span className="nach-label">Kostenlose Bewertung</span>
        <Calculator size={23} />
      </div>
      <Heading>Was ist Ihr Betrieb wert?</Heading>
      <p>Ohne E-Mail oder Anmeldung.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!sector)
            return warn(
              slug
                ? "Für diese Branche liegt kein Faktor vor. Eine individuelle Bewertung ist sinnvoll."
                : "Bitte wählen Sie eine Branche.",
            );
          if (!amount)
            return warn(
              /^-|^0+(,00)?$/.test(input.trim())
                ? "Bei null oder Verlust ist diese Methode ungeeignet."
                : "Geben Sie ein positives EBITDA in ganzen Euro bis 999.999.999.999 ein.",
            );
          stage("estimate_complete");
          setDate(new Date().toLocaleDateString("de-DE"));
          warn("");
        }}
      >
        <label htmlFor="sector">Branche</label>
        <select
          id="sector"
          value={slug}
          onChange={(e) => {
            change();
            choose(e.target.value);
          }}
        >
          <option value="">Branche auswählen</option>
          {BRANCHEN.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.calc}
            </option>
          ))}
          <option value="other">Andere Branche</option>
        </select>
        <label htmlFor="earnings">Bereinigtes EBITDA pro Jahr (€)</label>
        <input
          id="earnings"
          type="text"
          autoComplete="off"
          inputMode="decimal"
          placeholder="z. B. 120.000"
          value={input}
          maxLength={24}
          aria-describedby="nach-help estimate"
          onChange={(e) => {
            change();
            enter(e.target.value);
          }}
        />
        <details id="nach-help">
          <summary>Was zählt zum EBITDA?</summary>
          <p>
            Das Ergebnis vor Zinsen, Steuern und Abschreibungen. Ziehen Sie
            einmalige Erträge ab und rechnen Sie einmalige Kosten wieder hinzu.
            Vergleichen Sie typische Geschäftsjahre.
          </p>
          <label htmlFor="depend">Läuft der Betrieb ohne Sie? (optional)</label>
          <select
            id="depend"
            value={dependent}
            onChange={(e) => depend(e.target.value)}
          >
            <option value="">Weiß ich nicht</option>
            <option>Ja</option>
            <option>Nur teilweise</option>
            <option>Nein</option>
          </select>
          <p>
            Nur zur Vorbereitung der Übergabe. Die Antwort bleibt auf dieser
            Seite und ändert die Berechnung nicht.
          </p>
          {dependent && (
            <p>
              {dependent === "Ja"
                ? "Halten Sie fest, wer heute welche Entscheidungen trifft."
                : "Planen Sie Zeit für die Übergabe von Schlüsselaufgaben und Kundenbeziehungen ein."}
            </p>
          )}
        </details>
        {!at && (
          <button className="nach-btn" type="submit">
            Unternehmenswert berechnen <ArrowRight size={18} />
          </button>
        )}
      </form>
      <div id="estimate" role="status" aria-atomic="true">
        {error && <p role="alert">{error}</p>}
        {at && sector && (
          <section>
            <strong>Grobe Wertspanne · {at}</strong>
            <h3>
              {rounded(base * sector.m[0])} – {rounded(base * sector.m[1])}
            </h3>
            <p>
              Bereinigtes EBITDA ×{" "}
              {sector.m.map((v) => v.toLocaleString("de-DE")).join(" bis ")}
              {region &&
                " × " +
                  region.f.toLocaleString("de-DE") +
                  " (" +
                  region.name +
                  ")"}
              . Gerundete Modellwerte von Firmadeal ohne geprüfte
              Verkaufspreise. Schulden, liquide Mittel und separate Immobilien
              bleiben außen vor. Kein garantierter Erlös.
            </p>
          </section>
        )}
      </div>
      {at && sector ? (
        <>
          <label className="nach-check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => set(e.target.checked)}
            />
            Nur Branche „{categoryBySlug[slug]}“ übernehmen. Den Wunschpreis
            lege ich selbst fest.
          </label>
          <Link
            className="nach-btn"
            href="/sell"
            onNavigate={() =>
              prepareCategory(consent ? categoryBySlug[slug] : undefined)
            }
          >
            Inserat vorbereiten <ArrowRight size={18} />
          </Link>
          <Link href="/kaufgesuche">Nachfolger finden →</Link>
        </>
      ) : (
        <Link href="/sell" onNavigate={() => prepareCategory()}>
          Ohne Bewertung zum Entwurf →
        </Link>
      )}
      <p className="nach-fee">
        Entwurf kostenlos ·{" "}
        <Link href="/pricing">Veröffentlichung kostenpflichtig</Link>
      </p>
    </div>
  );
  return compact ? (
    panel
  ) : (
    <div className="nach nach-eval">
      <div className="nach-wrap">
        <div className="nach-paper">{panel}</div>
        <div>
          <p className="nach-label">Methodik · Firmadeal</p>
          <h2>Wie wird der Unternehmenswert berechnet?</h2>
          <p>
            Wir multiplizieren das bereinigte Jahresergebnis vor Zinsen, Steuern
            und Abschreibungen mit zwei Branchenfaktoren.{" "}
            {region
              ? "Hier fließt zusätzlich der Modellfaktor für " +
                region.name +
                " ein."
              : "Auf dieser Seite gibt es keinen regionalen Zuschlag."}
          </p>
          <p>
            Die Spanne dient der Orientierung. Sie beruht auf internen Annahmen.
            Angebotspreise belegen keinen Verkauf. Investitionsbedarf,
            Kundenbindung und die Abhängigkeit vom Inhaber sollten Sie gesondert
            prüfen.
          </p>
          <p>
            Bei Verlusten oder fehlender Vergleichsbranche empfiehlt sich eine
            individuelle Bewertung durch Ihre Steuer- oder Unternehmensberatung.
          </p>
          <Link href="/blog">Zum Ratgeber →</Link>
        </div>
      </div>
    </div>
  );
}
