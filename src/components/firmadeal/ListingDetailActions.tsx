"use client";

import Link from "next/link";
import { ArrowLeft, Share2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Contact, AccountAction } from "./Contact";

const listingCatalogueKey="firmadeal:listing-catalogue";
const catalogueRestoreKey="firmadeal:catalogue-restore";
const questionEvent="firmadeal:listing-question";

export function ListingCatalogueMarker({href}: {href:string}) {
  useEffect(()=>{
    try {
      const restore=JSON.parse(sessionStorage.getItem(catalogueRestoreKey)??"null");
      if (restore?.href===href && Number.isFinite(restore.scroll)) {
        sessionStorage.removeItem(catalogueRestoreKey);
        requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,restore.scroll)));
      }
    } catch {}
    function remember(event:MouseEvent) {
      if (!(event.target instanceof Element) || !event.target.closest('a[href^="/listings/"]')) return;
      try {sessionStorage.setItem(listingCatalogueKey,JSON.stringify({href,scroll:window.scrollY}));} catch {}
    }
    document.addEventListener("click",remember,{capture:true});
    return ()=>document.removeEventListener("click",remember,{capture:true});
  },[href]);
  return null;
}

function cataloguePath(value:string) {
  return /^\/listings(?:\/archiv)?(?:\?[^\\#]*)?$/.test(value);
}

export function ListingToolbar({id,title,archived,canSave}: {id:string;title:string;archived:boolean;canSave:boolean}) {
  const fallback=archived?"/listings#fruehere-inserate":"/listings";
  const [back,setBack]=useState(fallback);
  const [feedback,setFeedback]=useState("");
  useEffect(()=>{
    try {
      const saved=JSON.parse(sessionStorage.getItem(listingCatalogueKey)??"null");
      if (saved&&typeof saved.href==="string"&&cataloguePath(saved.href)) setBack(saved.href);
    } catch {}
  },[fallback]);

  function returnToResults() {
    try {
      const saved=sessionStorage.getItem(listingCatalogueKey);
      if (saved&&JSON.parse(saved)?.href===back) sessionStorage.setItem(catalogueRestoreKey,saved);
    } catch {}
  }

  async function share() {
    const url=new URL(`/listings/${id}`,location.origin).href;
    try {
      if(navigator.share){await navigator.share({title,url});return;}
      if(navigator.clipboard){await navigator.clipboard.writeText(url);setFeedback("Link kopiert.");return;}
      setFeedback(url);
    } catch (error) {
      if (!(error instanceof DOMException) || error.name!=="AbortError") setFeedback(url);
    }
  }

  return <nav className="fd-listing-toolbar" aria-label="Angebotsnavigation">
    <Link href={back} onClick={returnToResults}><ArrowLeft aria-hidden="true" size={16}/> <span>Zurück zu den Ergebnissen</span></Link>
    <div>{canSave&&<AccountAction endpoint="/api/nachfolge/merken" payload={{id}} label="Merken" completion="Gemerkt." forward={`/listings/${id}`}/>}
      <button type="button" onClick={()=>void share()}><Share2 aria-hidden="true" size={16}/> <span>Teilen</span></button></div>
    {feedback&&<p role="status">{feedback}</p>}
  </nav>;
}

function archiveStorageKey(id:string){return `firmadeal:archive-search:${id}`;}
function archiveQuestionKey(id:string){return `firmadeal:archive-questions:${id}`;}
function archiveQuestions(id:string):string[] {
  try {
    const saved=JSON.parse(sessionStorage.getItem(archiveQuestionKey(id))??"[]");
    return Array.isArray(saved) ? saved.filter(row=>typeof row==="string").slice(0,3) : [];
  } catch {return [];}
}

function ArchiveSearch({id,sector,region,signedIn,resume}: {id:string;sector:string;region:string;signedIn:boolean;resume:boolean}) {
  const [maximum,setMaximum]=useState("");
  const [frequency,setFrequency]=useState("off");
  const [questions,setQuestions]=useState<string[]>([]);
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState("");
  const busy=useRef(false);
  const router=useRouter();
  const storage=archiveStorageKey(id);
  const allOffers=new URLSearchParams({aktuell:"1",sector});
  if(region) allOffers.set("region",region);

  useEffect(()=>{
    try {
      const value=JSON.parse(sessionStorage.getItem(storage)??"null");
      if(typeof value?.maximum==="string")setMaximum(value.maximum);
      if(["off","weekly"].includes(value?.frequency))setFrequency(value.frequency);
    } catch {}
    function read(){setQuestions(archiveQuestions(id));}
    read();
    document.addEventListener(questionEvent,read);
    return ()=>document.removeEventListener(questionEvent,read);
  },[id,storage]);

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy.current)return;
    const query=new URLSearchParams(allOffers);
    if(maximum)query.set("max",maximum);
    const login=()=>{
      try{sessionStorage.setItem(storage,JSON.stringify({maximum,frequency}));}
      catch{setResult("Die Suche kann nach der Anmeldung erneut eingestellt werden.");}
      router.push(`/login?redirect=${encodeURIComponent(`/listings/${id}?suche=1`)}`);
    };
    if(!signedIn){login();return;}
    busy.current=true;
    setPending(true);
    setResult("");
    try{
      const response=await fetch("/api/nachfolge/suchen",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({href:`/listings?${query}`,frequency:frequency==="weekly"?frequency:undefined})});
      if(response.status===401){login();return;}
      if(!response.ok)throw new Error();
      try{sessionStorage.removeItem(storage);}catch{}
      setResult("Suche gespeichert.");
    }catch{setResult("Die Suche konnte nicht gespeichert werden. Versuchen Sie es erneut.");}
    finally{busy.current=false;setPending(false);}
  }
  return <form className="fd-form fd-listing-archive-form" onSubmit={(event)=>void submit(event)}>
    <p>{sector}{region&&` · ${region}`}</p>
    {region&&<label>Maximaler Kaufpreis <input type="number" min={1} max={1000000000} step={1} value={maximum} onChange={(event)=>setMaximum(event.target.value)} placeholder="Optional" autoFocus={resume}/></label>}
    {!!questions.length&&<details><summary>Gemerkte Fragen ({questions.length})</summary><ul>{questions.map(question=><li key={question}>{question}</li>)}</ul></details>}
    <label className="fd-check"><input type="checkbox" checked={frequency==="weekly"} onChange={(event)=>setFrequency(event.target.checked?"weekly":"off")}/> Wöchentlich per E-Mail informieren</label>
    <button className="fd-button" disabled={pending}>{pending?"Wird gespeichert…":signedIn?"Suche speichern":"Anmelden und Suche speichern"}</button>
    {result&&<p role="status">{result} {result==="Suche gespeichert."&&<Link href="/konto">Zum Konto →</Link>}</p>}
  </form>;
}

type InteractionProps={
  id:string;title:string;price:string;signedIn:boolean;archived:boolean;resume:boolean;sector:string;region:string;
  owner?:boolean;thread?:string;available:boolean;resumeToken?:string;children:ReactNode;
};

export function ListingInteraction({id,title,price,signedIn,archived,resume,resumeToken,sector,region,owner,thread,available,children}:InteractionProps) {
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [compact,setCompact]=useState(false);
  const [modal,setModal]=useState(false);
  const [question,setQuestion]=useState<{value:string;sequence:number}>();
  const sequence=useRef(0);
  const shortTrigger=useRef<HTMLButtonElement>(null);
  const lastFocus=useRef<HTMLElement|null>(null);
  const didResume=useRef(false);
  const router=useRouter();
  const editorTitle=archived?"Ähnlichen Betrieb suchen":"Nachricht schreiben";
  const link=owner?`/sell?entwurf=${id}`:thread?`/konto/nachrichten/${thread}`:null;
  const action=owner?"Inserat bearbeiten":thread?"Gespräch öffnen":editorTitle;
  const hasAction=Boolean(link)||available||archived;

  function restoreFocus() {
    requestAnimationFrame(()=>{
      const button=[lastFocus.current,trigger.current,shortTrigger.current].find(item=>item&&item.getClientRects().length);
      button?.focus({preventScroll:true});
    });
  }

  function focusEditor() {
    const panel=dialog.current;
    const element=panel?.querySelector<HTMLElement>("textarea,input")??panel?.querySelector<HTMLElement>("button,a");
    element?.focus({preventScroll:true});
  }

  function closeEditor() {
    dialog.current?.close();
    setModal(false);
    restoreFocus();
    if (history.state?.fdListingEditor===id) history.back();
  }

  useEffect(()=>{
    const bucket=matchMedia("(max-width: 760px), (max-height: 620px)");
    const resize=()=>{
      setCompact(bucket.matches);
      if(dialog.current?.matches(":modal")&&!bucket.matches){dialog.current.close();setModal(false);}
    };
    resize();
    bucket.addEventListener("change",resize);
    function back() {
      if (!bucket.matches || !dialog.current) return;
      if (history.state?.fdListingEditor===id) setModal(true);
      else if (dialog.current.matches(":modal")) {
        dialog.current.close();
        setModal(false);
        restoreFocus();
      }
    }
    window.addEventListener("popstate",back);
    return ()=>{bucket.removeEventListener("change",resize);window.removeEventListener("popstate",back);};
  },[id]);

  useEffect(()=>{
    const panel=dialog.current;
    if(!panel||link)return;
    if(!compact){
      panel.open=true;
      return;
    }
    if(!modal)panel.open=false;
    else if(!panel.matches(":modal")){
      panel.close();
      panel.showModal();
      requestAnimationFrame(focusEditor);
    }
  },[link,compact,modal]);

  useEffect(()=>{
    if(!resume||!compact||!hasAction||link||didResume.current)return;
    didResume.current=true;
    if(history.state?.fdListingEditor!==id)history.pushState({...history.state,fdListingEditor:id},"",location.href);
    setModal(true);
  },[id,resume,compact,hasAction,link]);

  useEffect(()=>{
    if(!modal||!window.visualViewport)return;
    const viewport=window.visualViewport;
    const fit=()=>{
      dialog.current?.style.setProperty("--fd-visual-viewport",`${viewport.height}px`);
      dialog.current?.style.setProperty("--fd-keyboard-offset",`${Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)}px`);
    };
    fit();
    viewport.addEventListener("resize",fit);
    viewport.addEventListener("scroll",fit);
    return ()=>{viewport.removeEventListener("resize",fit);viewport.removeEventListener("scroll",fit);};
  },[modal]);

  function openEditor() {
    if(link){router.push(link);return;}
    if(compact){
      lastFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
      if(!modal&&history.state?.fdListingEditor!==id)history.pushState({...history.state,fdListingEditor:id},"",location.href);
      setModal(true);
    } else {
      focusEditor();
    }
  }

  useEffect(()=>{
    function add(event:Event){
      const detail=(event as CustomEvent<{id:string;value:string}>).detail;
      if(!detail||detail.id!==id||link||!hasAction)return;
      if(!archived)setQuestion({value:detail.value,sequence:++sequence.current});
      if(compact){
        lastFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
        if(!modal&&history.state?.fdListingEditor!==id)history.pushState({...history.state,fdListingEditor:id},"",location.href);
        setModal(true);
      }else focusEditor();
    }
    document.addEventListener(questionEvent,add);
    return ()=>document.removeEventListener(questionEvent,add);
  },[id,link,archived,compact,modal,hasAction]);

  return <>
    <aside className="fd-listing-sidebar" id="kontakt" aria-label="Angebotsdaten und nächste Schritte">
      {children}
      {link?<Link className="fd-button" href={link}>{action}</Link>:hasAction?<>
        <button ref={shortTrigger} className="fd-button fd-listing-short-editor" onClick={openEditor} type="button"
          aria-haspopup="dialog" aria-controls="listing-editor">{action}</button>
        <dialog ref={dialog} id="listing-editor" className="fd-listing-editor" aria-label={editorTitle}
          onCancel={(event)=>{event.preventDefault();closeEditor();}}>
          <div className="fd-listing-editor-head"><h2>{editorTitle}</h2><button type="button" onClick={closeEditor} aria-label="Schließen"><X aria-hidden="true" size={22}/></button></div>
          {archived?<ArchiveSearch id={id} signedIn={signedIn} sector={sector} region={region} resume={resume}/>:
            <Contact listing={id} signedIn={signedIn} resume={resume} resumeToken={resumeToken} suggestion={question} recipient={title} />}
        </dialog></>:<p className="fd-listing-muted">Kontakt zurzeit nicht verfügbar.</p>}
    </aside>
    {hasAction&&!modal&&<div className="fd-listing-bottom"><span>{price}</span>
      <button ref={trigger} className="fd-button" type="button" onClick={openEditor}
        aria-haspopup={link?undefined:"dialog"} aria-controls={link?undefined:"listing-editor"}>{action}</button></div>}
  </>;
}

export function ListingQuestion({id,text,archived,label}: {id:string;text:string;archived:boolean;label?:string}) {
  const [added,setAdded]=useState(false);
  function add(){
    if (archived) {
      try {sessionStorage.setItem(archiveQuestionKey(id),JSON.stringify([...new Set([...archiveQuestions(id),text])].slice(0,3)));} catch {}
    }
    document.dispatchEvent(new CustomEvent(questionEvent,{detail:{id,value:text}}));
    setAdded(true);
  }
  return <button type="button" className="fd-text-link" onClick={add}>
    {added?"Hinzugefügt":label ?? (archived?"Für ähnliche Betriebe merken":"In Nachricht übernehmen")}
  </button>;
}
