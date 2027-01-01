import { ImageResponse } from "next/og";

export async function GET(_req: Request, {params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params;
  if (!/^(us|de)-(buy|sell)-(free|test)$/.test(slug)) return new Response(null,{status:404});
  const us = slug.startsWith("us"), buyer = slug.includes("-buy-"), free = slug.endsWith("free");
  const title = us ? buyer ? "Buying a profitable business" : "Selling your business" :
    buyer ? "Ein profitables Unternehmen kaufen" : "Die eigene Firma gut verkaufen";
  const accent = us?"#d2f199":"#e7c892";
  return new ImageResponse(
    <div style={{display:"flex",background:us?"#103f34":"#211e1a",color:"#fffaf0",width:"100%",height:"100%",padding:72,flexDirection:"column",justifyContent:"space-between"}}>
      <div style={{display:"flex",fontSize:35,justifyContent:"space-between",color:accent}}>
        <span>{us?"Dealovr":"Firmadeal"}</span><span>{us?"US GUIDE   /   48 PAGES":"RATGEBER   /   48 SEITEN"}</span>
      </div>
      <div style={{display:"flex",fontSize:92,fontWeight:700,lineHeight:1.04,letterSpacing:"-3px",maxWidth:990}}>{title}</div>
      <div style={{display:"flex",borderTop:"2px solid "+accent,paddingTop:24,color:accent,fontSize:36}}>{us?(free?"Free PDF by email":"Stripe test · No charge"):(free?"Kostenloses PDF per E-Mail":"Stripe-Test · Keine Abbuchung")}</div>
    </div>,{width:1200,height:630});
}
