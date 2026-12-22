"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { professions, regions, roles, sectors } from "@/lib/firmadeal-taxonomy";
import { money } from "@/lib/firmadeal-format";

const storageKey = "firmadeal-successor-draft-v1";
const initial = {role:"",sector:"",region:"",profession:"",years:"",months:"",budget_min:"",budget_max:"",private_note:"",visibility:"private"};

export default function KaeuferForm({initialRegion,initialSector}: {initialRegion:string;initialSector:string}) {
  const [values,setValues] = useState({...initial,region:initialRegion,sector:initialSector});
  const [current,setCurrent] = useState(1);
  const [consent,setConsent] = useState(false);
  const [loaded,setLoaded] = useState(false);
  const [auth,setAuth] = useState(false);
  const [success,setSuccess] = useState<{id:string;visibility:string} | null>(null);
  const [error,setError] = useState("");
  const [pending,setPending] = useState(false);
  const change = (key:keyof typeof initial, value:string) => setValues((old) => ({...old,[key]:value}));

  useEffect(() => {
    let saved = false;
    try {
      const draft = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      if (draft?.values) {
        setValues({...initial,...draft.values,
          sector:initialSector || draft.values.sector || "",region:initialRegion || draft.values.region || "",
          visibility:"private",private_note:""});
        setCurrent([1,2,3].includes(draft.step) ? draft.step : 1);
        saved = true;
      }
    } catch {}
    fetch("/api/nachfolge/profil").then(async (response) => {
      if (!response.ok) return;
      setAuth(true);
      const {profile} = await response.json();
      if (profile && !saved) setValues(Object.fromEntries(Object.keys(initial).map((key) => [key, String(profile[key] ?? initial[key as keyof typeof initial])])) as typeof initial);
    }).catch(() => {}).finally(() => setLoaded(true));
  }, [initialRegion,initialSector]);

  useEffect(() => {
    if (!loaded || success) return;
    try {
      sessionStorage.setItem(storageKey,JSON.stringify({values:{
        role:values.role,sector:values.sector,region:values.region,profession:values.profession,
        years:values.years,months:values.months,budget_min:values.budget_min,budget_max:values.budget_max,
      },step:current}));
    } catch {}
  }, [values,current,loaded,success]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (current < 3) { setCurrent(current + 1); event.currentTarget.scrollIntoView({block:"start"}); return; }
    if (!auth) {
      window.location.assign(`/login?redirect=${encodeURIComponent(location.pathname+location.search)}`);
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/nachfolge/profil",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...values,consent}),
      });
      if (response.status === 401) {setAuth(false);setError("Bitte melden Sie sich mit bestätigter E-Mail-Adresse an.");return;}
      if (!response.ok) throw new Error();
      const result = await response.json();
      setSuccess(result.profile);
      try {sessionStorage.removeItem(storageKey);} catch {}
    } catch {
      setError("Wir konnten Ihr Gesuch nicht speichern. Ihre Angaben sind noch da. Bitte versuchen Sie es erneut.");
    } finally {setPending(false);}
  }

  const currency = values.region === "Schweiz" ? "CHF" : "EUR";
  const role = values.role as keyof typeof roles;
  return <section className="fd-card">
    {success ? <div className="fd-form" role="status"><h2 className="fd-small-title">Kaufgesuch gespeichert</h2>
      <p>{success.visibility === "public" ? "Ihre anonymisierte Suchkarte ist öffentlich." : "Ihr Kaufgesuch ist privat gespeichert."}</p>
      <div className="fd-actions"><Link className="fd-button" href="/listings">Betriebe ansehen</Link>
        {success.visibility === "public" && <Link className="fd-button fd-button-outline" href={`/kaufgesuche/${success.id}`}>Gesuch ansehen</Link>}
        <button className="fd-button fd-button-outline" onClick={() => {setSuccess(null);setCurrent(3);}}>Bearbeiten</button></div></div>
      : <form className="fd-form" data-clarity-mask="true" onSubmit={submit}>
      <ol className="fd-steps" aria-label="Schritte">{["Suche","Erfahrung","Vorschau"].map((item,i) => <li key={item} className={current === i+1 ? "fd-step-active" : ""} aria-current={current === i+1 ? "step" : undefined}>{i+1}. {item}</li>)}</ol>
      {current === 1 && <fieldset><legend>Was möchten Sie übernehmen?</legend>
        <label>Übernahmeart<select value={values.role} onChange={(e) => change("role",e.target.value)} required><option value="">Bitte wählen</option>{Object.entries(roles).map(([v,l]) => <option value={v} key={v}>{l}</option>)}</select></label>
        <div className="fd-field-row">
          <label>Branche<select value={values.sector} onChange={(e) => change("sector",e.target.value)} required><option value="">Bitte wählen</option>{sectors.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Region<select value={values.region} onChange={(e) => change("region",e.target.value)} required><option value="">Bitte wählen</option>{regions.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div><label>Übernahme innerhalb von Monaten <input value={values.months} onChange={(e) => change("months",e.target.value)} type="number" min={1} max={120} placeholder="Noch offen"/></label>
        <Link className="fd-text-link" href={`/listings?${new URLSearchParams({sector:values.sector,region:values.region})}`}>Passende Angebote ansehen <ArrowRight size={16}/></Link>
      </fieldset>}
      {current === 2 && <fieldset><legend>Was bringen Sie mit?</legend>
        <div className="fd-field-row">
          <label>Beruflicher Hintergrund<select value={values.profession} onChange={(e) => change("profession",e.target.value)} required><option value="">Bitte wählen</option>{professions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Jahre Erfahrung<input type="number" min={0} max={80} value={values.years} onChange={(e) => change("years",e.target.value)}/></label>
        </div>
        <div className="fd-field-row">
          <label>{role === "lease" ? "Monatliche Pacht" : role === "investor" ? "Investitionsbetrag" : "Kaufbudget"} ab ({currency})<input type="number" min={1} max={1000000000} value={values.budget_min} onChange={(e) => change("budget_min",e.target.value)} placeholder="Noch offen"/></label>
          <label>Bis ({currency})<input type="number" min={values.budget_min || 1} max={1000000000} value={values.budget_max} onChange={(e) => change("budget_max",e.target.value)} placeholder="Noch offen"/></label>
        </div>
      </fieldset>}
      {current === 3 && <fieldset><legend>{auth ? "Wer darf Ihr Gesuch sehen?" : "Ihr Kaufgesuch"}</legend>
        {auth && <>
        <label className="fd-check"><input type="radio" name="visibility" checked={values.visibility === "private"} onChange={() => {change("visibility","private");setConsent(false);}}/>Privat speichern</label>
        <label className="fd-check"><input type="radio" name="visibility" checked={values.visibility === "public"} onChange={() => change("visibility","public")}/>Anonymisierte Suchkarte veröffentlichen</label></>}
        <div className="fd-status">
          <strong>{roles[role]} · {values.sector}</strong>
          <p>{values.profession} · {values.region}{values.years ? ` · ${values.years} Jahre Erfahrung` : ""}</p>
          <p>{values.budget_min ? `Ab ${money(Number(values.budget_min),currency)}` : ""}{values.budget_max ? ` bis ${money(Number(values.budget_max),currency)}` : ""}{!values.budget_min && !values.budget_max ? "Budget noch offen" : ""}</p>
          <p>{values.months ? `Zeithorizont bis ${values.months} Monate` : "Zeithorizont noch offen"}</p>
        </div>
        {auth && values.visibility === "public" && <label className="fd-check"><input type="checkbox" checked={consent} required onChange={(e) => setConsent(e.target.checked)}/>Ich möchte die Angaben der Vorschau veröffentlichen. Die Karte läuft nach 90 Tagen aus und kann jederzeit ausgeblendet werden.</label>}
        {auth && <label>Private Notiz<textarea value={values.private_note} maxLength={2000} onChange={(e) => change("private_note",e.target.value)}/></label>}
        {!auth && <p>Nach der Anmeldung können Sie Ihr Gesuch privat speichern oder anonym veröffentlichen.</p>}
      </fieldset>}
      {error && <p role="alert" className="fd-error">{error}</p>}
      <div className="fd-actions">{current > 1 && <button className="fd-button fd-button-outline" type="button" onClick={() => setCurrent(current-1)}>Zurück</button>}
        <button className="fd-button" disabled={pending || !loaded}>{pending ? "Wird gespeichert…" : current === 1 ? "Weiter zur Erfahrung" : current === 2 ? "Vorschau ansehen" : auth ? "Kaufgesuch speichern" : "Anmelden und fortsetzen"} <ArrowRight size={17}/></button></div>
    </form>}
  </section>;
}
