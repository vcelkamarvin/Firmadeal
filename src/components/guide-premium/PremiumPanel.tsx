"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Tool, Market } from "./server";
import s from "./premium.module.css";

type Order = { nonce: string; receipt: string };
type Action = "open" | "check" | "calculate" | "model";
const emptyInputs = (tool: Tool) => Object.fromEntries(tool.fields.map(f => [f.id, String(f.value)]));

export default function PremiumPanel({ market, nonce, receipt }: Order & { market: Market }) {
  const us = market === "us" || market === "buyer-us";
  const [tool, setTool] = useState<Tool | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [phase, setPhase] = useState<"loading" | "ready" | "locked">("loading");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const generation = useRef(0);
  const granted = useRef(false);
  const checking = useRef(false);

  const request = useCallback((action: Action, values?: Record<string, number>) =>
    fetch("/api/guide-premium", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      referrerPolicy: "no-referrer",
      body: JSON.stringify({ market, nonce, receipt, action, values }),
      signal: AbortSignal.timeout(18000),
    }), [market, nonce, receipt]);

  const lock = useCallback(() => {
    generation.current++;
    granted.current = false;
    checking.current = false;
    setTool(null);
    setInputs({});
    setChecked({});
    setDirty(false);
    setInvalid(false);
    setBusy(false);
    setPhase("locked");
  }, []);

  const open = useCallback(async () => {
    const id = ++generation.current;
    granted.current = false;
    checking.current = false;
    setPhase("loading");
    try {
      const r = await request("open");
      if (!r.ok) throw Error("Access denied");
      const content: Tool = await r.json();
      if (id !== generation.current) return;
      setTool(content);
      setInputs(emptyInputs(content));
      setChecked({});
      setDirty(false);
      setInvalid(false);
      setBusy(false);
      granted.current = true;
      setPhase("ready");
    } catch {
      if (id === generation.current) lock();
    }
  }, [request, lock]);

  useEffect(() => {
    void open();
    // Revocation also removes displayed content; a file already downloaded cannot be recalled.
    const recheck = async () => {
      if (!granted.current || checking.current) return;
      checking.current = true;
      const id = generation.current;
      try {
        const r = await request("check");
        if (!r.ok) throw Error("Access denied");
        if (id === generation.current) checking.current = false;
      } catch {
        if (id === generation.current) lock();
      }
    };
    const interval = window.setInterval(() => { void recheck(); }, 30_000);
    const visible = () => { if (!document.hidden) void recheck(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", visible);
    return () => {
      generation.current++;
      granted.current = false;
      checking.current = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", visible);
    };
  }, [open, request, lock]);

  async function run(action: "calculate" | "model") {
    if (!tool || busy || !granted.current) return;
    const values: Record<string, number> = {};
    for (const f of tool.fields) {
      const raw = inputs[f.id]?.trim();
      const n = raw ? Number(raw) : NaN;
      if (!Number.isFinite(n) || n < f.min || n > f.max || (f.unit === "months" && !Number.isInteger(n))) {
        setInvalid(true);
        return;
      }
      values[f.id] = n;
    }
    const id = generation.current;
    setBusy(true);
    setInvalid(false);
    try {
      const r = await request(action, values);
      if (id !== generation.current) return;
      if (r.status === 422) { setInvalid(true); return; }
      if (!r.ok) throw Error("Access denied");
      if (action === "calculate") {
        const result: Tool = await r.json();
        if (id !== generation.current) return;
        setTool(result);
        setDirty(false);
      } else {
        const file = await r.blob();
        if (id !== generation.current) return;
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = "guide-model-" + market + ".xlsx";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      if (id === generation.current) lock();
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }
  if (phase === "loading") return <section className={s.panel} aria-live="polite">
    <p>{us ? "Checking bonus access…" : "Bonuszugang wird geprüft …"}</p>
  </section>;
  if (phase === "locked" || !tool) return <section className={s.panel} aria-live="polite">
    <p role="alert">{us ? "Bonus access is not confirmed or has been revoked. Check your payment status." : "Der Bonuszugang ist nicht bestätigt oder wurde widerrufen. Bitte prüfen Sie den Zahlungsstatus."}</p>
    <button className={s.secondary} type="button" onClick={open}>{us ? "Check access again" : "Zugang erneut prüfen"}</button>
  </section>;

  const money = new Intl.NumberFormat(us ? "en-US" : "de-DE", { style: "currency", currency: tool.currency });
  return (
    <section className={s.panel} data-clarity-mask="true" aria-label={us ? "Premium tools" : "Premium-Werkzeuge"}>
      <h2>{tool.title}</h2>
      <p className={s.muted}>{tool.explanation}</p>
      <p className={s.sample}>{us ? "Fictional example · edit the values to compare your scenarios" : "Fiktives Beispiel · Werte ändern und Szenarien vergleichen"}</p>
      <form className={s.form} onSubmit={e => { e.preventDefault(); void run("calculate"); }}>
        <div className={s.inputs}>
          {tool.fields.map(f =>
            <label key={f.id}>{f.label}
              <span className={s.inputWrap}>
                <input type="number" inputMode={f.unit === "months" ? "numeric" : "decimal"} value={inputs[f.id] ?? ""}
                  min={f.min} max={f.max} step={f.step} required disabled={busy}
                  onChange={e => {
                    const value = e.target.value;
                    setInputs(prev => ({ ...prev, [f.id]: value }));
                    setDirty(true);
                    setInvalid(false);
                  }}
                />
                <span>{f.unit === "money" ? tool.currency : f.unit === "percent" ? "%" : us ? "mo." : "Mon."}</span>
              </span>
            </label>
          )}
        </div>
        <div className={s.actions}>
          <button type="submit" className={s.primary} disabled={busy}>{busy ? (us ? "Checking…" : "Prüfung …") : us ? "Calculate" : "Berechnen"}</button>
          <button type="button" className={s.secondary} disabled={busy} onClick={() => void run("model")}>{us ? "Download editable Excel model (.xlsx)" : "Editierbares Excel-Modell laden (.xlsx)"}</button>
        </div>
      </form>
      {invalid && <p role="alert" className={s.error}>{us ? "Check the inputs. Deferred payments or equity cannot exceed the price; the selected payments cannot exceed the term." : "Eingaben prüfen: Spätere Zahlungen bzw. Eigenkapital dürfen den Kaufpreis nicht überschreiten; die gewählten Raten dürfen nicht über der Laufzeit liegen."}</p>}
      <div aria-live="polite">
        {dirty ? <p className={s.muted}>{us ? "Values changed. Calculate to update results." : "Werte geändert. Für aktuelle Ergebnisse neu berechnen."}</p> :
          <dl className={s.results}>
            {tool.outputs.map(o => <div key={o.id}><dt>{o.label}</dt><dd className={o.value < 0 ? s.negative : undefined}>{money.format(o.value)}</dd></div>)}
          </dl>}
      </div>
      <p className={s.muted}>{us ? "The Excel file uses your current inputs with editable formulas. Checkmarks are kept only while this panel is open." : "Die Excel-Datei enthält Ihre aktuellen Eingaben mit editierbaren Formeln. Häkchen bleiben nur erhalten, solange dieses Fenster geöffnet ist."}</p>
      <h3>{us ? "Negotiation checklist" : "Verhandlungscheckliste"}</h3>
      <p className={s.progress}>{Object.values(checked).filter(Boolean).length} / {tool.checklist.length} {us ? "completed" : "erledigt"}</p>
      <ul className={s.checklist}>{tool.checklist.map((item, i) =>
        <li key={i}><label><input type="checkbox" checked={!!checked[i]} onChange={e => { const done = e.target.checked; setChecked(prev => ({ ...prev, [i]: done })); }} /><span>{item}</span></label></li>
      )}</ul>
      <p className={s.disclaimer}>{tool.disclaimer}</p>
    </section>
  );
}
