"use client";

import { Building2 } from "lucide-react";
import { money } from "@/lib/firmadeal-format";
import { previewListingAnalysis } from "@/lib/firmadeal-analysis-preview";
import type { WizardData } from "@/lib/types";
import type { SellerPhoto } from "@/lib/seller-media";
import { SellerPhotoImage } from "./SellerPhotoEditor";

export const sellerCountries:Record<string,string> = {DE:"Deutschland",AT:"Österreich",CH:"Schweiz"};

export function suggestedSellerTitle(category:string,region:string) {
  const names:Record<string,string> = {Handwerk:"Handwerksbetrieb",Produktion:"Produktionsbetrieb",Einzelhandel:"Einzelhandelsgeschäft",Gastronomie:"Gastronomiebetrieb",Dienstleistungen:"Dienstleistungsbetrieb"};
  const name = names[category] || (category ? `Unternehmen im Bereich ${category}` : "Unternehmen zur Übernahme");
  return region ? `${name} · ${region}` : name;
}

export function SellerPreview({data,photos,analysisSections=[],full=false}: {
  data:Partial<WizardData>;photos:SellerPhoto[];analysisSections?:string[];full?:boolean;
}) {
  const title = data.title || suggestedSellerTitle(data.category ?? "",data.region ?? "");
  const price = data.asking_price && !data.price_confidential ? money(Number(data.asking_price),data.country==="CH" ? "CHF" : "EUR") : "Auf Anfrage";
  const analysis = analysisSections.length ? previewListingAnalysis(data.category ?? "",data.description ?? "") : null;
  return <article className="fd-seller-preview" aria-label="Inseratsvorschau">
    <div className="fd-seller-preview-cover">{photos[0] ? <SellerPhotoImage photo={photos[0]} alt="Titelfoto des Betriebs"/> : <Building2 size={40} strokeWidth={1} aria-hidden="true"/>}</div>
    {full && photos.length>1 && <div className="fd-seller-preview-gallery">{photos.slice(1).map((photo,index) => <SellerPhotoImage key={photo.id} photo={photo} alt={`Inseratsfoto ${index+2}`}/>)}</div>}
    <div className="fd-seller-preview-body">
      <p className="fd-seller-subtle">{[data.category,data.region || sellerCountries[data.country ?? "DE"]].filter(Boolean).join(" · ")}</p>
      <h2>{title}</h2>
      <dl className="fd-seller-preview-facts">
        <div><dt>Kaufpreis</dt><dd>{price}</dd></div>
        {data.revenue_range && <div><dt>Jahresumsatz</dt><dd>{data.revenue_range}</dd></div>}
        {data.employees_range && <div><dt>Team</dt><dd>{data.employees_range}</dd></div>}
      </dl>
      {full && data.asking_price && !data.price_confidential && data.asking_price_note &&
        <p className="fd-seller-description"><strong>Zum Kaufpreis</strong><br/>{data.asking_price_note}</p>}
      {data.description && <p className={full ? "fd-seller-description" : "fd-seller-preview-short"}>{data.description}</p>}
      {full && data.operating_summary && <p className="fd-seller-description"><strong>Geschäftsmodell</strong><br/>{data.operating_summary}</p>}
      {full && analysis && <div className="fd-seller-analysis-preview">
        <h3>Branchenanalyse</h3>
        {analysisSections.includes("summary") && <p>{analysis.summary}</p>}
        {analysisSections.includes("transferPoints") && <ul>{analysis.transferPoints.map(item => <li key={item}>{item}</li>)}</ul>}
        {analysisSections.includes("questions") && <ul>{analysis.questions.map(item => <li key={item}>{item}</li>)}</ul>}
      </div>}
    </div>
  </article>;
}

export function PrivateSellerFields({data}: {data:Partial<WizardData>}) {
  const values = [
    ["Firmenname",data.company_name],["Ort",data.city],["EBITDA",data.ebitda_range || data.ebitda],
    ["E-Mail für Rückfragen",data.contact_email],["Telefon für Rückfragen",data.phone],
  ].filter(([,value]) => Boolean(value));
  if (!values.length) return null;
  return <details className="fd-seller-private"><summary>Private Angaben zur Einreichung</summary><dl>
    {values.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl></details>;
}
