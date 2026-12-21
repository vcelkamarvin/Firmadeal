"use client";

import { useEffect,useState,type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight,Eye } from "lucide-react";
import { WizardProvider,useWizard } from "@/context/WizardContext";
import { CATEGORIES,REGIONS_BY_COUNTRY,type OperationType } from "@/lib/types";
import { saleTypes } from "@/lib/firmadeal-taxonomy";
import { previewListingAnalysis } from "@/lib/firmadeal-analysis-preview";
import type { SellerSession } from "@/lib/firmadeal-seller";
import { PrivateSellerFields,SellerPreview,SellerTerms,sellerCountries,suggestedSellerTitle } from "./SellerPreview";
import SellerPhotoEditor from "./SellerPhotoEditor";

const labels = ["Betrieb","Fotos und Preis","Vorschau und Zahlung"];
const revenue = ["Unter 250.000","250.000–500.000","500.000–1 Mio.","1–2,5 Mio.","2,5–5 Mio.","Über 5 Mio."];
const ebitda = ["Unter 50.000","50.000–150.000","150.000–300.000","300.000–600.000","600.000–1 Mio.","Über 1 Mio."];
const employees = ["1","2–5","6–15","16–50","51–200","Über 200"];
const examples:Record<string,string> = {
  Handwerk:"Unser Betrieb wartet und repariert Heizungen. Übergeben werden das Team, die Ausrüstung und die laufenden Wartungsverträge.",
  Gastronomie:"Wir betreiben ein Tagescafé mit regelmäßigem Mittagsgeschäft. Übergeben werden Einrichtung, Team und der laufende Betrieb.",
  Produktion:"Wir fertigen Kleinserien aus Metall. Übergeben werden Maschinen, Aufträge und das eingearbeitete Team.",
};

type Prefill = {sector?:string;region?:string;successor?:string};

function Range({label,value,options,change}: {label:string;value:string;options:string[];change:(v:string)=>void}) {
  return <label>{label}<select value={value} onChange={(e)=>change(e.target.value)}>
    <option value="">Keine Angabe</option>
    {value && !options.includes(value) && <option>{value}</option>}
    {options.map(item=><option key={item}>{item}</option>)}
  </select></label>;
}

async function json(response:Response) {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Bitte versuchen Sie es erneut.");
  return result;
}

function Wizard({signedIn,paidEdit=false}: {signedIn:boolean;paidEdit?:boolean}) {
  const {draft,ready,restoreError,update,updateData,persist,reset,complete} = useWizard();
  const {detail:data,step,visibility,successor,photos} = draft;
  const router = useRouter();
  const [pending,setPending] = useState("");
  const [error,setError] = useState("");
  const [preview,setPreview] = useState(false);
  const [resetting,setResetting] = useState(false);
  const [confirmed,setConfirmed] = useState(false);
  const requiresReview = paidEdit && visibility === "public";
  const [suggestedText,setSuggestedText] = useState<string|null>(null);
  const [analysisOpen,setAnalysisOpen] = useState(false);
  const title = suggestedSellerTitle(data.category,data.region);
  const currency = data.country==="CH" ? "CHF" : "EUR";
  const analysis = analysisOpen ? previewListingAnalysis(data.category,data.description) : null;
  const hasDraft = data.category || data.title || data.description || draft.id || photos.length > 0;

  useEffect(() => {
    if (!ready || step !== 2) return;
    if (location.hash === "#analyse") {setAnalysisOpen(true);document.getElementById("analyse")?.scrollIntoView();}
    if (location.hash === "#fotos") document.getElementById("fotos")?.scrollIntoView();
  },[ready,step]);

  function go(next:number) {setError("");setPreview(false);update({step:next});}

  async function login(value=draft) {
    await persist(value);
    const back = new URL(location.pathname+location.search,location.origin);
    back.searchParams.set("wieder",value.key);
    router.push(`/login?redirect=${encodeURIComponent(back.pathname+back.search)}`);
  }

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (step < 3) {go(step+1);return;}
    if ((!paidEdit && (!data.category || !data.type_of_operation)) || !data.description.trim()) {go(1);return;}
    if (requiresReview && !confirmed) return;
    setError("");
    setPending("Entwurf wird gespeichert …");
    try {
      if (!signedIn) {await login();return;}
      const response = await fetch("/api/listings",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(paidEdit ? {
          edit_mode:"paid",listing_id:draft.id,seller_revision:draft.revision,title:data.title.trim() || title,description:data.description,
          confirm_public_edit:confirmed,photos_pending:draft.photoChanges,analysis_sections:draft.analysisSections,
        } : {...data,title:data.title.trim() || title,asking_price:data.price_confidential ? null : data.asking_price,
          listing_id:draft.id,draft_key:draft.key,seller_revision:draft.revision,successor_id:successor,photos_pending:draft.photoChanges,
          visibility:successor ? "private" : visibility,confirm_public:visibility==="public",analysis_sections:draft.analysisSections,
          ebitda:data.ebitda ? Number(data.ebitda) : null}),
      });
      if (response.status===401) {await login();return;}
      const saved = await json(response);
      const savedDraft = {...draft,id:saved.id,revision:saved.revision};
      update({id:saved.id,revision:saved.revision});
      await persist(savedDraft).catch(() => {});
      if (draft.photoChanges || saved.photosPending) {
        const images:string[] = [];
        let number=0;
        for (const photo of photos) {
          number+=1;
          if ("src" in photo) {images.push(photo.src);continue;}
          setPending(`Foto ${number} von ${photos.length} wird gespeichert …`);
          const photoResponse = await fetch(`/api/listing-photos/${saved.id}?image=${photo.id}&revision=${saved.revision}${paidEdit ? "&mode=paid" : ""}`,{
            method:"POST",body:photo.file,
          });
          if (photoResponse.status===401) {await login(savedDraft);return;}
          try {images.push((await json(photoResponse)).src);}
          catch (reason) {throw new Error(`Foto ${number} (${photo.name}) · ${reason instanceof Error ? reason.message : "Erneut versuchen."}`);}
        }
        const orderResponse = await fetch(`/api/listing-photos/${saved.id}`,{
          method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({images,revision:saved.revision,mode:paidEdit ? "paid" : "draft"}),
        });
        if (orderResponse.status===401) {await login(savedDraft);return;}
        await json(orderResponse);
      }
      await complete();
      router.push(paidEdit ? `/konto?bereich=inserate&gespeichert=${saved.id}` : `/einreichen/${saved.id}`);
    } catch (reason) {
      setError(reason instanceof Error && !/IndexedDB|quota|database/i.test(reason.message) ? reason.message : "Der lokale Entwurf konnte hier nicht gespeichert werden. Lassen Sie dieses Fenster geöffnet.");
    } finally {setPending("");}
  }

  return <div className="fd-page fd-seller-page"><div className="fd-wrap fd-seller-shell">
    <header className="fd-seller-head"><div><h1>{paidEdit ? "Inserat bearbeiten" : "Unternehmen anbieten"}</h1>{paidEdit ? <Link className="fd-text-link" href="/konto?bereich=inserate">Zurück zu meinen Inseraten</Link> : <p>Entwurf kostenlos · Einmalig 87 € bei Einreichung</p>}</div>
      <button className="fd-button fd-button-outline fd-seller-preview-toggle" type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}><Eye size={16}/> {preview ? "Formular" : "Vorschau"}</button></header>
    {!ready ? <p role="status">Entwurf wird geladen …</p> : <div className={`fd-seller-layout${preview ? " fd-seller-show-preview" : ""}`}>
      <form className="fd-card fd-form fd-seller-form" onSubmit={submit}>
        <div className="fd-seller-progress"><p>{step} von 3 · {paidEdit ? ["Text","Fotos und Analyse","Änderungen prüfen"][step-1] : labels[step-1]}</p><progress max={3} value={step} aria-label={`Schritt ${step} von 3`}/></div>
        {restoreError && <p role="status" className="fd-seller-subtle">{restoreError}</p>}
        {!paidEdit && hasDraft && !resetting && <div className="fd-seller-draft-note"><span>{draft.id ? "Gespeicherter Entwurf" : "Entwurf in diesem Browser"}</span><button type="button" className="fd-text-link" onClick={() => setResetting(true)}>Neu beginnen</button></div>}
        {resetting && <div className="fd-seller-draft-note"><span>Lokale Änderungen verwerfen?</span><button type="button" className="fd-text-link" onClick={() => {void reset();setResetting(false);}}>Neu beginnen</button><button type="button" className="fd-text-link" onClick={() => setResetting(false)}>Abbrechen</button></div>}
        {step===1 && <>
          {!paidEdit && <><div className="fd-field-row"><label>Branche<select required value={data.category} onChange={event => updateData({category:event.target.value})}><option value="">Bitte wählen</option>
            {data.category&&!CATEGORIES.includes(data.category)&&<option>{data.category}</option>}{CATEGORIES.map(sector => <option key={sector}>{sector}</option>)}
          </select></label>
          <label>Art der Übergabe<select required value={data.type_of_operation} onChange={event => updateData({type_of_operation:event.target.value as OperationType})}>
            <option value="">Bitte wählen</option>{Object.entries(saleTypes).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
          </select></label></div>
          <div className="fd-field-row"><label>Land<select value={data.country} onChange={event => updateData({country:event.target.value,region:""})}>
            {Object.entries(sellerCountries).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
          </select></label><label>Region<select value={data.region} onChange={event => updateData({region:event.target.value})}>
            <option value="">Region nicht nennen</option>{REGIONS_BY_COUNTRY[data.country]?.map(region => <option key={region}>{region}</option>)}
          </select></label></div>
          </>}
          <label>{paidEdit ? "Beschreibung" : "Was macht Ihr Betrieb und was möchten Sie übergeben?"}<textarea rows={5} required maxLength={5000} value={data.description}
            onChange={event => updateData({description:event.target.value})} placeholder={examples[data.category] || "Welche Leistungen bieten Sie an und was gehört zur Übergabe?"}/></label>
          {!paidEdit && <p className="fd-seller-subtle">Zwei Sätze reichen für den Entwurf. Firmennamen und Kontaktdaten können Sie später ergänzen.</p>}
          <label>Titel<input maxLength={120} value={data.title} onChange={event => updateData({title:event.target.value})} placeholder={title}/></label>
        </>}
        {step===2 && <>
          <SellerPhotoEditor photos={photos} onChange={next => update({photos:next,photoChanges:true})}/>
          {!paidEdit && <><label>Kaufpreis ({currency})<input type="number" min={1} max={1000000000} disabled={data.price_confidential} value={data.asking_price} onChange={event => updateData({asking_price:event.target.value})} placeholder="Auf Anfrage"/></label>
          <label className="fd-check"><input type="checkbox" checked={data.price_confidential} onChange={event => updateData({price_confidential:event.target.checked})}/>Preis nur auf Anfrage</label>
          <div className="fd-field-row"><Range label={`Jahresumsatz (${currency}), optional`} value={data.revenue_range} options={revenue} change={value => updateData({revenue_range:value})}/>
            <Range label="Teamgröße, optional" value={data.employees_range} options={employees} change={value => updateData({employees_range:value})}/></div>
          <details className="fd-seller-private"><summary>Mehr Angaben</summary><div className="fd-form">
            <p className="fd-seller-subtle">Diese Angaben bleiben privat.</p>
            <div className="fd-field-row"><label>Firmenname<input maxLength={160} value={data.company_name} onChange={event => updateData({company_name:event.target.value})}/></label>
              <label>Ort<input maxLength={120} value={data.city} onChange={event => updateData({city:event.target.value})}/></label></div>
            <Range label={`EBITDA (${currency})`} value={data.ebitda_range} options={ebitda} change={value => updateData({ebitda_range:value})}/>
          </div></details>
          <details className="fd-seller-private"><summary>Noch hilfreich für Interessenten</summary><div className="fd-form"><p>{data.category==="Gastronomie" ? "Wie lange läuft der Mietvertrag und kann er übernommen werden?" : "Wann ist die Übergabe möglich und wie lange können Sie bei der Einarbeitung helfen?"}</p>
            <label>Beschreibung ergänzen<textarea value={data.description} rows={4} maxLength={5000} onChange={event => updateData({description:event.target.value})}/></label></div></details>
          </>}
          <button type="button" className="fd-button fd-button-outline" onClick={() => setSuggestedText(data.description.trim().replace(/\s+([,.!?;:])/g,"$1").replace(/[^\S\n]{2,}/g," ").replace(/(^|[.!?]\s+)([a-zäöü])/g,(_match,prefix,letter) => prefix+letter.toUpperCase()))}>Text verbessern</button>
          {suggestedText!==null && <div className="fd-seller-analysis-option"><p className="fd-seller-subtle">Original</p><p>{data.description}</p>
            <label>Vorschlag bearbeiten<textarea value={suggestedText} rows={4} maxLength={5000} onChange={event => setSuggestedText(event.target.value)}/></label>
            <div className="fd-seller-actions"><button type="button" className="fd-button" onClick={() => {updateData({description:suggestedText});setSuggestedText(null);}}>Übernehmen</button>
              <button type="button" className="fd-text-link" onClick={() => setSuggestedText(null)}>Verwerfen</button></div></div>}
          <div id="analyse" className="fd-seller-analysis-option"><button type="button" className="fd-text-link" aria-expanded={analysisOpen} onClick={() => setAnalysisOpen(!analysisOpen)}>KI-Analyse hinzufügen</button>
            <p className="fd-seller-subtle">Zeigen Sie Interessenten, wie Ihr Betrieb arbeitet und was den Standort auszeichnet. In der Einreichung enthalten.</p>
            {analysis && <div className="fd-form"><p>Wählen Sie, welche vorbereiteten Hinweise im Inserat erscheinen sollen.</p>
              {[["summary","Branchenüberblick",analysis.summary],["transferPoints","Übergabe prüfen",analysis.transferPoints.join(" ")],["questions","Fragen zur Übernahme",analysis.questions.join(" ")]].map(([key,label,copy]) => <div key={key}>
                <label className="fd-check"><input type="checkbox" checked={draft.analysisSections.includes(key)} onChange={event => update({analysisSections:event.target.checked ? [...draft.analysisSections,key] : draft.analysisSections.filter(value => value!==key)})}/>{label}</label>
                <p className="fd-seller-subtle">{copy}</p>
              </div>)}
              <button type="button" className="fd-text-link" onClick={() => {update({analysisSections:[]});setAnalysisOpen(false);}}>Verwerfen</button>
            </div>}</div>
        </>}
        {step===3 && paidEdit && <div className="fd-form">
          {requiresReview ? <label className="fd-check"><input type="checkbox" required checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/>Ich bestätige, dass mein öffentliches Inserat bis zur erneuten Prüfung ausgeblendet wird.</label>
              : <p>Ihr Inserat bleibt privat.</p>}
          <p className="fd-seller-subtle">Ihre bezahlte Laufzeit gilt weiter.</p>
        </div>}
        {step===3 && !paidEdit && <>
          <fieldset className="fd-seller-visibility"><legend>Sichtbarkeit</legend>
            <label className="fd-check"><input type="radio" name="visibility" checked={visibility==="private" || Boolean(successor)} onChange={() => update({visibility:"private"})}/>Nur gezielt vorstellen</label>
            {successor ? <p className="fd-seller-subtle">Das ausgewählte Kaufgesuch bleibt mit diesem Entwurf verknüpft.</p>
              : <label className="fd-check"><input type="radio" name="visibility" checked={visibility==="public"} onChange={() => update({visibility:"public"})}/>Öffentlich nach Prüfung</label>}
          </fieldset>
          <SellerTerms/>
          <p>{visibility==="public" && !successor ? "Firmadeal prüft Ihr Inserat vor der Veröffentlichung." : "Sie wählen im Konto, wem Sie den Betrieb vorstellen."}</p>
          <p className="fd-seller-subtle">{signedIn ? "Im nächsten Abschnitt sehen Sie passende Kaufgesuche und öffnen die Zahlung." : "Melden Sie sich an, um den Entwurf zu speichern und die Zahlung zu öffnen."}</p>
          <PrivateSellerFields data={data}/>
        </>}
        {error && <p className="fd-error" role="alert">{error}</p>}
        <div className="fd-seller-actions">
          {step>1 && <button className="fd-button fd-button-outline" type="button" disabled={Boolean(pending)} onClick={() => go(step-1)}>Zurück</button>}
          <button className="fd-button" type="submit" disabled={Boolean(pending)}>{pending || (step===1 ? (paidEdit ? "Weiter zu Fotos und Analyse" : "Weiter zu Fotos und Preis") : step===2 ? "Weiter zur Vorschau" : error ? "Erneut versuchen" : paidEdit ? "Änderungen speichern" : signedIn ? "Speichern und zur Zahlung" : "Anmelden und Entwurf sichern")} <ArrowRight size={17}/></button>
        </div>
      </form>
      <aside className="fd-seller-preview-column"><p>Vorschau</p><SellerPreview data={data} photos={photos} analysisSections={draft.analysisSections} full={step===3}/></aside>
    </div>}
  </div></div>;
}

export default function SellerWizard({initial,signedIn,prefill}: {initial?:SellerSession;signedIn:boolean;prefill?:Prefill}) {
  return <WizardProvider initial={initial} prefill={prefill}><Wizard signedIn={signedIn} paidEdit={initial?.paidEdit}/></WizardProvider>;
}
