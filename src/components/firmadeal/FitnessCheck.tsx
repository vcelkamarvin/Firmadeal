"use client";

import { useState } from "react";
import { printWorksheet } from "./printWorksheet";
import styles from "./FitnessCheck.module.css";

const example = { active: "800", fee: "39,90", lost: "40" };
const fields = [
  ["active", "Zahlende Mitglieder vor der Übergabe"],
  ["fee", "Ø Monatsbeitrag pro Mitglied (netto, €)"],
  ["lost", "Abgänge zum Stichtag"],
] as const;
const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const amount = (cents: number) => euro.format(cents / 100);
const count = /^\d{1,7}$/;

export default function FitnessCheck() {
  const [values, setValues] = useState(example);
  const active = Number(values.active);
  const lost = Number(values.lost);
  const cents = Math.round(Number(values.fee.replace(",", ".")) * 100);
  const errors = {
    active: (!count.test(values.active) || !active) && "Bitte eine positive ganze Zahl mit höchstens sieben Stellen eingeben.",
    fee: (!/^\d{1,5}([,.]\d{1,2})?$/.test(values.fee) || !cents) && "Bitte 0,01 bis 99.999,99 Euro ohne Tausenderpunkt eingeben.",
    lost: !count.test(values.lost) ? "Bitte eine ganze Zahl ab 0 mit höchstens sieben Stellen eingeben."
      : lost > active && "Es können höchstens so viele Mitglieder gehen, wie heute zahlen.",
  };
  const valid = !Object.values(errors).some(Boolean);
  const isExample = fields.every(([key]) => values[key] === example[key]);

  return (
    <section className={styles.check} id="mitglieder-check" aria-labelledby="mitglieder-titel" data-clarity-mask="true">
      <div>
        <p className="fd-kicker">Fitnessstudio · {isExample ? "Beispielrechnung" : "Ihre Angaben"}</p>
        <h2 id="mitglieder-titel">Welche Beitragseinnahmen bleiben nach der Übergabe?</h2>
        <p className={styles.intro}>Rechnen Sie durch, was passiert, wenn ein Teil der Mitglieder zum Stichtag geht. Zählen Sie nur zahlende Mitglieder. Beitragsfreie Pausen bleiben außen vor.</p>
        <div className={styles.fields}>
          {fields.map(([key, label]) => (
            <div key={key}>
              <label htmlFor={`studio-${key}`}>{label}</label>
              <input id={`studio-${key}`} type="text" inputMode={key === "fee" ? "decimal" : "numeric"}
                autoComplete="off" required value={values[key]} aria-invalid={Boolean(errors[key])}
                aria-describedby={errors[key] ? `studio-${key}-error` : undefined}
                onChange={event => setValues({ ...values, [key]: event.target.value })} />
              {errors[key] && <span className={styles.error} id={`studio-${key}-error`}>{errors[key]}</span>}
            </div>
          ))}
        </div>
        <div className="fd-actions fd-print-hide">
          <button type="button" className="fd-button" onClick={printWorksheet} disabled={!valid}>Arbeitsblatt drucken</button>
          <button type="button" className="fd-button fd-button-outline" onClick={() => setValues(example)}>Beispiel laden</button>
        </div>
      </div>
      <div className={styles.summary}>
        <div role="status" aria-atomic="true">
          {valid ? <>
            Beiträge pro Monat nach der Übergabe
            <strong>{amount((active - lost) * cents)}</strong>
            <dl>
              <div><dt>Verbleibende Mitglieder</dt><dd>{(active - lost).toLocaleString("de-DE")}</dd></div>
              <div><dt>Beiträge bisher pro Monat</dt><dd>{amount(active * cents)}</dd></div>
              <div><dt>Ausfall pro Monat</dt><dd>{amount(lost * cents)}</dd></div>
              <div><dt>Ausfall in zwölf Monaten</dt><dd>{amount(lost * cents * 12)}</dd></div>
            </dl>
          </> : "Bitte korrigieren Sie die markierten Angaben für die Berechnung."}
        </div>
        <p>Verbleibende Mitglieder × durchschnittlicher Nettobeitrag. Die Rechnung unterstellt zwölf Monate mit gleichem Bestand und Beitrag. Kosten und Zusatzumsätze fehlen. Ein Kaufpreis lässt sich daraus allein nicht ableiten.</p>
      </div>
    </section>
  );
}
