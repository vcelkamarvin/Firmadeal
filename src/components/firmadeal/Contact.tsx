"use client";

import { beginInquiry, inquiryHeaders } from "@/lib/firmadeal-pixel";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function Contact({successor,choices}: {successor:string;choices:{id:string;title:string}[]}) {
  const [picked,setPicked] = useState("");
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [pending,setPending] = useState(false);
  const busy = useRef(false);
  const router = useRouter();

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current=true;
    setError("");
    setPending(true);
    try {
      const recordLead = beginInquiry();
      const result = await fetch("/api/nachfolge/kontakt", {method:"POST",headers:inquiryHeaders(),
        body:JSON.stringify({listing:picked,successor,body:message})});
      if (result.status===403) {
        setError("Die Anfrage konnte jetzt nicht gesendet werden. Prüfen Sie Ihre bisherigen Nachrichten und versuchen Sie es später erneut.");
        return;
      }
      if (!result.ok) throw new Error();
      const {id,receipt} = await result.json();
      if (typeof id !== "string" || !id) throw new Error();
      recordLead(id,receipt);
      router.push(`/konto/nachrichten/${id}`);
    } catch {setError("Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.");}
    finally {busy.current=false;setPending(false);}
  }
  return <form className="fd-form" onSubmit={submit}>
    <label>Welchen Betrieb möchten Sie vorschlagen?<select value={picked} required onChange={(event)=>setPicked(event.target.value)}>
      <option value="">Bitte wählen</option>{choices.map((item)=><option value={item.id} key={item.id}>{item.title}</option>)}
    </select></label>
    <label>Ihre Vorstellung
      <textarea required minLength={10} maxLength={2000} value={message} onChange={(event)=>setMessage(event.target.value)}
        placeholder="Beschreiben Sie Branche, Größenordnung und Ihre Pläne zur Übergabe."/>
    </label>
    <p>Lassen Sie Firmennamen und Kontaktdaten weg.</p>
    {error&&<p className="fd-error" role="alert">{error}</p>}
    <button className="fd-button" disabled={pending}>{pending?"Wird gesendet…":"Betrieb vorschlagen"}</button>
  </form>;
}

export function Reply({ thread, pending }: {thread:string;pending:boolean}) {
  const [message,setMessage] = useState("");
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const router = useRouter();

  async function send(action:string) {
    setSaving(true);
    setError("");
    try {
      const result = await fetch("/api/nachfolge/antwort",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({thread,action,body:message})});
      if (!result.ok) throw new Error();
      setMessage("");
      router.refresh();
    } catch {setError("Die Änderung konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.");}
    finally {setSaving(false);}
  }

  return <form className="fd-form" onSubmit={(event) => {event.preventDefault();void send("reply");}}>
    <label>Ihre Antwort<textarea required minLength={10} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)}/></label>
    {error && <p className="fd-error" role="alert">{error}</p>}
    <div className="fd-actions"><button className="fd-button" disabled={saving}>{pending ? "Annehmen und antworten" : "Antwort senden"}</button>
      {pending && <button className="fd-button fd-button-outline" type="button" disabled={saving} onClick={() => send("decline")}>Ablehnen</button>}
      <button className="fd-button fd-button-outline" type="button" disabled={saving} onClick={() => send("block")}>Kontakt blockieren</button></div>
  </form>;
}

export function AccountAction({ endpoint, method = "POST", payload, label, completion, forward }: {
  endpoint:string;method?:string;payload?:Record<string,unknown>;label:string;completion:string;forward?:string;
}) {
  const [state,setState] = useState("");
  const [pending,setPending] = useState(false);
  const router = useRouter();
  async function run() {
    setPending(true);
    try {
      const response = await fetch(endpoint,{method,headers:{"Content-Type":"application/json"},body:payload ? JSON.stringify(payload) : undefined});
      if (response.status === 401 && forward) {window.location.assign(`/login?redirect=${encodeURIComponent(forward)}`);return;}
      if (!response.ok) throw new Error();
      setState(completion);
      router.refresh();
    } catch {setState("Die Änderung konnte nicht gespeichert werden.");}
    finally {setPending(false);}
  }
  return <div><button className="fd-button fd-button-outline" type="button" onClick={run} disabled={pending}>{label}</button>
    {state && <p role="status">{state}</p>}</div>;
}
