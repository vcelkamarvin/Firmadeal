"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export default function CheckoutButton({id}: {id:string}) {
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  async function checkout() {
    if(pending)return;
    setPending(true);
    setError("");
    try {
      const response=await fetch("/api/create-checkout-session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({listingId:id})});
      const data=await response.json();
      if(response.status===409 && data.error==="already_paid"){window.location.assign("/konto");return;}
      if(!response.ok || !data.url)throw new Error(data.error ?? "Die Zahlung konnte nicht vorbereitet werden.");
      window.location.assign(data.url);
    }catch(reason){setError(reason instanceof Error ? reason.message : "Bitte versuchen Sie es erneut.");}
    finally{setPending(false);}
  }
  return <div className="fd-form">{error&&<p className="fd-error" role="alert">{error}</p>}
    <button className="fd-button" onClick={checkout} disabled={pending}>{pending ? "Wird geöffnet…" : "Weiter zu Stripe"} <ArrowRight size={17}/></button>
  </div>;
}
