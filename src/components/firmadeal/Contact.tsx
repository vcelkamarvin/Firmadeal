"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function Contact({ listing, successor, choices, signedIn=true, resume=false, resumeToken, suggestion, recipient }: {
  listing?:string;successor?:string;choices?:{id:string;title:string}[];signedIn?:boolean;resume?:boolean;
  suggestion?:{value:string;sequence:number};recipient?:string;resumeToken?:string;
}) {
  const [picked,setPicked] = useState(listing ?? "");
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [pending,setPending] = useState(false);
  const [sent,setSent] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const currentMessage = useRef("");
  const applied = useRef(0);
  const busy = useRef(false);
  const router = useRouter();
  const draftKey = listing && !successor ? `firmadeal:contact:${listing}` : null;
  const resumeKey = draftKey ? `${draftKey}:verification` : null;

  useEffect(() => {
    if (!draftKey) return;
    try {
      let draft = sessionStorage.getItem(draftKey);
      if (resumeKey) {
        const verification: {token?:string;message?:string;expires?:number}|null = JSON.parse(localStorage.getItem(resumeKey) ?? "null");
        if (verification && (typeof verification.expires !== "number" || Date.now() >= verification.expires)) localStorage.removeItem(resumeKey);
        else if (signedIn && resumeToken && verification?.token === resumeToken && typeof verification.message === "string") {
          draft ??= verification.message;
          sessionStorage.setItem(draftKey,draft);
          localStorage.removeItem(resumeKey);
          const url = new URL(location.href);
          url.searchParams.delete("entwurf");
          history.replaceState(history.state,"",url);
        }
      }
      if (draft) {
        currentMessage.current = draft.slice(0,2000);
        setMessage(currentMessage.current);
      }
    } catch { /* The form remains available when draft storage is disabled. */ }
    if (resume) input.current?.focus();
  }, [draftKey,resume,resumeKey,resumeToken,signedIn]);

  useEffect(() => {
    if (!suggestion || suggestion.sequence <= applied.current || sent) return;
    applied.current = suggestion.sequence;
    if (currentMessage.current.split("\n").includes(suggestion.value)) return;
    const updated = [currentMessage.current,suggestion.value].filter(Boolean).join("\n");
    if (updated.length > 2000) {
      setError("Ihr Entwurf enthält bereits 2.000 Zeichen. Kürzen Sie ihn, um die Frage hinzuzufügen.");
      return;
    }
    currentMessage.current = updated;
    setMessage(updated);
    if (draftKey) try {sessionStorage.setItem(draftKey,updated);} catch {}
  },[draftKey,sent,suggestion]);

  function updateMessage(value:string) {
    currentMessage.current = value;
    setMessage(value);
    if (draftKey) try {sessionStorage.setItem(draftKey,value);} catch {}
  }

  function signIn() {
    if (!draftKey) return false;
    try {
      sessionStorage.setItem(draftKey,message);
    } catch {
      setError("Ihr Browser konnte den Entwurf nicht speichern. Kopieren Sie den Text vor der Anmeldung.");
      return false;
    }
    const query = new URLSearchParams({kontakt:"1"});
    if (resumeKey) {
      try {
        const token = crypto.randomUUID();
        localStorage.setItem(resumeKey,JSON.stringify({token,message,expires:Date.now()+60*60*1000}));
        query.set("entwurf",token);
      } catch { /* The same tab can still restore the session draft. */ }
    }
    router.push(`/login?redirect=${encodeURIComponent(`/listings/${listing}?${query}`)}`);
    return true;
  }

  async function submit(event:FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    setError("");
    if (!signedIn && draftKey) {
      signIn();
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      const result = await fetch("/api/nachfolge/kontakt", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({listing:picked,successor,body:message})});
      if (result.status === 401 && draftKey) {
        signIn();
        return;
      }
      if (result.status===403) {
        setError("Die Anfrage konnte jetzt nicht gesendet werden. Prüfen Sie Ihre bisherigen Nachrichten und versuchen Sie es später erneut.");
        return;
      }
      if (!result.ok) throw new Error();
      const {id} = await result.json();
      if (typeof id !== "string" || !id) throw new Error();
      if (draftKey) {
        try { sessionStorage.removeItem(draftKey); } catch { /* The message was sent. */ }
      }
      if (recipient) setSent(id);
      else router.push(`/konto/nachrichten/${id}`);
    } catch {setError("Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.");}
    finally {busy.current=false;setPending(false);}
  }
  if (sent) return <div className="fd-form"><p role="status">Anfrage zum Inserat „{recipient}“ gesendet.</p><Link className="fd-button" href={`/konto/nachrichten/${sent}`}>Gespräch öffnen</Link></div>;
  return <form className="fd-form" onSubmit={submit}>
    {choices && <label>Welchen Betrieb möchten Sie vorschlagen?<select value={picked} required onChange={(e) => setPicked(e.target.value)}>
      <option value="">Bitte wählen</option>{choices.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>}
    <label>{successor ? "Ihre Vorstellung" : "Ihre Nachricht"}
      <textarea ref={input} required minLength={10} maxLength={2000} value={message} onChange={(e) => updateMessage(e.target.value)}
        placeholder={successor ? "Beschreiben Sie Branche, Größenordnung und Ihre Pläne zur Übergabe." : "Was möchten Sie über den Betrieb wissen?"}/></label>
    {successor ? <p>Lassen Sie Firmennamen und Kontaktdaten weg.</p> : !signedIn
      ? <p>Ihr Entwurf bleibt bei der Anmeldung erhalten.</p>
      : recipient && <p>Die Anfrage erscheint im Firmadeal-Postfach des Anbieters.</p>}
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
