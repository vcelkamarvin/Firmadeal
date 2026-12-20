"use client";

import { useEffect, useState } from "react";

export function PreviewProposal({id}: {id:string}) {
  const [submitted,setSubmitted] = useState(false);
  const key = `firmadeal:preview-proposal:${id}`;
  useEffect(()=>{
    try { setSubmitted(Boolean(sessionStorage.getItem(key))); } catch { /* Draft storage may be blocked. */ }
  },[key]);
  return submitted ? <p role="status">Vorschlag gespeichert.</p> :
    <form className="fd-form" onSubmit={(event)=>{
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      sessionStorage.setItem(key,JSON.stringify({title:form.get("title"),message:form.get("message")}));
      setSubmitted(true);
    }}>
      <label>Titel des Betriebs<input name="title" required maxLength={120}/></label>
      <label>Ihre Vorstellung<textarea name="message" required minLength={10} maxLength={2000}
        placeholder="Beschreiben Sie Ihren Betrieb und wie Sie sich die Übergabe vorstellen."/></label>
      <button className="fd-button">Vorschlag speichern</button>
    </form>;
}
