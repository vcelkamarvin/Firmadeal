"use client";

import { ChevronLeft, ChevronRight, Images, Store, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

type Props = {photos:string[];title:string;archived?:boolean;preview?:boolean};

export function ListingGallery({photos:images,title,archived=false,preview=false}:Props) {
  const [index,setIndex] = useState(0);
  const [dialogOpen,setDialogOpen] = useState(false);
  const [unavailable,setUnavailable] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLButtonElement|null>(null);
  const touch = useRef<number|null>(null);
  const photos = images.filter(src=>!unavailable.includes(src));
  const current = Math.min(index,photos.length-1);
  const many = photos.length > 1;

  function move(direction:number) {
    setIndex(value=>(Math.min(value,photos.length-1)+direction+photos.length)%photos.length);
  }

  function keys(event:KeyboardEvent) {
    if (!many || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  }

  function begin(event:PointerEvent) {
    if (event.pointerType === "touch") touch.current=event.clientX;
  }

  function end(event:PointerEvent) {
    if (touch.current !== null && many) {
      const delta=event.clientX-touch.current;
      if(Math.abs(delta)>42) move(delta<0?1:-1);
    }
    touch.current=null;
  }

  function show(trigger:HTMLButtonElement, photoIndex=current) {
    lastTrigger.current=trigger;
    setIndex(photoIndex);
    dialog.current?.showModal();
    setDialogOpen(true);
  }

  function closed() {
    setDialogOpen(false);
    (lastTrigger.current?.isConnected ? lastTrigger.current : opener.current)?.focus({preventScroll:true});
  }

  if (!photos.length) return <div className="fd-listing-photo-empty" aria-label="Kein Foto veröffentlicht" role="img"><Store aria-hidden="true" size={50} strokeWidth={1.2}/></div>;

  const illustrative = photos[current].startsWith("https://images.unsplash.com/");
  const image = (src:string, modal=false) => <Image src={src}
    alt={`${illustrative?"Symbolfoto":archived?"Archivfoto":"Inseratsfoto"} ${current+1} von ${photos.length} · ${title}`}
    fill unoptimized={preview || !["https://dgfradkmlelexoaayqfg.supabase.co/","https://images.unsplash.com/"].some(prefix=>src.startsWith(prefix))}
    onError={()=>setUnavailable(values=>values.includes(src)?values:[...values,src])}
    sizes={modal?"100vw":"(max-width: 760px) calc(100vw - 32px), (max-width: 1200px) 65vw, 840px"}
    loading={modal || current===0 ? "eager":"lazy"}/>;

  const controls = <div className="fd-listing-gallery-controls">
    <button type="button" onClick={()=>move(-1)} aria-label="Vorheriges Foto"><ChevronLeft aria-hidden="true" size={22}/></button>
    <output aria-live="polite" aria-label="Aktuelles Foto">{current+1} / {photos.length}</output>
    <button type="button" onClick={()=>move(1)} aria-label="Nächstes Foto"><ChevronRight aria-hidden="true" size={22}/></button>
  </div>;

  const previews = preview ? [] : photos.filter((_, position)=>position!==current).slice(0,4);
  return <section className="fd-listing-gallery" aria-label="Fotos zum Inserat" onKeyDown={keys}>
    <div className={previews.length ? "fd-listing-photo-layout fd-listing-photo-layout-multiple" : "fd-listing-photo-layout"}>
      <div className="fd-listing-gallery-frame" onPointerDown={begin} onPointerUp={end} onPointerCancel={()=>{touch.current=null;}}>
        {image(photos[current])}
        {illustrative&&<span className="fd-listing-photo-label">Symbolfoto</span>}
        {many && controls}
        {!preview&&<button ref={opener} className="fd-listing-gallery-expand" type="button" onClick={(event)=>show(event.currentTarget)}><Images aria-hidden="true" size={17}/>{many?`Alle ${photos.length} Fotos`:"Foto öffnen"}</button>}
      </div>
      {previews.length>0&&<div className="fd-listing-photo-previews" data-count={previews.length}>
        {previews.map(src=>{
          const position=photos.indexOf(src);
          return <button key={src} type="button" aria-label={`Foto ${position+1} öffnen`} onClick={event=>show(event.currentTarget,position)}>
            <Image src={src} alt="" fill sizes={previews.length<=3 ? "(min-width: 900px) 44vw, 1px" : "(min-width: 900px) 23vw, 1px"} loading="lazy"
              unoptimized={!["https://dgfradkmlelexoaayqfg.supabase.co/","https://images.unsplash.com/"].some(prefix=>src.startsWith(prefix))}
              onError={()=>setUnavailable(values=>values.includes(src)?values:[...values,src])}/>
          </button>;
        })}
      </div>}
    </div>
    {!preview&&<dialog ref={dialog} className="fd-listing-lightbox" aria-label="Fotogalerie" onClose={closed}>
      <button className="fd-listing-lightbox-close" onClick={()=>dialog.current?.close()} type="button" aria-label="Galerie schließen"><X aria-hidden="true" size={25}/></button>
      {dialogOpen&&<div className="fd-listing-lightbox-photo" onPointerDown={begin} onPointerUp={end} onPointerCancel={()=>{touch.current=null;}}>
        {image(photos[current],true)}{illustrative&&<span className="fd-listing-photo-label">Symbolfoto</span>}{many&&controls}
      </div>}
    </dialog>}
  </section>;
}
