import {put} from '@vercel/blob'
import {createHmac} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {mailReady,localDemo,letter,lead} from '../../../../core/ebook/delivery'
export async function POST(req:Request){
 const local=localDemo(req.headers)
 const origin=local?'http://'+req.headers.get('host'):process.env.GUIDE_ORIGIN
 const reply=(status:number)=>Response.json({ok:status===200,demo:local},{status,headers:{'Cache-Control':'no-store'}})
 if(!origin||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/json'))return reply(403)
 if(Number(req.headers.get('content-length'))>1024)return reply(413)
 const email=lead(await req.json().catch(()=>null))
 if(!email)return reply(400)
 if(local)return reply(200)
 if(!mailReady())return reply(503)
 try{
 const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]||req.headers.get('x-real-ip')
 if(!ip)return reply(503)
 const now=Date.now()
 for(const [id,ms] of [[ip,20000],[email,600000]] as const){
 const key=createHmac('sha256',process.env.GUIDE_RESEND_KEY!).update(id+':'+Math.floor(now/ms)).digest('hex')
 try{await put('guide-mail/limits/'+key,'1',{access:'private',allowOverwrite:false,addRandomSuffix:false})}catch{return reply(429)}
 }
 const pdf=await readFile('private/edition/Selling-Your-Business.pdf')
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.GUIDE_RESEND_KEY,'Content-Type':'application/json'},body:JSON.stringify({...letter(),from:process.env.GUIDE_FROM,to:email,attachments:[{filename:'Selling-Your-Business.pdf',content:pdf.toString('base64')}]})})
 return reply(r.ok?200:502)
 }catch{return reply(503)}
}
