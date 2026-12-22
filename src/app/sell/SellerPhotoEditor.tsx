"use client";

import { useEffect,useRef,useState } from "react";
import { Camera,ImagePlus } from "lucide-react";
import { sellerPhotoInputLimit,sellerPhotoLimit,type SellerPhoto } from "@/lib/seller-media";

const inputTypes = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";

export function SellerPhotoImage({photo,alt}: {photo:SellerPhoto;alt:string}) {
  const [objectURL,setObjectURL] = useState("");
  useEffect(() => {
    if (!("file" in photo)) return;
    const url = URL.createObjectURL(photo.file);
    setObjectURL(url);
    return () => URL.revokeObjectURL(url);
  },[photo]);
  const src = "src" in photo ? photo.src : objectURL;
  // Blob previews and owner-protected URLs are delivered directly by the browser.
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={alt}/> : null;
}

async function resized(file:Blob,rotate=false,crop=false) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (!width || !height || width*height > 48_000_000) throw new Error("Bildauflösung zu groß");
    const cropW = crop ? Math.min(width,height*4/3) : width;
    const cropH = crop ? Math.min(height,width*3/4) : height;
    const ratio = Math.min(1,1920/(rotate ? cropH : cropW),1440/(rotate ? cropW : cropH));
    const w = Math.max(1,Math.round(cropW*ratio));
    const h = Math.max(1,Math.round(cropH*ratio));
    const canvas = document.createElement("canvas");
    canvas.width = rotate ? h : w;
    canvas.height = rotate ? w : h;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Bildbearbeitung nicht verfügbar");
    if (rotate) {context.translate(h,0);context.rotate(Math.PI/2);}
    context.drawImage(image,(width-cropW)/2,(height-cropH)/2,cropW,cropH,0,0,w,h);
    const blob = await new Promise<Blob|null>(resolve => canvas.toBlob(resolve,"image/webp",0.84));
    if (!blob || blob.size > sellerPhotoInputLimit) throw new Error("Bilddatei zu groß");
    return blob;
  } finally {URL.revokeObjectURL(url);}
}

type Problem = { file:File; reason:string };

export default function SellerPhotoEditor({photos,onChange,onBusy}: {photos:SellerPhoto[];onBusy:(busy:boolean)=>void;onChange:(photos:SellerPhoto[])=>void}) {
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const dragging = useRef<string|null>(null);
  const busy = useRef(false);
  const [status,setStatus] = useState("");
  const [error,setError] = useState("");
  const [problems,setProblems] = useState<Problem[]>([]);

  async function add(files:File[]) {
    if (!files.length || busy.current) return;
    busy.current = true;onBusy(true);
    setError("");
    setStatus("Fotos werden vorbereitet …");
    const added:SellerPhoto[] = [];
    const failed:Problem[] = [];
    if (files.length > sellerPhotoLimit - photos.length) setError("Sie können bis zu 12 Fotos hinzufügen.");
    for (const file of files.slice(0,sellerPhotoLimit-photos.length)) {
      if (file.size > 20_000_000) {failed.push({file,reason:"Datei größer als 20 MB."});continue;}
      if (!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name) && !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) {
        failed.push({file,reason:"Bitte wählen Sie JPG, PNG, WebP oder HEIC."});continue;
      }
      try {added.push({id:crypto.randomUUID(),file:await resized(file),name:file.name});}
      catch {
        // Some browsers cannot decode iPhone HEIC locally. Let the server try the bounded original after sign-in.
        if (/\.(heic|heif)$/i.test(file.name) && file.size <= sellerPhotoInputLimit) {
          added.push({id:crypto.randomUUID(),file,name:file.name});
        } else failed.push({file,reason:"Das Foto konnte nicht geöffnet werden. Exportieren Sie es als JPG oder PNG."});
      }
    }
    if (added.length) onChange([...photos,...added]);
    setProblems(items => [...items.filter(item => !files.includes(item.file)),...failed]);
    busy.current = false;onBusy(false);
    setStatus("");
  }

  function move(from:number,to:number) {
    if (busy.current || to < 0 || from < 0 || to >= photos.length || to === from) return;
    const result = photos.slice();
    const [item] = result.splice(from,1);
    result.splice(to,0,item);
    onChange(result);
  }

  async function transform(photo:SellerPhoto,rotate:boolean) {
    if (busy.current) return;
    busy.current = true;onBusy(true);
    setStatus("Foto wird bearbeitet …");
    setError("");
    try {
      const image = "file" in photo ? photo.file : await fetch(photo.src).then(response => {
        if (!response.ok) throw new Error("Foto nicht erreichbar");
        return response.blob();
      });
      const changed = await resized(image,rotate,!rotate);
      onChange(photos.map(item => item.id === photo.id ? {id:crypto.randomUUID(),file:changed,name:"Inseratsfoto.webp"} : item));
    } catch {setError("Das Foto konnte nicht bearbeitet werden. Laden Sie es als JPG oder PNG hoch.");}
    finally {busy.current = false;onBusy(false);setStatus("");}
  }

  return <section id="fotos" className="fd-seller-photos" aria-label="Inseratsfotos">
    <div className="fd-seller-drop" onDragOver={event => event.preventDefault()} onDrop={event => {
      event.preventDefault();void add(Array.from(event.dataTransfer.files));
    }}>
      <div className="fd-seller-actions"><button className="fd-button fd-button-outline" type="button" disabled={Boolean(status)} onClick={() => input.current?.click()}><ImagePlus size={18}/> Fotos auswählen</button>
        <button className="fd-button fd-button-outline fd-seller-camera" type="button" disabled={Boolean(status)} onClick={() => camera.current?.click()}><Camera size={18}/> Kamera</button></div>
      <input ref={input} hidden type="file" multiple accept={inputTypes} onChange={event => {void add(Array.from(event.currentTarget.files ?? []));event.currentTarget.value="";}}/>
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={event => {void add(Array.from(event.currentTarget.files ?? []));event.currentTarget.value="";}}/>
      <p>{photos.length} von 12 Fotos · JPG, PNG, WebP, HEIC</p>
    </div>
    <p className="fd-seller-subtle">Prüfen Sie Fotos auf Gesichter, Kennzeichen, Rechnungen, Firmennamen und Adressen.</p>
    {status && <p role="status">{status}</p>}
    {error && <p role="alert" className="fd-error">{error}</p>}
    {problems.length > 0 && <ul className="fd-seller-photo-errors">{problems.map(({file,reason},index) => <li key={`${file.name}-${index}`}><p>{file.name} · {reason}</p>
      <button type="button" className="fd-text-link" disabled={Boolean(status)} onClick={() => void add([file])}>Erneut versuchen</button>
      <button type="button" className="fd-text-link" onClick={() => setProblems(items => items.filter(item => item.file !== file))}>Entfernen</button></li>)}</ul>}
    {photos.length > 0 && <ol className="fd-seller-photo-list">{photos.map((photo,index) => <li className="fd-seller-photo-tile" key={photo.id} draggable={!status}
      onDragStart={event => {dragging.current=photo.id;event.dataTransfer.setData("text/plain",photo.id);}}
      onDragEnd={() => {dragging.current=null;}}
      onDragOver={event => {if (dragging.current) event.preventDefault();}}
      onDrop={event => {if (!dragging.current) return;event.preventDefault();move(photos.findIndex(item => item.id===dragging.current),index);dragging.current=null;}}>
      <SellerPhotoImage photo={photo} alt={`Inseratsfoto ${index+1}`}/>
      <strong>{index===0 ? "Titelfoto" : `Foto ${index+1}`}</strong>
      <div className="fd-seller-photo-buttons"><button type="button" onClick={() => move(index,index-1)} disabled={index===0 || Boolean(status)} aria-label={`Foto ${index+1} nach vorne verschieben`}>←</button>
        <button type="button" onClick={() => move(index,index+1)} disabled={index===photos.length-1 || Boolean(status)} aria-label={`Foto ${index+1} nach hinten verschieben`}>→</button>
        {index > 0 && <button type="button" disabled={Boolean(status)} onClick={() => move(index,0)}>Als Titelbild</button>}
        <button type="button" disabled={Boolean(status)} onClick={() => void transform(photo,true)}>Drehen</button>
        <button type="button" disabled={Boolean(status)} onClick={() => void transform(photo,false)}>4:3 zuschneiden</button>
        <button type="button" disabled={Boolean(status)} onClick={() => onChange(photos.filter(item => item.id!==photo.id))}>Entfernen</button></div>
    </li>)}</ol>}
  </section>;
}
