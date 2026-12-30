"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import FirstChoice from "../sell/FirstChoice";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { professions, regions, roles, sectors } from "@/lib/firmadeal-taxonomy";
import { money } from "@/lib/firmadeal-format";

import { buyerDraft, buyerLoginReturn, clearBuyerDraft, restoreBuyerDraft, saveBuyerDraft } from "@/lib/firmadeal-buyer-draft";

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
    const draft = restoreBuyerDraft(new URLSearchParams(location.search).get("entwurf"));
    if (draft) {
      setValues({...initial,...draft.values,
        sector:initialSector || draft.values.sector,region:initialRegion || draft.values.region});
      setCurrent(draft.step);
    }
    fetch("/api/nachfolge/profil").then(async (response) => {
      if (!response.ok) return;
      setAuth(true);
      const {profile} = await response.json();
      if (profile && !draft) {
        const saved = Object.fromEntries(Object.keys(initial).map((key) => [key, String(profile[key] ?? initial[key as keyof typeof initial])])) as typeof initial;
        saved.visibility = ["public","pending"].includes(profile.visibility) ? "public" : "private";
        setValues(saved);
      }
    }).catch(() => {}).finally(() => setLoaded(true));
  }, [initialRegion,initialSector]);

  useEffect(() => {
    if (!loaded || success) return;
    saveBuyerDraft(buyerDraft(values,current));
  }, [values,current,loaded,success]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (current < 3) { setCurrent(current + 1); return; }
    if (!auth) {
      window.location.assign(`/login?redirect=${encodeURIComponent(buyerLoginReturn(buyerDraft(values,current)))}`);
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
      setConsent(false);
      clearBuyerDraft();
    } catch {
      setError("Wir konnten Ihr Gesuch nicht speichern. Ihre Angaben sind noch da. Bitte versuchen Sie es erneut.");
    } finally {setPending(false);}
  }

  const heading=useRef<HTMLHeadingElement>(null);
  const choosing = current===1 && !values.role;
  const lastScreen=useRef("");
  useEffect(()=>{
    if (!loaded) return;
    const screen=choosing?"role":String(current);
    if(lastScreen.current && screen!==lastScreen.current) {
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:"start"});
    }
    lastScreen.current=screen;
  },[current,choosing,loaded]);
  const currency = values.region === "Schweiz" ? "CHF" : "EUR";
  const role = values.role as keyof typeof roles;
  return <section>
    {!success && <ol className="fd-steps" aria-label="Schritte">{["Suche","Erfahrung","Vorschau"].map((item,i) => <li key={item} className={current >= i+1 ? "fd-step-active" : ""} aria-current={current === i+1 ? "step" : undefined}>
      {current > i+1 ? <button type="button" disabled={pending} onClick={()=>setCurrent(i+1)}><Check size={15}/> {item}</button> : <span>{i+1} {item}</span>}
    </li>)}</ol>}
    <header className="fd-seller-head"><div>
      <h1 tabIndex={-1} ref={heading}>{success ? "Kaufgesuch gespeichert" : choosing ? <>Wie möchten Sie <em>einsteigen?</em></> :
        current===1 ? <>Welchen Betrieb <em>suchen Sie?</em></> : current===2 ? <>Was bringen Sie <em>mit?</em></> : <>Ihr <em>Kaufgesuch</em></>}</h1>
      {!success && <p><LockKeyhole size={15} aria-hidden="true"/> Kostenlos · Kontaktdaten bleiben privat.</p>}
    </div></header>
    {!loaded ? <p role="status">Kaufgesuch wird geladen …</p> : success ? <div className="fd-form fd-card" role="status">
      <p>{success.visibility === "pending" ? "Wir prüfen Ihr Gesuch. Erst nach der Freigabe erscheint es öffentlich." : "Ihr Kaufgesuch ist privat gespeichert."}</p>
      <div className="fd-actions"><Link className="fd-button" href="/listings">Betriebe ansehen</Link>
        <Link className="fd-button fd-button-outline" href="/konto?bereich=suchprofil">Status ansehen</Link>
        <button className="fd-button fd-button-outline" onClick={() => {setSuccess(null);setCurrent(3);}}>Bearbeiten</button></div></div>
      : choosing ? <FirstChoice buyer choose={key=>change("role",key)}/> : <form className="fd-form fd-card" data-clarity-mask="true" onSubmit={submit}>

      {current === 1 && <fieldset><legend className="sr-only">Was möchten Sie übernehmen?</legend>
        <label>Übernahmeart<select value={values.role} onChange={(e) => change("role",e.target.value)} required><option value="" disabled>Bitte wählen</option>{Object.entries(roles).map(([v,l]) => <option value={v} key={v}>{l}</option>)}</select></label>
        <div className="fd-field-row">
          <label>Branche<select value={values.sector} onChange={(e) => change("sector",e.target.value)} required><option value="">Bitte wählen</option>{sectors.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Region<select value={values.region} onChange={(e) => change("region",e.target.value)} required><option value="">Bitte wählen</option>{regions.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div><label>Zeitraum in Monaten <input value={values.months} onChange={(e) => change("months",e.target.value)} type="number" min={1} max={120} placeholder="Noch offen"/></label>

      </fieldset>}
      {current === 2 && <fieldset><legend className="sr-only">Was bringen Sie mit?</legend>
        <div className="fd-field-row">
          <label>Beruflicher Hintergrund<select value={values.profession} onChange={(e) => change("profession",e.target.value)} required><option value="">Bitte wählen</option>{professions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Jahre Erfahrung<input type="number" min={0} max={80} value={values.years} onChange={(e) => change("years",e.target.value)}/></label>
        </div>
        <div className="fd-field-row">
          <label>{role === "lease" ? "Monatliche Pacht" : role === "investor" ? "Investitionsbetrag" : "Kaufbudget"} ab ({currency})<input type="number" min={1} max={1000000000} value={values.budget_min} onChange={(e) => change("budget_min",e.target.value)} placeholder="Noch offen"/></label>
          <label>Bis ({currency})<input type="number" min={values.budget_min || 1} max={1000000000} value={values.budget_max} onChange={(e) => change("budget_max",e.target.value)} placeholder="Noch offen"/></label>
        </div>
      </fieldset>}
      {current === 3 && <fieldset><legend className={auth ? undefined : "sr-only"}>{auth ? "Wer darf Ihr Gesuch sehen?" : "Ihr Kaufgesuch"}</legend>
        {auth && <>
        <label className="fd-check"><input type="radio" name="visibility" checked={values.visibility === "private"} onChange={() => {change("visibility","private");setConsent(false);}}/>Privat speichern</label>
        <label className="fd-check"><input type="radio" name="visibility" checked={values.visibility === "public"} onChange={() => change("visibility","public")}/>Zur Veröffentlichung einreichen</label></>}
        <div className="fd-status">
          <strong>{roles[role]} · {values.sector}</strong>
          <p>{values.profession} · {values.region}{values.years ? ` · ${values.years} Jahre Erfahrung` : ""}</p>
          <p>{values.budget_min ? `Ab ${money(Number(values.budget_min),currency)}` : ""}{values.budget_max ? ` bis ${money(Number(values.budget_max),currency)}` : ""}{!values.budget_min && !values.budget_max ? "Budget noch offen" : ""}</p>
          <p>{values.months ? `Zeithorizont bis ${values.months} Monate` : "Zeithorizont noch offen"}</p>
        </div>
        {auth && values.visibility === "public" && <label className="fd-check"><input type="checkbox" checked={consent} required onChange={(e) => setConsent(e.target.checked)}/>Ich möchte diese Angaben nach Freigabe veröffentlichen. Änderungen werden erneut geprüft. Das Gesuch läuft 90 Tage nach Einreichung ab.</label>}
        {auth && <label>Private Notiz<textarea value={values.private_note} maxLength={2000} onChange={(e) => change("private_note",e.target.value)}/></label>}
        {!auth && <p>Nach der Anmeldung privat speichern oder zur Prüfung einreichen.</p>}
      </fieldset>}
      {error && <p role="alert" className="fd-error">{error}</p>}
      <div className="fd-actions"><button className="fd-button fd-button-outline" type="button" disabled={pending} onClick={() => current>1 ? setCurrent(current-1) : change("role","")}>Zurück</button>
        <button className="fd-button" disabled={pending || !loaded}>{pending ? "Wird gespeichert…" : current === 1 ? "Weiter zur Erfahrung" : current === 2 ? "Vorschau ansehen" : auth ? (values.visibility === "public" ? "Kostenlos zur Prüfung senden" : "Kaufgesuch speichern") : "Anmelden und fortsetzen"} <ArrowRight size={17}/></button></div>
      {current===1 && <Link className="fd-text-link" href={`/listings?${new URLSearchParams({sector:values.sector,region:values.region})}`}>Passende Angebote ansehen <ArrowRight size={16}/></Link>}
    </form>}
  </section>;
}
