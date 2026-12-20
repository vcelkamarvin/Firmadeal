"use client";

import { useState,type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { WizardProvider,useWizard } from "@/context/WizardContext";
import { CATEGORIES,REGIONS_BY_COUNTRY,type OperationType } from "@/lib/types";
import { saleTypes } from "@/lib/firmadeal-taxonomy";
import { safeReturn } from "@/lib/firmadeal-input";
import { money } from "@/lib/firmadeal-format";
import type { SellerSession } from "@/lib/firmadeal-seller";

const labels = ["Betrieb","Größe","Inserat","Sichtbarkeit","Entwurf"];
const revenue = ["Unter 250.000","250.000–500.000","500.000–1 Mio.","1–2,5 Mio.","2,5–5 Mio.","Über 5 Mio."];
const ebitda = ["Unter 50.000","50.000–150.000","150.000–300.000","300.000–600.000","600.000–1 Mio.","Über 1 Mio."];
const employees = ["1","2–5","6–15","16–50","51–200","Über 200"];

function Range({label,value,options,change}: {label:string;value:string;options:string[];change:(v:string)=>void}) {
  return <label>{label}<select value={value} onChange={(e)=>change(e.target.value)}>
    <option value="">Keine Angabe</option>
    {value && !options.includes(value) && <option>{value}</option>}
    {options.map(item=><option key={item}>{item}</option>)}
  </select></label>;
}

function Wizard({signedIn}: {signedIn:boolean}) {
  const {data,step,setStep,updateData,visibility,setVisibility,successor,draftKey,listingId,setListingId,resetWizard} = useWizard();
  const router=useRouter();
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  const currency=data.country==="CH" ? "CHF" : "EUR";
  const sectorTitle:Record<string,string> = {
    Handwerk:"Handwerksbetrieb", Produktion:"Produktionsbetrieb", Einzelhandel:"Einzelhandelsgeschäft",
    Gastronomie:"Gastronomiebetrieb", Dienstleistungen:"Dienstleistungsbetrieb",
  };
  const anonymousTitle = sectorTitle[data.category] ?? (data.category ? `Unternehmen im Bereich ${data.category}` : "Unternehmen zur Übernahme");
  const suggestion = data.region ? `${anonymousTitle} · ${data.region}` : anonymousTitle;

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    if (step < 5) {setStep(step+1);return;}
    const login = `/login?redirect=${encodeURIComponent(safeReturn(location.pathname+location.search,"/sell"))}`;
    if (!signedIn) {router.push(login);return;}
    setPending(true);
    try {
      const result = await fetch("/api/listings",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...data,images:[],listing_id:listingId,draft_key:draftKey,successor_id:successor,
          visibility:successor ? "private" : visibility,confirm_public:visibility==="public",
          ebitda:data.ebitda ? Number(data.ebitda) : null}),
      });
      if (result.status===401) {
        router.push(login);
        return;
      }
      const payload = await result.json();
      if (!result.ok || !payload.id) throw new Error(payload.error ?? "Der Entwurf konnte nicht gespeichert werden.");
      setListingId(payload.id);
      router.push(`/einreichen/${payload.id}`);
    } catch (reason) {setError(reason instanceof Error ? reason.message : "Bitte versuchen Sie es erneut.");}
    finally {setPending(false);}
  }

  return <div className="fd-page">
    <header className="fd-wrap fd-page-head fd-wizard-head">
      <Link href="/unternehmen-verkaufen" className="fd-crumb">← Zum Ablauf</Link><h1>Unternehmen anbieten</h1>
    </header>
    <div className="fd-wrap fd-wizard">
      <nav aria-label="Schritte"><ol className="fd-wizard-steps">{labels.map((label,i)=><li key={label} aria-current={step===i+1 ? "step" : undefined}>
        <button type="button" disabled={i+1>=step} onClick={()=>setStep(i+1)}><span>{i+1}</span> {label}</button>
      </li>)}</ol></nav>
      <form className="fd-card fd-form" onSubmit={submit} key={step}>
        {step===1 && <><h2 className="fd-small-title">Welchen Betrieb möchten Sie anbieten?</h2>
          <label>Art der Übergabe<select required value={data.type_of_operation} onChange={(e)=>updateData({type_of_operation:e.target.value as OperationType})}>
            <option value="">Bitte wählen</option>
            <optgroup label="Unternehmen">{Object.entries(saleTypes).slice(0,4).map(([v,label])=><option key={v} value={v}>{label}</option>)}</optgroup>
            <optgroup label="Gewerbeimmobilie">{Object.entries(saleTypes).slice(4).map(([v,label])=><option key={v} value={v}>{label}</option>)}</optgroup>
          </select></label>
          <label>Branche<select required value={data.category} onChange={(e)=>updateData({category:e.target.value})}><option value="">Bitte wählen</option>
            {data.category&&!CATEGORIES.includes(data.category)&&<option>{data.category}</option>}
            {CATEGORIES.map(sector=><option key={sector}>{sector}</option>)}</select></label>
          <div className="fd-field-row">
            <label>Land<select value={data.country} onChange={(e)=>updateData({country:e.target.value as typeof data.country,region:""})}>
              <option value="DE">Deutschland</option><option value="AT">Österreich</option><option value="CH">Schweiz</option>
            </select></label>
            <label>Region<select value={data.region} onChange={(e)=>updateData({region:e.target.value})}><option value="">Keine Angabe</option>
              {REGIONS_BY_COUNTRY[data.country]?.map(region=><option key={region}>{region}</option>)}</select></label>
          </div>
          <details><summary>Interne Angaben ergänzen</summary><div className="fd-field-row mt-3">
            <label>Firmenname<input maxLength={160} value={data.company_name} onChange={(e)=>updateData({company_name:e.target.value})}/></label>
            <label>Stadt<input maxLength={120} value={data.city} onChange={(e)=>updateData({city:e.target.value})}/></label>
          </div></details>
        </>}
        {step===2 && <><h2 className="fd-small-title">Größe des Betriebs</h2>
          <Range label={`Jahresumsatz (${currency})`} options={revenue} value={data.revenue_range} change={(v)=>updateData({revenue_range:v,annual_revenue:""})}/>
          <Range label="Beschäftigte" options={employees} value={data.employees_range} change={(v)=>updateData({employees_range:v,employees:""})}/>
          <Range label={`EBITDA (${currency}), intern`} options={ebitda} value={data.ebitda_range} change={(v)=>updateData({ebitda_range:v,ebitda:""})}/>
        </>}
        {step===3 && <><h2 className="fd-small-title">Ihr Inserat</h2>
          <p>Schreiben Sie so, wie Interessenten nach einem Betrieb suchen. Nennen Sie Tätigkeit und Region, ohne Ihren Firmennamen zu veröffentlichen.</p>
          <div className="fd-form">
            <label>Titel<input name="title" value={data.title} required maxLength={120} onChange={(e)=>updateData({title:e.target.value})} placeholder={suggestion}/></label>
            {!data.title && <button className="fd-text-link justify-self-start" type="button" onClick={()=>updateData({title:suggestion})}>Titelvorschlag übernehmen</button>}
            <label>Beschreibung<textarea name="description" value={data.description} maxLength={5000} onChange={(e)=>updateData({description:e.target.value})}
              aria-describedby="inserat-beschreibung" placeholder="Welche Leistungen bietet der Betrieb an? Was wird übergeben?"/></label>
            <p className="fd-wizard-tip" id="inserat-beschreibung">Beginnen Sie mit dem Angebot des Betriebs. Ergänzen Sie Team, Kundengruppen und den gewünschten Übergabezeitraum, soweit Sie diese Angaben teilen möchten.</p>
          </div>
          <label>Kaufpreisvorstellung ({currency})<input type="number" min={1} max={1000000000} disabled={data.price_confidential} value={data.asking_price}
            onChange={(e)=>updateData({asking_price:e.target.value})} placeholder="Auf Anfrage"/></label>
          <label className="fd-check"><input type="checkbox" checked={data.price_confidential} onChange={(e)=>updateData({price_confidential:e.target.checked})}/>Preis nur auf Anfrage</label>
        </>}
        {step===4 && <><h2 className="fd-small-title">Wer darf den Betrieb sehen?</h2>
          <label className="fd-check"><input type="radio" name="visibility" checked={visibility==="private"||Boolean(successor)} onChange={()=>setVisibility("private")}/>Nur gezielt vorstellen</label>
          <p className="fd-wizard-tip">Bei einer gezielten Vorstellung wählen Sie im Konto aus, welches Kaufgesuch Ihren Vorschlag erhält.</p>
          {!successor && <label className="fd-check"><input type="radio" name="visibility" checked={visibility==="public"} onChange={()=>setVisibility("public")}/>Anonym im Marktplatz veröffentlichen</label>}
          <div className="fd-status">
            <strong>{data.title}</strong><p>{data.category}{data.region ? ` · ${data.region}` : ""}</p>
            <p>{data.asking_price && !data.price_confidential ? money(Number(data.asking_price),currency) : "Preis auf Anfrage"}</p>
            <p>Firmenname, Stadt und Kontaktdaten bleiben intern. Lassen Sie diese Angaben auch im Inseratstext weg.</p>
          </div>
        </>}
        {step===5 && <><h2 className="fd-small-title">Entwurf speichern</h2>
          <p>{signedIn ? "In der Vorschau prüfen Sie den Eintrag und sehen, was die Einreichung umfasst." : "Melden Sie sich an, um den Entwurf kostenlos zu speichern und die Vorschau zu öffnen."}</p>
          <p className="fd-wizard-tip">Die Zahlung startet erst, wenn Sie den Preis in der Vorschau bestätigen.</p>
        </>}
        {error && <p className="fd-error" role="alert">{error}</p>}
        <div className="fd-actions">
          {step>1 && <button className="fd-button fd-button-outline" type="button" onClick={()=>setStep(step-1)}>Zurück</button>}
          <button className="fd-button" disabled={pending||!draftKey}>{pending ? "Wird gespeichert…" : step===5 ? (signedIn ? "Speichern und zur Vorschau" : "Anmelden und Entwurf sichern") : "Weiter"} <ArrowRight size={17}/></button>
          {step===1 && listingId && <button className="fd-text-link ml-auto" type="button" onClick={resetWizard}>Neuen Entwurf beginnen</button>}
        </div>
      </form>
    </div>
  </div>;
}

export default function SellerWizard({initial,signedIn}: {initial?:SellerSession;signedIn:boolean}) {
  return <WizardProvider initial={initial}><Wizard signedIn={signedIn}/></WizardProvider>;
}
