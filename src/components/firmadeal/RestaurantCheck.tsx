"use client";

import { useState } from "react";
import { leaseImpact } from "@/lib/restaurant-lease";
import { printWorksheet } from "./printWorksheet";
import styles from "./RestaurantCheck.module.css";

const format = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format;
const initial = { current: "3000", proposed: "3500", earnings: "70000" };
const questions = [
  "Sind dieselben Räume, Außenflächen und Geräte enthalten?",
  "Sind Nebenkosten und Umsatzsteuer in beiden Angeboten gleich behandelt?",
  "Ab wann gilt der neue Betrag? Gibt es Staffelungen, Indexierung oder eine Umsatzpacht?",
  "Wer trägt die Kosten für Wartung und Ersatz der Küchengeräte?",
];

export default function RestaurantCheck() {
  const [values, setValues] = useState(initial);
  const result = leaseImpact(values.current, values.proposed, values.earnings);
  function field(key: keyof typeof initial, label: string) {
    const signed = key === "earnings";
    return <label>{label} (€)
      <input type="number" step={1} required min={signed ? -99999999 : 0} max={signed ? 99999999 : 9999999}
        value={values[key]} onChange={event => setValues({...values, [key]:event.target.value})}/>
    </label>;
  }
  return <section id="pacht-check" className={styles.sheet} aria-labelledby="pacht-titel" data-clarity-mask="true">
    <h2 id="pacht-titel">Was bleibt, wenn sich die Pacht ändert?</h2>
    <p>Vergleichen Sie die heutige Monatspacht mit dem Angebot für die Übernahme. Alle anderen Einnahmen und Kosten bleiben gleich.</p>
    <div className={styles.grid}>
      <div className={styles.fields}>
        {field("current", "Heutige Pacht pro Monat")}
        {field("proposed", "Neue Pacht pro Monat")}
        {field("earnings", "Jahresergebnis vor Steuern nach heutiger Pacht")}
        <div className={styles.row}>
          <small>{values.current === initial.current && values.proposed === initial.proposed && values.earnings === initial.earnings ? "Beispielzahlen" : "Eigene Angaben"}</small>
          <button type="button" className="fd-text-link" onClick={() => setValues(initial)}>Beispiel laden</button>
        </div>
      </div>
      <div className={styles.report} aria-live="polite" aria-atomic="true">
        <h3>Neues Jahresergebnis vor Steuern</h3>
        {result ? <>
          <strong>{format(result.earnings)}</strong>
          <span>{result.delta === 0 ? "Bei gleicher Pacht bleibt das Ergebnis unverändert." :
            format(Math.abs(result.delta) / 12) + (result.delta < 0 ? " mehr" : " weniger") + " Pacht im Monat bedeuten " +
            format(Math.abs(result.delta)) + (result.delta < 0 ? " weniger" : " mehr") + " Ergebnis im Jahr."}</span>
          <dl>
            <div className={styles.row}><dt>Pacht bisher pro Jahr</dt><dd>{format(result.before)}</dd></div>
            <div className={styles.row}><dt>Pacht künftig pro Jahr</dt><dd>{format(result.after)}</dd></div>
          </dl>
        </> : <span>Bitte ganze Euro eingeben. Die Pacht darf nicht negativ sein. Maximal sieben Stellen für die Pacht und acht für das Ergebnis.</span>}
        <small>Bisheriges Jahresergebnis + 12 × (heutige Monatspacht − neue Monatspacht). Das Modell setzt zwölf Monate feste Pacht voraus und berechnet keinen Kaufpreis.</small>
      </div>
    </div>
    <h3>Fragen für das Gespräch mit dem Verpächter</h3>
    {questions.map(question => <label key={question} className={styles.question}><input type="checkbox"/>{question}</label>)}
    <button className="fd-button fd-button-outline" type="button" disabled={!result} onClick={printWorksheet}>Arbeitsblatt drucken</button>
  </section>;
}
