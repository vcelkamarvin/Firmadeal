import { ImageResponse } from "next/og";

export const alt = "Firmadeal · Unternehmenswert und Nachfolge";
export const size = {width:1200,height:630};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{display:"flex",flexDirection:"column",justifyContent:"center",padding:74,
      width:"100%",height:"100%",background:"#F8F8F8",color:"#151515",gap:25}}>
      <span style={{fontWeight:700,fontSize:43,color:"#171717"}}>Firmadeal</span>
      <span style={{fontWeight:700,fontSize:78,lineHeight:1.04,maxWidth:950}}>Was ist Ihr Unternehmen wert?</span>
      <span style={{fontSize:29,color:"#555555"}}>Unternehmenswert berechnen · Angebote · Kaufgesuche</span>
    </div>,
    size,
  );
}
