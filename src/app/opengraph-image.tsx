import { ImageResponse } from "next/og";

export const alt = "Firmadeal · Unternehmen zur Übernahme";
export const size = {width:1200,height:630};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{display:"flex",flexDirection:"column",justifyContent:"center",padding:74,
      width:"100%",height:"100%",background:"#F8F9F8",color:"#151917",gap:25}}>
      <span style={{fontWeight:700,fontSize:43,color:"#134D3A"}}>Firmadeal</span>
      <span style={{fontWeight:700,fontSize:78,lineHeight:1.04,maxWidth:950}}>Unternehmen zur Übernahme</span>
      <span style={{fontSize:29,color:"#53635C"}}>Angebote und Kaufgesuche</span>
    </div>,
    size,
  );
}
