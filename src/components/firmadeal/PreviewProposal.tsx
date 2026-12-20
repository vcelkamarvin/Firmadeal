"use client";

import { useState } from "react";

export function PreviewProposal() {
  const [submitted,setSubmitted] = useState(false);
  return submitted ? <p role="status">Vorschlag gespeichert.</p> :
    <form className="fd-form" onSubmit={(event)=>{event.preventDefault();setSubmitted(true);}}>
      <label>Titel des Betriebs<input name="title" required maxLength={120}/></label>
      <label>Ihre Vorstellung<textarea name="message" required minLength={10} maxLength={2000}
        placeholder="Beschreiben Sie Ihren Betrieb und wie Sie sich die Übergabe vorstellen."/></label>
      <button className="fd-button">Vorschlag speichern</button>
    </form>;
}
