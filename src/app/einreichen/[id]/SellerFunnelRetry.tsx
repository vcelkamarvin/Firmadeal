"use client";
import {useEffect} from "react";
import {flushSellerFunnel} from "@/lib/seller-funnel";

// Complete a pending anonymous receipt after navigation or a brief offline period.
export default function SellerFunnelRetry() {
  useEffect(()=>{
    const sync=()=>{void flushSellerFunnel();};
    const consent=(event:StorageEvent)=>{if(event.key==="cookie_consent")sync();};
    sync();
    window.addEventListener("online",sync);
    window.addEventListener("storage",consent);
    return ()=>{window.removeEventListener("online",sync);window.removeEventListener("storage",consent);};
  },[]);
  return null;
}
