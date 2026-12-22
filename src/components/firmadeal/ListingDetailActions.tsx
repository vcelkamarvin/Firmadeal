"use client";

import Link from "next/link";
import { ArrowLeft, Share2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AccountAction } from "./Contact";
import { ListingInquiry } from "./ListingInquiry";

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

type InteractionProps={
  id:string;price:string;currency:string;isLease:boolean;email?:string;archived:boolean;resume:boolean;
  owner:boolean;thread?:string;resumeToken?:string;children:ReactNode;
};

export function ListingInteraction({id,price,currency,isLease,email,archived,resume,resumeToken,owner,thread,children}:InteractionProps) {
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [compact,setCompact]=useState(false);
  const [modal,setModal]=useState(false);
  const [question,setQuestion]=useState<{value:string;sequence:number}>();
  const sequence=useRef(0);
  const shortTrigger=useRef<HTMLButtonElement>(null);
  const lastFocus=useRef<HTMLElement|null>(null);
  const didResume=useRef(false);
  const focusQuestion=useRef(false);
  const router=useRouter();
  const editorTitle=archived?"Verfügbarkeit anfragen":"Anbieter kontaktieren";
  const ownerLink=owner?`/sell?entwurf=${id}`:null;
  const action=owner?"Inserat bearbeiten":editorTitle;

  function restoreFocus() {
    requestAnimationFrame(()=>{
      const button=[lastFocus.current,trigger.current,shortTrigger.current].find(item=>item&&item.getClientRects().length);
      button?.focus({preventScroll:true});
    });
  }

  function focusEditor(selector:string) {
    dialog.current?.querySelector<HTMLElement>(selector)?.focus();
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
    if(!panel||owner)return;
    if(!compact){
      panel.open=true;
      return;
    }
    if(!modal)panel.open=false;
    else if(!panel.matches(":modal")){
      panel.close();
      panel.showModal();
      if (focusQuestion.current) requestAnimationFrame(()=>focusEditor("textarea"));
      focusQuestion.current=false;
    }
  },[owner,compact,modal]);

  useEffect(()=>{
    if(!resume||!compact||owner||didResume.current)return;
    didResume.current=true;
    if(history.state?.fdListingEditor!==id)history.pushState({...history.state,fdListingEditor:id},"",location.href);
    setModal(true);
  },[id,resume,compact,owner]);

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
    if(ownerLink){router.push(ownerLink);return;}
    if(compact){
      lastFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
      if(!modal&&history.state?.fdListingEditor!==id)history.pushState({...history.state,fdListingEditor:id},"",location.href);
      setModal(true);
    } else {
      focusEditor('input[type="email"]');
    }
  }

  useEffect(()=>{
    function add(event:Event){
      const detail=(event as CustomEvent<{id:string;value:string}>).detail;
      if(!detail||detail.id!==id||owner)return;
      setQuestion({value:detail.value,sequence:++sequence.current});
      if(compact){
        lastFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
        if(!modal&&history.state?.fdListingEditor!==id)history.pushState({...history.state,fdListingEditor:id},"",location.href);
        setModal(true);
        focusQuestion.current=true;
        if (modal) focusEditor("textarea");
      }else focusEditor("textarea");
    }
    document.addEventListener(questionEvent,add);
    return ()=>document.removeEventListener(questionEvent,add);
  },[id,owner,compact,modal]);

  return <>
    <aside className="fd-listing-sidebar" id="kontakt" aria-label="Angebotsdaten und nächste Schritte">
      {children}
      {ownerLink?<Link className="fd-button" href={ownerLink}>{action}</Link>:<>
        <button ref={shortTrigger} className="fd-button fd-listing-short-editor" onClick={openEditor} type="button"
          aria-haspopup="dialog" aria-controls="listing-editor">{action}</button>
        <dialog ref={dialog} id="listing-editor" className="fd-listing-editor" aria-label={editorTitle}
          onCancel={(event)=>{event.preventDefault();closeEditor();}}>
          <div className="fd-listing-editor-head"><h2>{editorTitle}</h2><button type="button" onClick={closeEditor} aria-label="Schließen"><X aria-hidden="true" size={22}/></button></div>
          <ListingInquiry id={id} archived={archived} currency={currency} isLease={isLease} email={email} resumeToken={resumeToken} suggestion={question}/>
        </dialog>
        {thread&&<Link className="fd-listing-text-link fd-listing-existing-thread" href={`/konto/nachrichten/${thread}`}>Bisheriges Gespräch öffnen</Link>}
      </>}
    </aside>
    {!modal&&<div className="fd-listing-bottom"><span>{price}</span>
      <button ref={trigger} className="fd-button" type="button" onClick={openEditor}
        aria-haspopup={ownerLink?undefined:"dialog"} aria-controls={ownerLink?undefined:"listing-editor"}>{action}</button></div>}
  </>;
}

export function ListingQuestion({id,text,label}: {id:string;text:string;label?:string}) {
  const [added,setAdded]=useState(false);
  function add(){
    document.dispatchEvent(new CustomEvent(questionEvent,{detail:{id,value:text}}));
    setAdded(true);
  }
  return <button type="button" className="fd-text-link" onClick={add}>
    {added?"Hinzugefügt":label ?? "In Nachricht übernehmen"}
  </button>;
}
