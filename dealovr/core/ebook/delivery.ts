import {existsSync} from 'node:fs'
export function localDemo(h:Pick<Headers,'get'>){
 return !process.env.VERCEL && process.env.DEALOVR_DEMO==='1' && /^127\.0\.0\.1:\d+$/.test(h.get('host')||'')
}
export function mailReady(){
 return existsSync("private/edition/Selling-Your-Business.pdf") && !!(process.env.GUIDE_RESEND_KEY && process.env.GUIDE_FROM && process.env.GUIDE_ORIGIN && /^https:\/\/[a-z0-9.-]+$/.test(process.env.GUIDE_ORIGIN) && process.env.BLOB_READ_WRITE_TOKEN)
}
export function letter(){
 const title='Your copy of Selling Your Business'
 const copy='Your complete 48-page PDF is attached. Start on page 31 to see why a higher offer can leave you with less cash at closing. Then compare your own offers on page 46.'
 return {subject:title,text:copy+'\n\nDealovr · U.S. seller’s field guide',html:`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#f4f5ee;padding:24px 12px;color:#123e32;font:17px/1.5 Arial,sans-serif"><div style="max-width:520px;margin:auto;background:white"><div style="background:#123e32;color:#defb76;padding:24px;font:bold 24px Arial">Dealovr</div><div style="padding:26px"><small>U.S. FIELD GUIDE &nbsp; / &nbsp; 48 PAGES</small><h1 style="font:36px/1.08 Georgia">Your copy of <i>Selling Your Business</i></h1><p>${copy}</p><p style="padding:16px;background:#edf2eb">One question to start with<br><b>How much cash do you need on day one?</b></p><p>The Dealovr team</p></div></div></body></html>`}
}
export function lead(x:Record<string,unknown>){
 const email=typeof x?.email==='string'?x.email.trim().toLowerCase():''
 return !x?.website && email.length<=254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(email)?email:null
}
