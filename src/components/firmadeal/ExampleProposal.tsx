"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export function ExampleProposal() {
  const [step,setStep] = useState<"closed"|"compose"|"preview">("closed");
  const [title,setTitle] = useState("");
  const [message,setMessage] = useState("");

  return <aside className="fd-card fd-form" id="betrieb-vorschlagen" aria-labelledby="example-proposal-title">
    <h2 className="fd-small-title" id="example-proposal-title">Betrieb vorschlagen</h2>
    <p>Probieren Sie die Vorschau aus. Ihre Eingaben werden nicht versendet.</p>
    {step === "closed" ? <button className="fd-button" type="button" onClick={()=>setStep("compose")}>
      Betrieb vorschlagen <ArrowRight size={16} aria-hidden="true"/>
    </button> : step === "compose" ? <form className="fd-form" onSubmit={(event)=>{event.preventDefault();setStep("preview");}}>
      <label>Titel des Betriebs<input required value={title} onChange={(event)=>setTitle(event.target.value)} autoFocus maxLength={120}/></label>
      <label>Ihre Vorstellung<textarea required value={message} onChange={(event)=>setMessage(event.target.value)} minLength={10} maxLength={2000}
        placeholder="Was macht Ihren Betrieb aus und wie stellen Sie sich die Übergabe vor?"/></label>
      <button className="fd-button" type="submit">Vorschau öffnen</button>
    </form> : <div className="fd-form">
      <h3 className="fd-small-title">Vorschau der Nachricht</h3>
      <p className="fd-example-message"><strong>{title}</strong></p><p className="fd-example-message">{message}</p>
      <button className="fd-text-link" type="button" onClick={()=>setStep("compose")}>Nachricht bearbeiten</button>
    </div>}
  </aside>;
}
