"use client";

import { useCallback,useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import { ArrowRight } from "lucide-react";

type State = "ready"|"loading"|"embedded"|"checking"|"processing"|"paid";

export default function CheckoutButton({id,revision,returning,hasCheckout}: {id:string;revision:string;returning:boolean;hasCheckout:boolean}) {
  const router = useRouter();
  const [state,setState] = useState<State>(returning || hasCheckout ? "checking" : "ready");
  const [error,setError] = useState("");
  const [retryStatus,setRetryStatus] = useState(0);
  const [attempted,setAttempted] = useState(false);
  const target = useRef<HTMLDivElement>(null);
  const instance = useRef<StripeEmbeddedCheckout|null>(null);
  const active = useRef(true);
  const lock = useRef(false);
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  const request = useCallback(async (body:object,signal?:AbortSignal) => {
    const response = await fetch("/api/create-checkout-session",{method:"POST",signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({listingId:id,revision,...body})});
    const data = await response.json().catch(() => ({}));
    if (!response.ok && !["paid","processing"].includes(data.state)) throw new Error(data.error ?? "Die Zahlung ist vorübergehend nicht verfügbar.");
    return data;
  },[id,revision]);

  useEffect(() => {
    active.current=true;
    return () => {active.current=false;instance.current?.destroy();instance.current=null;};
  },[]);

  useEffect(() => {
    if (state !== "checking" && state !== "processing") return;
    const controller = new AbortController();
    let timer:ReturnType<typeof setTimeout>;
    let rounds=0;
    async function check() {
      try {
        const data = await request({statusOnly:true},controller.signal);
        if (controller.signal.aborted) return;
        if (data.state === "paid") {setState("paid");router.refresh();return;}
        if (data.state === "ready" || data.state === "open") {
          setState("ready");return;
        }
        setState("processing");
        if (++rounds < 9) timer = setTimeout(() => void check(),3500);
      } catch (reason) {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Der Zahlungsstatus ist vorübergehend nicht verfügbar.");
      }
    }
    void check();
    return () => {controller.abort();clearTimeout(timer);};
  },[state,request,retryStatus,router]);

  async function checkout(mode:"embedded"|"hosted") {
    if (lock.current || state !== "ready") return;
    lock.current=true;
    setError("");
    setAttempted(true);
    setState("loading");
    try {
      if (mode === "embedded" && !publishable) throw new Error("Die eingebettete Zahlung kann gerade nicht geladen werden.");
      const data = await request({mode});
      if (!active.current) return;
      if (data.state === "paid") {setState("paid");router.refresh();return;}
      if (data.state === "processing") {setState("processing");return;}
      if (mode === "hosted") {
        if (!data.url || new URL(data.url).origin !== "https://checkout.stripe.com") throw new Error("Die Zahlungsseite konnte nicht geöffnet werden.");
        window.location.assign(data.url);
        return;
      }
      if (typeof data.clientSecret !== "string") throw new Error("Die eingebettete Zahlung kann gerade nicht geladen werden.");
      const {loadStripe} = await import("@stripe/stripe-js/pure");
      const stripe = await loadStripe(publishable!);
      if (!stripe || !target.current || !active.current) throw new Error("Die eingebettete Zahlung kann gerade nicht geladen werden.");
      const embedded = await stripe.initEmbeddedCheckout({clientSecret:data.clientSecret,onComplete:() => {
        instance.current?.destroy();
        instance.current=null;
        setState("processing");
      }});
      if (!target.current || !active.current) {embedded.destroy();return;}
      instance.current=embedded;
      target.current.hidden=false;
      embedded.mount(target.current);
      setState("embedded");
    } catch (reason) {
      if (!active.current) return;
      instance.current?.destroy();
      instance.current=null;
      setError(reason instanceof Error ? reason.message : "Bitte versuchen Sie es erneut.");
      setState("ready");
    } finally {lock.current=false;}
  }

  return <div className="fd-form">
    {error && <p className="fd-error" role="alert">{error}</p>}
    {(state === "checking" || state === "processing" || state === "paid") && <div role="status" className="fd-form">
      <strong>{state === "paid" ? "Zahlung bestätigt" : "Zahlung wird geprüft"}</strong>
      {state !== "paid" && <button className="fd-text-link" type="button" onClick={() => {setError("");setRetryStatus(value => value+1);}}>Status erneut prüfen</button>}
    </div>}
    {state === "ready" && <button className="fd-button" type="button" onClick={() => void checkout("embedded")}>{attempted ? "Erneut versuchen" : "Zahlung öffnen"} <ArrowRight size={17}/></button>}
    {state === "ready" && (error || !publishable) && <button className="fd-text-link" type="button" onClick={() => void checkout("hosted")}>Zahlung alternativ auf Stripe öffnen</button>}
    {state === "loading" && <p role="status">Zahlung wird geladen …</p>}
    <div className="fd-seller-stripe" ref={target} hidden={state!=="embedded"}/>
    {state === "embedded" && <button className="fd-text-link" type="button" onClick={() => {instance.current?.destroy();instance.current=null;setState("checking");}}>Zahlungsformular schließen</button>}
  </div>;
}
