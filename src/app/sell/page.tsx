"use client";

import { useState, useEffect } from "react";
import { ChevronRight, Info } from "lucide-react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { WizardProvider, useWizard } from "@/context/WizardContext";
import { CATEGORIES, DACH_REGIONS, OperationType } from "@/lib/types";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

// ── Analytics ──────────────────────────────────────────────────────────────────

function trackStep(num: number, label?: string) {
  trackEvent(`wizard_step_${num}_complete`, label);
}

function trackEvent(name: string, label?: string) {
  const analytics = window as Window & {gtag?: (kind:string, event:string, fields:Record<string,string>) => void};
  analytics.gtag?.("event",name,{event_category:"wizard", ...(label ? {event_label:label} : {})});
}

// ── Valuation helpers ─────────────────────────────────────────────────────────

const EBITDA_MIDPOINTS: Record<string, number> = {
  "< 50k":      35_000,
  "50k–150k":  100_000,
  "150k–300k": 225_000,
  "300k–600k": 450_000,
  "600k–1M":   800_000,
  "> 1M":    1_500_000,
};

const REVENUE_MIDPOINTS: Record<string, number> = {
  "< 250k":    150_000,
  "250k–500k": 375_000,
  "500k–1M":   750_000,
  "1M–2,5M": 1_750_000,
  "2,5M–5M": 3_750_000,
  "> 5M":    7_000_000,
};

const EMPLOYEES_MIDPOINTS: Record<string, number> = {
  "1": 1, "2–5": 3, "6–15": 10, "16–50": 30, "51–200": 100, "> 200": 250,
};

// ── Google SVG ─────────────────────────────────────────────────────────────────

const GOOGLE_SVG = (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
    <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
    <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
    <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
  </svg>
);

// ── Step 0 — Auth gate ────────────────────────────────────────────────────────

// ── Progress bar — 5 steps ────────────────────────────────────────────────────

const STEP_LABELS = ["Grunddaten", "Finanzen", "Titel & Preis", "Prüfen", "Einreichen"];
const TOTAL_STEPS = 5;

function ProgressBar({ step }: { step: number }) {
  return (
    <div className="mb-8">
      <div style={{ height: "4px", background: "#e5e5e5", borderRadius: "2px", marginBottom: "10px" }}>
        <div style={{ height: "100%", width: `${(step / TOTAL_STEPS) * 100}%`, background: "#1a3329", borderRadius: "2px", transition: "width 0.4s ease" }} />
      </div>
      <div className="flex items-center justify-between">
        <p className="font-sans text-[13px] text-[var(--muted)]">
          Schritt {step} von {TOTAL_STEPS} — <span className="font-semibold text-[var(--ink)]">{STEP_LABELS[step - 1]}</span>
        </p>
        {step >= 4 && (
          <span className="font-sans text-[12px] font-semibold text-[var(--accent)]">
            noch {TOTAL_STEPS - step + 1} {TOTAL_STEPS - step + 1 === 1 ? "Schritt" : "Schritte"}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Persistent anonymity reassurance ─────────────────────────────────────────

function AnonBadge() {
  return (
    <div className="mt-8 flex items-center gap-2 text-[var(--muted)]">
      <span className="text-[16px]">🔒</span>
      <p className="font-sans text-[12px]">
        Der Firmenname ist optional. Bei öffentlichen Inseraten können Titel, Branche, Ort und Finanzangaben schon vor dem ersten Kontakt sichtbar sein.
      </p>
    </div>
  );
}

// ── Operation types ────────────────────────────────────────────────────────────

const OPERATION_TYPES: Array<{ value: OperationType; de: string; icon: string; sub: string }> = [
  { value: "vollstaendige_uebertragung", de: "Vollverkauf",                     icon: "🤝", sub: "Gesamtes Unternehmen" },
  { value: "unternehmensuebertragung",   de: "Verkauf ohne Immobilien",         icon: "🏢", sub: "Betrieb ohne Grundstück" },
  { value: "anteilsuebertragung",        de: "Teilverkauf / Investor gesucht",  icon: "📊", sub: "Anteile + Kapital" },
  { value: "unternehmensverpachtung",    de: "Betrieb verpachten",              icon: "🔑", sub: "Gesamten Betrieb verpachten" },
  { value: "gewerbeimmobilie",           de: "Immobilie verkaufen",             icon: "🏗️", sub: "Gewerbliche Immobilie" },
  { value: "immobilienvermietung",       de: "Gewerbefläche vermieten",         icon: "🏠", sub: "Büro, Laden, Lager" },
];

// ── Step 1 — Grunddaten ───────────────────────────────────────────────────────

function Step1() {
  const { data, updateData, setStep } = useWizard();
  const canProceed = !!data.category;

  return (
    <div>
      <h2 className="font-sans text-[26px] font-bold text-[var(--ink)] tracking-tight mb-1">Ihr Unternehmen</h2>
      <p className="font-sans text-[14px] text-[var(--muted)] mb-8">Entwurf kostenlos vorbereiten und ändern. Wenn möglich, speichern wir ihn in diesem Browser. Erst bei Zahlungsbestätigung im letzten Schritt kostet ein Inserat einmalig 87 € · Kein Abo · 0 % Provision</p>

      {/* Transaction type */}
      <div className="mb-7">
        <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-3">Art der Transaktion</label>
        <div className="wizard-op-grid grid grid-cols-2 md:grid-cols-3 gap-3">
          {OPERATION_TYPES.map((op) => (
            <button
              key={op.value}
              onClick={() => updateData({ type_of_operation: op.value })}
              className={`text-left p-4 rounded-xl border-2 transition-all ${data.type_of_operation === op.value ? "border-[var(--accent)] bg-[var(--accent-light)]" : "border-[var(--border)] bg-white hover:border-[var(--accent)] hover:bg-[var(--accent-light)]"}`}
            >
              <div className="text-2xl mb-2">{op.icon}</div>
              <div className="font-sans text-[13px] font-semibold text-[var(--ink)]">{op.de}</div>
              <div className="font-sans text-[11px] text-[var(--muted)] mt-0.5">{op.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Industry — required */}
      <div className="mb-5">
        <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-2">
          Branche <span className="text-red-400">*</span>
        </label>
        <select value={data.category} onChange={(e) => updateData({ category: e.target.value })} className="w-full border border-[var(--border)] rounded-lg font-sans bg-white outline-none" style={{ height: 52, fontSize: 16, padding: "0 16px", WebkitAppearance: "none", appearance: "none" }}>
          <option value="">Branche wählen…</option>
          {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
        </select>
      </div>

      {/* Location */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <div>
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-2">Stadt</label>
          <input type="text" value={data.city} onChange={(e) => updateData({ city: e.target.value })} placeholder="z.B. München" className="w-full px-4 py-3 border border-[var(--border)] rounded-lg font-sans outline-none focus:border-[var(--accent)]" style={{ fontSize: 16 }} />
        </div>
        <div>
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-2">Region</label>
          <select value={data.region} onChange={(e) => updateData({ region: e.target.value })} className="w-full border border-[var(--border)] rounded-lg font-sans bg-white outline-none" style={{ height: 52, fontSize: 16, padding: "0 16px", WebkitAppearance: "none", appearance: "none" }}>
            <option value="">Region wählen…</option>
            {DACH_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-2">Land</label>
          <select value={data.country} onChange={(e) => updateData({ country: e.target.value })} className="w-full border border-[var(--border)] rounded-lg font-sans bg-white outline-none" style={{ height: 52, fontSize: 16, padding: "0 16px", WebkitAppearance: "none", appearance: "none" }}>
            <option value="DE">🇩🇪 Deutschland</option>
            <option value="AT">🇦🇹 Österreich</option>
            <option value="CH">🇨🇭 Schweiz</option>
          </select>
        </div>
      </div>

      {/* Founded year + company name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div>
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-2">Gründungsjahr (optional)</label>
          <select value={data.founded_year} onChange={(e) => updateData({ founded_year: e.target.value })} className="w-full border border-[var(--border)] rounded-lg font-sans bg-white outline-none" style={{ height: 52, fontSize: 16, padding: "0 16px", WebkitAppearance: "none", appearance: "none" }}>
            <option value="">Jahr wählen…</option>
            {Array.from({ length: new Date().getFullYear() - 1899 }, (_, i) => new Date().getFullYear() - i).map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-2">Firmenname (optional)</label>
          <input type="text" value={data.company_name} onChange={(e) => updateData({ company_name: e.target.value })} placeholder="Muster GmbH" className="w-full px-4 py-3 border border-[var(--border)] rounded-lg font-sans outline-none focus:border-[var(--accent)]" style={{ fontSize: 16 }} />
        </div>
      </div>

      <div className="wizard-nav">
        <button onClick={() => { trackStep(1, "grunddaten"); setStep(2); }} disabled={!canProceed} className="wizard-nav-next flex items-center gap-2 bg-[var(--accent)] text-white font-sans font-semibold px-6 py-3 rounded-full hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
          Weiter <ChevronRight size={16} />
        </button>
      </div>
      <AnonBadge />
    </div>
  );
}

// ── Step 2 — Finanzen ─────────────────────────────────────────────────────────

const REVENUE_RANGES = ["< 250k", "250k–500k", "500k–1M", "1M–2,5M", "2,5M–5M", "> 5M"];
const EBITDA_RANGES  = ["< 50k", "50k–150k", "150k–300k", "300k–600k", "600k–1M", "> 1M"];
const EMPLOYEES_RANGES = ["1", "2–5", "6–15", "16–50", "51–200", "> 200"];
const REASON_CHIPS = ["Ruhestand / Nachfolge", "Neuausrichtung", "Gesundheitliche Gründe", "Kein Nachfolger", "Strategischer Verkauf", "Sonstiges"];

function RangeButtons({ options, value, onSelect }: { options: string[]; value: string; onSelect: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onSelect(opt)}
          style={{ minHeight: 48 }}
          className={`px-4 py-2 rounded-xl border-2 font-sans text-[14px] font-semibold transition-all ${value === opt ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[var(--accent-light)]"}`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function Tooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={() => setOpen(!open)} className="text-[var(--muted)] hover:text-[var(--accent)] transition-colors ml-1.5">
        <Info size={14} />
      </button>
      {open && (
        <span className="absolute left-6 top-0 z-20 bg-[var(--ink)] text-white font-sans text-[12px] rounded-lg px-3 py-2 w-56 shadow-xl" style={{ lineHeight: 1.5 }}>
          {text}
        </span>
      )}
    </span>
  );
}

function Step2() {
  const { data, updateData, setStep } = useWizard();
  const canProceed = !!data.revenue_range;

  return (
    <div>
      <h2 className="font-sans text-[26px] font-bold text-[var(--ink)] tracking-tight mb-1">Finanzen</h2>
      <p className="font-sans text-[14px] text-[var(--muted)] mb-8">Wählen Sie die passenden Bereiche für Ihr Inserat.</p>

      {/* Anon microcopy */}
      <div className="flex items-center gap-2 bg-[var(--accent-light)] border border-[var(--accent)]/20 rounded-xl px-4 py-3 mb-6">
        <span className="text-[16px]">🔒</span>
        <p className="font-sans text-[12px] text-[var(--accent)] font-medium">
          Für das Inserat wird pro Bereich ein Beispielbetrag gespeichert.
        </p>
      </div>

      {/* Revenue */}
      <div className="mb-7">
        <div className="flex items-center mb-3">
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide">
            Jahresumsatz <span className="text-red-400">*</span>
          </label>
          <Tooltip text="Gesamtumsatz vor Abzug aller Kosten (Bruttoumsatz). Grobe Angabe reicht." />
        </div>
        <RangeButtons
          options={REVENUE_RANGES}
          value={data.revenue_range}
          onSelect={(v) => updateData({ revenue_range: v, annual_revenue: String(REVENUE_MIDPOINTS[v] ?? "") })}
        />
      </div>

      {/* EBITDA */}
      <div className="mb-7">
        <div className="flex items-center mb-3">
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide">
            Jährliches EBITDA
          </label>
          <Tooltip text="Betriebsergebnis vor Zinsen, Steuern und Abschreibungen." />
        </div>
        <RangeButtons
          options={EBITDA_RANGES}
          value={data.ebitda_range}
          onSelect={(v) => updateData({ ebitda_range: v, ebitda: String(EBITDA_MIDPOINTS[v] ?? "") })}
        />
        <p className="font-sans text-[11px] text-[var(--muted)] mt-2">Optional · bei Unsicherheit frei lassen</p>
      </div>

      {/* Employees */}
      <div className="mb-7">
        <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-3">Mitarbeiter</label>
        <div className="flex flex-wrap gap-2">
          {EMPLOYEES_RANGES.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => updateData({ employees: String(EMPLOYEES_MIDPOINTS[opt] ?? opt) })}
              style={{ minHeight: 48 }}
              className={`px-5 py-2 rounded-xl border-2 font-sans text-[14px] font-semibold transition-all ${
                data.employees === String(EMPLOYEES_MIDPOINTS[opt] ?? opt)
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[var(--accent-light)]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Reason for sale */}
      <div className="mb-8">
        <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-3">Verkaufsgrund (optional)</label>
        <div className="flex flex-wrap gap-2">
          {REASON_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => updateData({ reason_for_sale: data.reason_for_sale === chip ? "" : chip })}
              style={{ minHeight: 44 }}
              className={`px-4 py-2 rounded-full border font-sans text-[13px] transition-all ${data.reason_for_sale === chip ? "bg-[var(--accent)] text-white border-[var(--accent)]" : "bg-white text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]"}`}
            >
              {data.reason_for_sale === chip && "✓ "}{chip}
            </button>
          ))}
        </div>
      </div>

      <div className="wizard-nav">
        <div className="flex items-center justify-between">
          <button onClick={() => setStep(1)} className="wizard-nav-back font-sans text-sm text-[var(--muted)] hover:text-[var(--ink)] transition-colors">← Zurück</button>
          <button onClick={() => { trackStep(2, "finanzen"); setStep(3); }} disabled={!canProceed} className="wizard-nav-next flex items-center gap-2 bg-[var(--accent)] text-white font-sans font-semibold px-6 py-3 rounded-full hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            Weiter <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <AnonBadge />
    </div>
  );
}

// ── Step 3 — Titel & Preis ────────────────────────────────────────────────────

const TITLE_CHIPS = [
  "Etabliertes Restaurant mit Biergarten — 15 Jahre",
  "E-Commerce-Shop mit 50k Besuchern/Monat",
  "Physiotherapiepraxis mit Kassenzulassung",
  "SaaS für KMU — 200 Kunden — Berlin",
  "Familiengeführte Bäckerei — 3 Filialen",
];

function Step3() {
  const { data, updateData, setStep } = useWizard();
  const canProceed = !!data.title;

  return (
    <div>
      <h2 className="font-sans text-[26px] font-bold text-[var(--ink)] tracking-tight mb-1">Titel & Kaufpreis</h2>
      <p className="font-sans text-[14px] text-[var(--muted)] mb-8">Wie soll Ihr Inserat heißen? Und welchen Preis stellen Sie vor?</p>

      {/* Title */}
      <div className="mb-7">
        <div className="flex items-center justify-between mb-2">
          <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide">
            Inseratstitel <span className="text-red-400">*</span>
          </label>
          <span className="font-mono text-[11px] text-[var(--muted)]">{data.title.length}/80</span>
        </div>
        <p className="font-sans text-[11px] text-[var(--muted)] mb-2">Struktur: <strong>Was</strong> — <strong>USP</strong> — <strong>Standort</strong></p>
        <input
          type="text"
          value={data.title}
          onChange={(e) => updateData({ title: e.target.value.slice(0, 80) })}
          placeholder="z.B. Etabliertes Restaurant mit Biergarten — 15 Jahre — München"
          className="w-full px-4 py-3 border border-[var(--border)] rounded-lg font-sans outline-none focus:border-[var(--accent)]"
          style={{ fontSize: 16 }}
        />
        {data.title.length > 0 && (
          <div className="h-1 rounded-full mt-1.5 hidden sm:block" style={{ background: `linear-gradient(to right, #4e9a66 ${Math.min(100, (data.title.length / 70) * 100)}%, #e5e5e5 ${Math.min(100, (data.title.length / 70) * 100)}%)` }} />
        )}
        <div className="flex flex-wrap gap-1.5 mt-2">
          <span className="font-sans text-[11px] text-[var(--muted)]">Beispiel:</span>
          {TITLE_CHIPS.map((chip) => (
            <button key={chip} type="button" onClick={() => updateData({ title: chip.slice(0, 80) })} className="font-sans text-[11px] text-[var(--accent)] bg-[var(--accent-light)] hover:bg-[var(--accent)] hover:text-white px-2 py-0.5 rounded transition-colors">
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Asking price */}
      <div className="mb-8">
        <label className="font-sans text-[11px] font-bold text-[var(--muted)] uppercase tracking-wide block mb-3">Kaufpreisvorstellung</label>
        <div className="flex gap-3 items-start flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-sans font-bold text-[var(--muted)]">{data.country === "CH" ? "CHF" : "€"}</span>
            <input
              type="number"
              value={data.asking_price}
              onChange={(e) => updateData({ asking_price: e.target.value })}
              disabled={data.price_confidential}
              placeholder="350000"
              className="w-full pl-8 pr-4 py-3 border border-[var(--border)] rounded-lg font-sans outline-none focus:border-[var(--accent)] disabled:opacity-50 disabled:bg-[var(--surface2)] tabular-nums"
              style={{ fontSize: 16 }}
            />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", minHeight: 52, cursor: "pointer", borderRadius: 10, border: `1.5px solid ${data.price_confidential ? "#1a3329" : "#e5e5e5"}`, background: data.price_confidential ? "#e8f5ed" : "white", whiteSpace: "nowrap" }}>
            <input type="checkbox" checked={data.price_confidential} onChange={(e) => updateData({ price_confidential: e.target.checked })} style={{ width: 18, height: 18, flexShrink: 0, accentColor: "#1a3329" }} />
            <span className="font-sans text-[14px] text-[var(--ink)]">Auf Anfrage</span>
          </label>
        </div>
      </div>

      <div className="wizard-nav">
        <div className="flex items-center justify-between">
          <button onClick={() => setStep(2)} className="wizard-nav-back font-sans text-sm text-[var(--muted)] hover:text-[var(--ink)] transition-colors">← Zurück</button>
          <button onClick={() => { trackStep(3, "titel_preis"); setStep(4); }} disabled={!canProceed} className="wizard-nav-next flex items-center gap-2 bg-[var(--accent)] text-white font-sans font-semibold px-6 py-3 rounded-full hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            Weiter <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <AnonBadge />
    </div>
  );
}

function Step4() {
  const { data, setStep, visibility, setVisibility, successor, updateData } = useWizard();
  return (
    <div>
      <h2 className="text-2xl font-bold">Was dürfen Interessenten sehen?</h2>
      <p className="mt-2">Ihr Entwurf ist kostenlos. Sie können alle Angaben noch ändern.</p>
      <dl className="my-6 rounded-xl bg-white px-5 divide-y">
        {[
          ["Branche", data.category, 1],
          ["Region", data.region || data.country, 1],
          ["Beschäftigte", data.employees, 2],
          ["Öffentlicher Jahresumsatz", data.annual_revenue, 2],
          ["Titel", data.title, 3],
          ["Wunschpreis", data.price_confidential ? "Auf Anfrage" : data.asking_price && Number(data.asking_price).toLocaleString("de-DE") + (data.country === "CH" ? " CHF" : " €"), 3],
        ].map(([label, value, target]) => (
          <div className="flex flex-wrap gap-3 py-4" key={label}>
            <dt className="font-semibold">{label}</dt>
            <dd className="break-all">{value || "Keine Angabe"}</dd>
            <dd className="ml-auto"><button className="underline" onClick={() => setStep(Number(target))}>{label} ändern</button></dd>
          </div>
        ))}
      </dl>
      <div className="fd-form mb-6">
        <label>Beschreibung für die Vorschau<textarea value={data.description} maxLength={5000} onChange={(e) => updateData({description:e.target.value})} placeholder="Beschreiben Sie Ihren Betrieb ohne Namen, Adresse oder Kontaktdaten."/></label>
        <label className="fd-check"><input type="radio" name="visibility" checked={visibility === "private" || Boolean(successor)} onChange={() => setVisibility("private")}/>Nur gezielt vorstellen</label>
        {!successor && <label className="fd-check"><input type="radio" name="visibility" checked={visibility === "public"} onChange={() => setVisibility("public")}/>Anonymisiertes Inserat zur Prüfung einreichen</label>}
        <p>Bei Freigabe sind Titel, Beschreibung, Branche, Region, Teamgröße und die oben gezeigten Finanzangaben sichtbar. Firmenname, Stadt und Kontakt bleiben verborgen.</p>
        <p>Sehen Sie sich vor der Zahlung die <Link className="underline" href="/kaufgesuche" target="_blank" rel="noopener">aktuellen Kaufgesuche</Link> an. Wenn Sie keinen passenden Nachfolger sehen, können Sie den Entwurf kostenlos speichern.</p>
      </div>
      <p>Im letzten Schritt benötigen Sie ein Konto. Erst bei Zahlungsbestätigung zahlen Sie einmalig 87 € für Ihr Inserat. Kein Abo, keine Provision.</p>
      <AnonBadge />
      <div className="wizard-nav mt-6">
        <button className="wizard-nav-back" onClick={() => setStep(3)}>← Zurück</button>
        <button className="wizard-nav-next rounded-full bg-[var(--accent)] text-white px-6 py-3 hover:bg-[var(--accent-hover)]" onClick={() => { trackStep(4, "bewertung_email"); setStep(5); }}>Weiter zum letzten Schritt →</button>
      </div>
    </div>
  );
}

// ── Step 5 — Zahlung ──────────────────────────────────────────────────────────

function Step5() {
  const { data, setStep, listingId, setListingId, draftKey, visibility, successor } = useWizard();
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  const [saved,setSaved] = useState(false);

  async function submit(pay:boolean) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      let id = listingId;
      if (!id) {
        const response = await fetch("/api/listings",{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...data,images:[],draft_key:draftKey,successor_id:successor,
            visibility:successor ? "private" : visibility,confirm_public:visibility === "public",
            asking_price:data.asking_price || null,annual_revenue:data.annual_revenue || null,
            ebitda:data.ebitda ? Number(data.ebitda) : null,
          }),
        });
        const draft = await response.json();
        if (!response.ok || !draft.id) throw new Error(draft.error ?? "Der Entwurf konnte nicht gespeichert werden.");
        id = draft.id;
        setListingId(draft.id);
      }
      setSaved(true);
      if (pay) {
        const result = await fetch("/api/create-checkout-session",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({listingId:id})});
        const checkout = await result.json();
        if (result.status === 409 && checkout.error === "already_paid") {window.location.assign("/konto");return;}
        if (!result.ok || !checkout.url) throw new Error(checkout.error ?? "Die Zahlung konnte nicht vorbereitet werden.");
        window.location.assign(checkout.url);
      }
    } catch (reason) {setError(reason instanceof Error ? reason.message : "Bitte versuchen Sie es erneut.");}
    finally {setPending(false);}
  }

  return <section className="fd-card fd-form">
    <h2>Einreichung prüfen</h2>
    <p>{visibility === "public" && !successor ? "Ihr Entwurf wird nach der Zahlung auf Freigabe geprüft." : "Ihr Betrieb bleibt privat. Nach der Zahlung können Sie selbst eine Vorstellung senden."}</p>
    <p><strong>87 € einmalig</strong> · Kein Abo · 0 % Verkaufsprovision</p>
    <p>Sie können den Entwurf zuerst kostenlos im Konto speichern. Eine Zahlung oder Kontaktanfrage erfolgt erst nach Ihrer Bestätigung.</p>
    {saved && <p className="fd-status" role="status">Entwurf gespeichert. <Link className="fd-text-link" href="/konto">Zum Konto</Link></p>}
    {error && <p className="fd-error" role="alert">{error}</p>}
    <div className="fd-actions">
      <button className="fd-button fd-button-outline" disabled={pending} onClick={() => submit(false)}>Entwurf speichern</button>
      <button className="fd-button" disabled={pending} onClick={() => submit(true)}>Zur Zahlung bei Stripe</button>
      <button className="fd-button fd-button-outline" onClick={() => setStep(4)}>Zurück</button>
    </div>
  </section>;
}

// ── Wizard shell ───────────────────────────────────────────────────────────────

function WizardShell() {
  const { step, resetWizard, successor } = useWizard();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [showResumeBanner, setShowResumeBanner] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setAuthed(Boolean(data.user?.email_confirmed_at)));
  }, []);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("firmadeal_seller_v2") || localStorage.getItem("firmadeal_wizard_draft");
      if (raw) {
        const parsed = JSON.parse(raw);
        if ((parsed._step && parsed._step > 1) || parsed.title || parsed.category) {
          setShowResumeBanner(true);
        }
      }
    } catch {}
  }, []);

  if (authed === null) {
    return (
      <div className="bg-[var(--bg)] min-h-screen flex items-center justify-center">
        <span className="font-mono text-sm text-[var(--muted)]">Lädt…</span>
      </div>
    );
  }

  return (
    <div className="fd-page min-h-screen">
      <div className="wizard-page-body max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {
              <>
            {showResumeBanner && (
              <div style={{ background: "#E8F5EE", border: "1px solid #1A5C3A", borderRadius: 10, padding: "12px 16px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 14, color: "#1A5C3A", fontFamily: "inherit" }}>
                  ✓ Sie haben ein angefangenes Inserat — Schritt {step} von {TOTAL_STEPS}
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setShowResumeBanner(false)} style={{ padding: "6px 14px", background: "#1A5C3A", color: "white", border: "none", borderRadius: 6, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                    Weiter machen
                  </button>
                  <button onClick={() => { resetWizard(); setShowResumeBanner(false); }} style={{ padding: "6px 14px", background: "transparent", color: "#6B7280", border: "1px solid #E2E8E4", borderRadius: 6, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                    Neu beginnen
                  </button>
                </div>
              </div>
            )}
            <h1 className="mb-5">Betriebsübergabe vorbereiten</h1>
            <p className="mb-5">{successor ? "Sie bereiten einen privaten Vorschlag für das gewählte Kaufgesuch vor." : "Ihr Entwurf bleibt in diesem Tab erhalten. Ab dem letzten Schritt können Sie ihn im Konto speichern."}</p>
            <ProgressBar step={step} />
            {step === 1 && <Step1 />}
            {step === 2 && <Step2 />}
            {step === 3 && <Step3 />}
            {step === 4 && <Step4 />}
            {step === 5 && (authed ? <Step5 /> : <div className="fd-card fd-form"><h2 className="fd-small-title">Entwurf im Konto sichern</h2><p>Melden Sie sich mit bestätigter E-Mail-Adresse an. Sie kehren zum letzten Schritt zurück.</p><Link className="fd-button" href="/login?redirect=%2Fsell">Anmelden und fortsetzen</Link></div>)}
          </>
          }
      </div>
    </div>
  );
}

export default function SellPage() {
  return (
    <ErrorBoundary>
      <WizardProvider>
        <WizardShell />
      </WizardProvider>
    </ErrorBoundary>
  );
}
