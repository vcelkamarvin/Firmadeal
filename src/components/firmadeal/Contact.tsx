"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function Contact({ listing, successor, choices, signedIn=true, resume=false }: {
  listing?:string;successor?:string;choices?:{id:string;title:string}[];signedIn?:boolean;resume?:boolean;
}) {
  const [picked,setPicked] = useState(listing ?? "");
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [pending,setPending] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const draftKey = listing && !successor ? `firmadeal:contact:${listing}` : null;

  useEffect(() => {
    if (!draftKey) return;
    try {
      const draft = sessionStorage.getItem(draftKey);
      if (draft) setMessage(draft);
    } catch { /* The form remains available when draft storage is disabled. */ }
    if (resume) input.current?.focus();
  }, [draftKey,resume]);

  function signIn() {
    if (!draftKey) return false;
    try {
      sessionStorage.setItem(draftKey,message);
    } catch {
      setError("Ihr Browser konnte den Entwurf nicht speichern. Kopieren Sie den Text vor der Anmeldung.");
      return false;
    }
    router.push(`/login?redirect=${encodeURIComponent(`/listings/${listing}?kontakt=1`)}`);
    return true;
  }

  async function submit(event:FormEvent) {
    event.preventDefault();
    setError("");
    if (!signedIn && draftKey) {
      signIn();
      return;
    }
    setPending(true);
    try {
      const result = await fetch("/api/nachfolge/kontakt", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({listing:picked,successor,body:message})});
      if (result.status === 401 && draftKey) {
        signIn();
        return;
      }
      if (!result.ok) throw new Error();
      const {id} = await result.json();
      if (draftKey) {
        try { sessionStorage.removeItem(draftKey); } catch { /* The message was sent. */ }
      }
      router.push(`/konto/nachrichten/${id}`);
    } catch {setError("Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.");}
    finally {setPending(false);}
  }
  return <form className="fd-form" onSubmit={submit}>
    {choices && <label>Welchen Betrieb möchten Sie vorschlagen?<select value={picked} required onChange={(e) => setPicked(e.target.value)}>
      <option value="">Bitte wählen</option>{choices.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>}
    <label>{successor ? "Ihre Vorstellung" : "Ihre Nachricht"}
      <textarea ref={input} required minLength={10} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)}
        placeholder={successor ? "Beschreiben Sie Branche, Größenordnung und Ihre Pläne zur Übergabe." : "Was möchten Sie über den Betrieb wissen?"}/></label>
    {successor ? <p>Lassen Sie Firmennamen und Kontaktdaten weg.</p> : !signedIn && <p>Ihr Entwurf bleibt bei der Anmeldung erhalten.</p>}
    {error && <p className="fd-error" role="alert">{error}</p>}
    <button className="fd-button" disabled={pending}>{pending ? "Wird gesendet…" : successor ? "Betrieb vorschlagen" : signedIn ? "Anfrage senden" : "Anmelden und fortfahren"}</button>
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
