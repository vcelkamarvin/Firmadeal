"use client"
import {useState,useRef,useEffect} from 'react'
import {track} from '../analytics'
import type {StripeEmbeddedCheckout} from '@stripe/stripe-js'
import s from './guide.module.css'
export function Measure(){
 useEffect(()=>{track("guide_visit");const el=document.getElementById("sample");if(!el||!window.IntersectionObserver)return;const w=new IntersectionObserver(([e])=>{if(e.isIntersecting){track('guide_sample');w.disconnect()}});w.observe(el);return ()=>w.disconnect()},[])
 return null
}
export function Checkout({free,mode}:{free:boolean;mode:"local"|"enabled"|"closed"}){
 const [step,set]=useState("start")
 const slot=useRef<HTMLDivElement>(null)
 const stripe=useRef<StripeEmbeddedCheckout|null>(null)
 const demo=mode==="local"
 useEffect(()=>()=>{stripe.current?.destroy();stripe.current=null},[])
 async function status(){
 const r=await fetch('/api/ebook/status',{cache:'no-store'});if(!r.ok)throw Error();return (await r.json()).state
 }
 async function verify(){
 stripe.current?.destroy();stripe.current=null;set("checking")
 try{for(let i=0;i<10;i++){const st=await status();if(st==='paid'){set('paid');track('guide_purchase');return}if(st!=='pending'){set(st);return}await new Promise(r=>setTimeout(r,1200))}set("waiting")}catch{set("error")}
 }
 async function buy(){
 if(demo){set("form");track("guide_simulation");return}
 set("busy")
 try{
 const st=await status()
 if(["paid","delivered","revoked","expired"].includes(st)){set(st);return}
 const res=await fetch("/api/ebook/checkout",{method:"POST"});if(!res.ok)throw Error()
 const {clientSecret,publicKey}=await res.json()
 const {loadStripe}=await import("@stripe/stripe-js/pure")
 const sdk=await loadStripe(publicKey);if(!sdk)throw Error()
 const box=await sdk.initEmbeddedCheckout({clientSecret,onComplete:()=>void verify()})
 if(!slot.current){box.destroy();return}
 stripe.current=box;set("form");box.mount(slot.current);track("guide_checkout")
 }catch{set("error")}
 }
 const busy=step==="busy"
 return <div className={s.offer} id="offer">
 <strong>{free?'Free':'$19.99'}</strong> &nbsp; 48 pages · PDF
 {mode==="closed"?<p>{free?'Email delivery is currently unavailable.':'Preview only. Checkout is closed.'} <a href="#sample">Read the sample</a></p>:<>
 {demo&&<small>Local simulation · No charge or outgoing email</small>}
 {free?step==="sent"?<p role="status">{demo?<a href="/api/guide/preview">Preview email &amp; PDF →</a>:'Check your inbox for all 48 pages.'}</p>:<form onSubmit={async e=>{
 e.preventDefault();if(busy)return;set('busy')
 try{const r=await fetch('/api/guide/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});if(!r.ok)throw Error();set("sent");track(demo?"guide_simulation":"guide_email")}catch{set('error')}
 }}>
 <input autoComplete="email" type="email" aria-label="Email address" name="email" maxLength={254} required placeholder="Email address"/><input type="hidden" name="website"/>
 <button disabled={busy}>{busy?'Preparing…':'Email me the free guide →'}</button><small>One email with the PDF. No subscription.</small></form>
 :<>
 {!demo&&<small>Stripe sandbox · Test payments only</small>}
 {["start","error","declined","expired","revoked","missing"].includes(step)&&<button onClick={buy}>Get the guide · $19.99 →</button>}
 <div ref={slot}/>
 {demo&&["form","declinedTest"].includes(step)&&<><button onClick={()=>set("paid")}>Simulate payment · $19.99</button><button onClick={()=>set("declinedTest")}>Test decline</button>{step==="declinedTest"&&<p role="alert">Payment declined. Try again.</p>}</>}
 {(busy||step==="checking")&&<p role="status">Checking payment…</p>}
 {step==="waiting"&&<button onClick={verify}>Check payment status</button>}
 {step==="paid"&&(demo?<p><a href="/api/guide/preview?pdf">Open all 48 pages →</a></p>:<form method="post" action="/api/ebook/download"><button>Download PDF</button></form>)}
 {step==="delivered"&&<p>Your download has already been used.</p>}
 {["revoked","declined","expired","missing"].includes(step)&&<p role="alert">No active download. Check the payment status.</p>}
 </>}
 {step==="error"&&<p role="alert">We couldn’t complete that step. Please try again.</p>}
 </>}
 </div>
}
