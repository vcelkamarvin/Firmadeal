"use client";

import { useState } from "react";
import { printWorksheet } from "./printWorksheet";
import styles from "./PhysioCheck.module.css";

const fields = [
  { label: "Praxis heute", hint: "Alle Behandlungsstunden einschließlich Ihrer eigenen.", example: "120" },
  { label: "Davon entfallen", hint: "Stunden, die Sie oder andere Teammitglieder abgeben.", example: "30" },
  { label: "Neu abgedeckt", hint: "Nur zusätzliche Stunden durch Nachfolge oder Team.", example: "18" },
];

const tasks = [
  "Dienstplan mit der Nachfolge abgleichen und offene Zeiten besprechen.",
  "Für jede Therapieform klären, wer die passende Qualifikation mitbringt.",
  "Zeiten für Einarbeitung, Praxisleitung und Abrechnung reservieren.",
  "Termin für die Übergabe von Räumen, Geräten und Software vereinbaren.",
];

const format = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const examples = fields.map(field => field.example);

export default function PhysioCheck() {
  const [values, setValues] = useState(examples);
  const [done, setDone] = useState(tasks.map(() => false));
  const [total, leaving, added] = values.map(Number);
  const invalid = values.map(value => !value || Number(value) < 0 || !Number.isSafeInteger(Number(value) * 4));
  const error = invalid.some(Boolean) ? "Bitte füllen Sie alle Felder aus. Nutzen Sie Viertelstunden ab 0, zum Beispiel 12,25."
    : leaving > total ? "Es können höchstens so viele Stunden entfallen, wie die Praxis heute anbietet."
    : "";
  const delta = added - leaving;
  const unit = Math.abs(delta) === 1 ? "Stunde" : "Stunden";
  const isExample = values.every((value, i) => value === examples[i]);

  return (
    <section data-clarity-mask="true" className={styles.sheet} id="praxis-check" aria-labelledby="praxis-title">
      <div className={styles.header}>
        <h2 id="praxis-title">Wie viele Behandlungsstunden bleiben nach der Praxisübergabe?</h2>
        <span className="fd-tag">{isExample ? "Beispielzahlen" : "Eigene Angaben"}</span>
      </div>
      <p>Vergleichen Sie eine typische Woche vor und nach dem Wechsel. Zählen Sie nur die Zeit für Behandlungen, ohne Verwaltung und Pausen. Geben Sie keine Patientendaten ein.</p>
      <div className={styles.grid}>
        <div>
          <div className={styles.inputs}>
            {fields.map(({ label, hint }, index) => (
              <label key={label}>
                {label} (Std.)
                <input type="number" inputMode="decimal" min="0" step="0.25" required
                  value={values[index]} aria-invalid={invalid[index] || (index === 1 && leaving > total)}
                  aria-describedby={error ? "praxis-error" : undefined}
                  onChange={event => {
                    const value = event.currentTarget.value;
                    setValues(current => current.map((item, i) => index === i ? value : item));
                  }} />
                <small>{hint}</small>
              </label>
            ))}
          </div>
          <div className={styles.result} role="status" aria-atomic="true">
            {error ? <strong id="praxis-error">{error}</strong> : (
              <>
                <strong>{format.format(total - leaving + added)} Std. pro Woche nach der Übergabe</strong>
                <span>{delta === 0 ? "Die Zahl der Behandlungsstunden bleibt gleich." :
                  `${format.format(Math.abs(delta))} ${unit} ${delta < 0 ? "weniger" : "mehr"} als heute.`}</span>
                <small>Bisherige Stunden − entfallende Stunden + neue Stunden. Das Ergebnis beschreibt die Kapazität bei unveränderten übrigen Zeiten.</small>
              </>
            )}
          </div>
        </div>
        <fieldset className={styles.tasks}>
          <legend>Übergabegespräch</legend>
          {tasks.map((task, index) => (
            <label key={task}>
              <input type="checkbox" checked={done[index]}
                onChange={() => setDone(current => current.map((item, i) => index === i ? !item : item))} />
              {task}
            </label>
          ))}
          <span role="status">{done.filter(Boolean).length} von {tasks.length} Punkten geklärt</span>
        </fieldset>
      </div>
      <div className={styles.footer}>
        <small>Firmadeal · Arbeitsblatt zur Praxisübergabe<br />
          Weitere Hinweise geben der <a href="https://www.ifk.de/sites/default/files/redaktion/anhaenge/physio-NEXT_Info-Paket_komplett_Stand-21-01-2026.pdf#page=14">IFK-Leitfaden (PDF)</a> und{" "}
          <a href="https://www.bodymedia.de/themen/verkauf/tipps-zur-bestimmung-des-korrekten-physiopraxiswerts/">BODYMEDIA zum Praxiswert</a>.
        </small>
        <div className="fd-actions fd-print-hide">
          <button type="button" className="fd-button fd-button-outline" onClick={() => setValues(examples)}>Beispielzahlen laden</button>
          <button type="button" className="fd-button" onClick={printWorksheet}>Arbeitsblatt drucken</button>
        </div>
      </div>
    </section>
  );
}
