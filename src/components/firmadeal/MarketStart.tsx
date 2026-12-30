"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator, SlidersHorizontal } from "lucide-react";
import { BRANCHEN } from "@/app/unternehmenswert/pseoData";
import { categoryBySlug, prepareCategory } from "@/lib/sellerHandoff";
import { sectors } from "@/lib/firmadeal-taxonomy";
import { useRouter } from "next/navigation";

const formatter = new Intl.NumberFormat("de-DE");
const euro = (n: number) => formatter.format(Math.round(n)) + " €";
const midpoint = ([low, high]: number[]) => (low + high) / 2;
const fill = (n: number, min: number, max: number) => ({
  background:
    "linear-gradient(to right, var(--fd-forest) " +
    (100 * (n - min)) / (max - min) +
    "%, #dfebe5 0)",
});

export function MarketEstimate() {
  const [sector, setSector] = useState(
    BRANCHEN.find((b) => b.slug === "elektro-handwerk") ?? BRANCHEN[0],
  );
  const [earnings, setEarnings] = useState("120.000");
  const [factor, setFactor] = useState(midpoint(sector.m));
  const [edited, setEdited] = useState(false);
  const [low, high] = sector.m;
  const parsed = earnings.trim().replace(/,00$/, "");
  const amount = /^(?:\d+|\d{1,3}(?:[. ]\d{3})+)$/.test(parsed)
    ? Number(parsed.replace(/[. ]/g, ""))
    : 0;
  const valid = amount > 0 && amount <= 1_000_000_000;
  function edit(value: string) {
    setEdited(true);
    setEarnings(value);
  }
  return (
    <section
      className="fm-estimate"
      data-clarity-mask="true"
      aria-label="Unternehmenswert berechnen"
    >
      <div className="fm-est-top">
        <h2>
          <Calculator size={19} aria-hidden /> Firmenwert
        </h2>
        <select
          aria-label="Branche"
          value={sector.slug}
          onChange={(event) => {
            const next = BRANCHEN.find((b) => b.slug === event.target.value);
            if (next) {
              setSector(next);
              setEdited(true);
              setFactor(midpoint(next.m));
            }
          }}
        >
          {BRANCHEN.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.slug === "elektro-handwerk" ? "Elektro & SHK" : b.label}
            </option>
          ))}
        </select>
      </div>
      <output
        aria-live="polite"
        className={amount * factor >= 10000000 ? "fm-big" : undefined}
      >
        {valid ? euro(amount * factor) : "–"}{" "}
        <small>{edited ? "Schätzung" : "Beispiel"}</small>
      </output>
      <div className="fm-pair">
        <label htmlFor="fm-profit">EBITDA pro Jahr</label>
        <span>
          <input
            id="fm-profit"
            inputMode="numeric"
            autoComplete="off"
            maxLength={14}
            value={earnings}
            onChange={(e) => edit(e.target.value)}
            onBlur={() => {
              if (valid) setEarnings(formatter.format(amount));
            }}
            aria-invalid={!valid}
            aria-describedby={valid ? undefined : "fm-error"}
          />{" "}
          €
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="500000"
        step="1000"
        aria-label="EBITDA anpassen"
        value={Math.min(amount, 500000)}
        aria-valuetext={euro(amount)}
        onChange={(e) => edit(formatter.format(Number(e.target.value)))}
        style={fill(Math.min(amount, 500000), 0, 500000)}
      />
      <details className="fm-definition"><summary>Was ist EBITDA?</summary><p>EBITDA ist das Betriebsergebnis vor Zinsen, Steuern und Abschreibungen. Verwenden Sie den Wert für ein ganzes Geschäftsjahr.</p></details>
      {!valid && (
        <p id="fm-error" role="alert">
          Bitte 1 bis 1.000.000.000 € eingeben.
        </p>
      )}
      <div className="fm-pair">
        <label htmlFor="fm-factor">Branchenfaktor</label>
        <b>{formatter.format(factor)} ×</b>
      </div>
      <input
        type="range"
        id="fm-factor"
        min={low}
        max={high}
        step=".05"
        value={factor}
        style={fill(factor, low, high)}
        aria-valuetext={formatter.format(factor) + "-fach"}
        onChange={(e) => {
          setEdited(true);
          setFactor(Number(e.target.value));
        }}
      />
      <div className="fm-est-foot">
        <Link href="/unternehmenswert/szenario">Genauer berechnen</Link>
        <Link
          href="/sell"
          onNavigate={() =>
            prepareCategory(edited ? categoryBySlug[sector.slug] : undefined)
          }
        >
          {edited ? "Mit Branche starten" : "Inserat erstellen"}{" "}
          <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function MarketFilter() {
  const router = useRouter();
  return (
    <label className="fm-filter">
      <SlidersHorizontal size={16} aria-hidden />
      <select
        aria-label="Inserate nach Branche"
        value=""
        onChange={(event) =>
          router.push(
            "/listings?" + new URLSearchParams({ sector: event.target.value }),
          )
        }
      >
        <option value="" disabled>
          Alle Branchen
        </option>
        {sectors.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </label>
  );
}
