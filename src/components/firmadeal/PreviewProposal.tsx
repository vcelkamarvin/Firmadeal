"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function PreviewProposal({ id }: { id: string }) {
  const [shown,setShown] = useState(false);
  const [review,setReview] = useState(false);
  const [title,setTitle] = useState("");
  const [message,setMessage] = useState("");
  return <div className="fd-form">
    {!shown ? <button className="fd-button" onClick={()=>setShown(true)}>Betrieb vorschlagen <ArrowRight size={16} aria-hidden="true"/></button>
      : review ? <div className="fd-form">
        <h3 className="fd-small-title">Vorschau der Nachricht</h3>
        <p><strong>{title}</strong></p><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{message}</p>
        <button className="fd-text-link" onClick={()=>setReview(false)}>Nachricht bearbeiten</button>
      </div> : <form className="fd-form" onSubmit={(event)=>{event.preventDefault();setReview(true);}}>
        <label>Titel des Betriebs<input required value={title} onChange={(event)=>setTitle(event.target.value)} autoFocus maxLength={120}/></label>
        <label>Ihre Vorstellung<textarea required value={message} onChange={(event)=>setMessage(event.target.value)} minLength={10} maxLength={2000}
          placeholder="Was macht Ihren Betrieb aus und wie stellen Sie sich die Übergabe vor?"/></label>
        <button className="fd-button">Vorschau öffnen</button>
      </form>}
    <Link className="fd-text-link" href={"/sell?nachfolger="+id}>Betrieb im Inserat vorstellen <ArrowRight size={15} aria-hidden="true"/></Link>
  </div>;
}
