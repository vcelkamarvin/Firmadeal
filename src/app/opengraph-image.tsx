import { ImageResponse } from "next/og";

export const alt = "Firmadeal · Unternehmensnachfolge im Mittelstand";
export const size = {width:1200,height:630};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{display:"flex",flexDirection:"column",justifyContent:"center",padding:74,
      width:"100%",height:"100%",background:"#F7F6F1",color:"#14251F",gap:25}}>
      <div style={{display:"flex",alignItems:"center",gap:16}}>
        <svg width="61" height="61" viewBox="0 0 40 40">
          <rect width="40" height="40" rx="8" fill="#134D3A"/>
          <path d="M12 32V10h17v5H17v4h9v5h-9v8h-5Z" fill="#F7F6F1"/>
          <path d="m27 28 5-5v5h-5Z" fill="#BDAE76"/>
        </svg>
        <span style={{fontWeight:700,fontSize:43}}>Firmadeal.</span>
      </div>
      <span style={{fontWeight:700,fontSize:78,lineHeight:1.04,maxWidth:950}}>Wer führt Ihren Betrieb weiter?</span>
      <span style={{fontSize:29,color:"#53635C"}}>Unternehmensnachfolge im Mittelstand</span>
      <div style={{display:"flex",width:100,height:6,background:"#A2492B"}}/>
    </div>,
    size,
  );
}
