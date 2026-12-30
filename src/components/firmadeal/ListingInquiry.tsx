"use client";

import { beginInquiry, inquiryHeaders } from "@/lib/firmadeal-pixel";

import Link from "next/link";
import "./listing-inquiry.css";
import { useEffect, useRef, useState, type FormEvent } from "react";

type Suggestion = {value:string;sequence:number};

// Scroll without changing the address. Fragment URLs intentionally disable measurement.
export function BuyerContactJump() {
  return <button type="button" className="fd-button fd-buyer-jump" aria-controls="betrieb-vorschlagen"
    onClick={()=>{
      const form=document.getElementById("betrieb-vorschlagen");
      if (!form) return;
      form.scrollIntoView({block:"start"});
      form.querySelector<HTMLElement>("textarea, [role=status]")?.focus({preventScroll:true});
    }}>Nachricht schreiben</button>;
}

export function ListingInquiry({id,archived,currency,isLease,email,suggestion,resumeToken,target="listing"}: {
  target?:"listing"|"buyer"|"team";id:string;archived?:boolean;currency:string;isLease:boolean;email?:string;suggestion?:Suggestion;resumeToken?:string;
}) {
  const messageField = useRef<HTMLTextAreaElement>(null);
  const [error,setError] = useState("");
  const [ready,setReady] = useState(false);
  const [pending,setPending] = useState(false);
  const [delivery,setDelivery] = useState("");
  const attempt = useRef<{key:string;content:string}|null>(null);
  const busy = useRef(false);
  const applied = useRef(0);

  useEffect(()=>{
    setReady(true);
    if (target!=="listing") return;
    try {
      const key = `firmadeal:contact:${id}`;
      let draft = sessionStorage.getItem(key);
      if (resumeToken) {
        const resumeKey = `${key}:verification`;
        const verification = JSON.parse(localStorage.getItem(resumeKey)??"null");
        if (verification?.token===resumeToken && verification.expires>Date.now() && typeof verification.message==="string") {
          draft ??= String(verification.message);
          sessionStorage.setItem(key,draft);
          localStorage.removeItem(resumeKey);
          const url = new URL(location.href);
          url.searchParams.delete("entwurf");
          history.replaceState(history.state,"",url);
        }
      }
      if (draft && messageField.current && !messageField.current.value) messageField.current.value=draft.slice(0,2000);
    } catch { /* The form remains available when draft storage is disabled. */ }
  },[id,resumeToken,target]);

  useEffect(()=>{
    if (!suggestion || suggestion.sequence<=applied.current || delivery) return;
    applied.current=suggestion.sequence;
    const field=messageField.current;
    if (!field || field.value.split("\n").includes(suggestion.value)) return;
    const updated=[field.value,suggestion.value].filter(Boolean).join("\n");
    if (updated.length<=2000) field.value=updated;
    else setError("Kürzen Sie Ihre Nachricht, um die Frage hinzuzufügen.");
  },[suggestion,delivery]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const fields = new FormData(event.currentTarget);
    const sender_email = String(fields.get("email")??"").trim();
    const sender_phone = String(fields.get("phone")??"").trim();
    const offer_amount = String(fields.get("offer")??"").trim();
    const message = String(fields.get("message")??"").trim();
    if (!sender_email && !sender_phone) {setError("Geben Sie eine E-Mail-Adresse oder Telefonnummer für die Antwort an.");return;}
    if (!message && !offer_amount) {setError("Schreiben Sie eine Nachricht oder machen Sie einen Preisvorschlag.");return;}
    setError("");
    busy.current=true;
    setPending(true);
    try {
      const destination = target==="buyer" ? {successor_id:id} : target==="team" ? {example_id:id} : {listing_id:id};
      const payload = {...destination,sender_email,sender_phone,offer_amount,message,website:fields.get("website")};
      const content = JSON.stringify(payload);
      const key = attempt.current?.content===content ? attempt.current.key : crypto.randomUUID();
      attempt.current={key,content};
      const recordLead = beginInquiry();
      const response = await fetch("/api/inquiries",{
        method:"POST",headers:inquiryHeaders(),body:JSON.stringify({...payload,requestId:key}),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(typeof result.error==="string"?result.error:"Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.");
        return;
      }
      if (target==="listing") try {sessionStorage.removeItem(`firmadeal:contact:${id}`);} catch {}
      if (result.ok === true && (result.delivery === "active" || result.delivery === "archive" || result.delivery === "buyer")) recordLead(key,result.receipt);
      setDelivery(result.delivery);
    } catch {
      setError("Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.");
    } finally {busy.current=false;setPending(false);}
  }

  if (delivery) return <div className="fd-listing-inquiry-sent" role="status" tabIndex={-1} ref={element=>element?.focus({preventScroll:true})}>
    <strong>Anfrage eingegangen</strong>
    <p>{delivery==="buyer" ? "Ihre Nachricht liegt im Postfach der suchenden Person."
      : delivery==="team" ? "Firmadeal hat Ihre Anfrage nach ähnlichen Kaufgesuchen erhalten."
      : delivery==="archive"?"Das Firmadeal-Team prüft, ob der Betrieb noch verfügbar ist.":"Ihre Anfrage zum Betrieb wurde gespeichert. Der Anbieter erhält sie per E-Mail."}</p>
  </div>;

  return <form method="post" data-clarity-mask="true" className="fd-form fd-listing-inquiry" onInput={()=>{if(error)setError("");}} onSubmit={(event)=>void submit(event)}>
    <p>{target==="buyer" ? "Ihre Nachricht und Kontaktdaten gehen direkt an die suchende Person."
      : target==="team" ? "Dieses Profil ist fiktiv. Fragen Sie das Firmadeal-Team nach passenden Käufern."
      : archived?"Firmadeal prüft, ob der Betrieb noch verfügbar ist.":"Schreiben Sie dem Anbieter direkt. Ohne Anmeldung."}</p>
    <label>Nachricht <textarea name="message" ref={messageField} maxLength={2000}
      placeholder={target==="team" ? "Wer sucht einen Betrieb wie meinen?"
        : target==="buyer" ? "Ich biete einen Betrieb in Ihrer Region an …"
        : archived ? "Ist der Betrieb noch zu haben?" : "Was möchten Sie über den Betrieb wissen?"}/></label>
    <label>E-Mail <input type="email" name="email" autoComplete="email" maxLength={254} defaultValue={email} placeholder="name@beispiel.de"/></label>
    <div className="fd-inquiry-pair">
      <label>Telefon <input type="tel" name="phone" autoComplete="tel" maxLength={50} placeholder="+49 …"/></label>
      <label>{isLease?"Pachtvorschlag":"Preisvorschlag"} ({currency}) <input type="number" name="offer" inputMode="numeric"
        min={1} max={1_000_000_000} step={1} placeholder="Optional"/></label>
    </div>
    <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    {error&&<p className="fd-error" role="alert">{error}</p>}
    <button className="fd-button" disabled={!ready || pending}>{pending?"Wird gesendet…":target==="team"?"Firmadeal anfragen":"Anfrage senden"}</button>
    <p className="fd-inquiry-privacy">E-Mail oder Telefon genügt. <Link href="/datenschutz">Datenschutz</Link></p>
  </form>;
}
