import Image from "next/image";

export function BusinessPhoto({src,alt,wide=false,priority=false}: {
  src:string;alt:string;wide?:boolean;priority?:boolean;
}) {
  return <figure className={`fd-business-photo${wide?" fd-business-photo-wide":""}`}>
    <Image unoptimized={!src.startsWith("https://dgfradkmlelexoaayqfg.supabase.co/")} src={src} width={wide?960:320} height={wide?605:210}
      sizes={wide?"(max-width: 760px) 96vw, 680px":"(max-width: 700px) 160px, 240px"} alt={alt} loading={priority?"eager":undefined}/>
  </figure>;
}
