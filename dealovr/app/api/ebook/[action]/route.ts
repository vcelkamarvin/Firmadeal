import {NextRequest, NextResponse} from "next/server"
import {readFile} from "node:fs/promises"
import {randomBytes,createHash} from "node:crypto"
import {get,put} from "@vercel/blob"
import Stripe from "stripe"
import {previewConfig} from "../../../../core/ebook/config"

const cookie="__Host-us-guide"
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers})
const sku="dealovr-us-guide-48"
const cents=1999
async function marker(path:string){
 const x=await get("us-guide/"+path,{access:"private",useCache:false})
 if(!x)return null
 if(x.statusCode!==200)throw Error("Storage unavailable")
 return new Response(x.stream).text()
}
async function once(path:string,value:string){
 try{
 await put("us-guide/"+path,value,{access:"private",addRandomSuffix:false,allowOverwrite:false})
 return true
 }catch(err){
 if(await marker(path))return false
 throw err
 }
}
async function route(req:NextRequest,ctx:{params:Promise<{action:string}>}){
 const c=previewConfig(process.env)
 if(!c||req.headers.get("host")!==new URL(c.origin).host)return json({},403)
 const {action}=await ctx.params
 const stripe=new Stripe(c.key)
 try{
 if(action==="webhook"&&req.method==="POST"){
 if(Number(req.headers.get("content-length"))>262144)return json({},413)
 let event
 try{event=stripe.webhooks.constructEvent(await req.text(),req.headers.get("stripe-signature")||"",c.secret)}
 catch{return json({},400)}
 if(event.livemode)return json({},400)
 if(event.type==="checkout.session.completed"){
 const s=event.data.object, order=s.metadata?.order
 if(s.metadata?.sku===sku&&order&&/^[a-f0-9]{64}$/.test(order)&&
 s.id.startsWith("cs_test_")&&s.mode==="payment"&&s.payment_status==="paid"&&
 !s.livemode&&s.currency==="usd"&&s.amount_total===cents&&typeof s.payment_intent==="string"){
 await once(order+"/paid",JSON.stringify({pi:s.payment_intent,at:event.created*1000}))
 }
 }
 return json({received:true})
 }
 const token=req.cookies.get(cookie)?.value||""
 if(!/^[a-f0-9]{64}$/.test(token)){
 if(action!=="status"||req.method!=="GET")return json({},403)
 const res=json({state:"missing"})
 res.cookies.set(cookie,randomBytes(32).toString("hex"),{path:"/",sameSite:"lax",httpOnly:true,secure:true,maxAge:172800})
 return res
 }
 if(req.method==="POST"&&req.headers.get("origin")!==c.origin)return json({},403)
 const order=createHash("sha256").update(token).digest("hex")
 const receipt=await marker(order+"/paid")
 if(action==="checkout"&&req.method==="POST"){
 if(receipt||await req.text())return json({},409)
 const metadata={sku,order}
 const session=await stripe.checkout.sessions.create({
 mode:"payment",ui_mode:"embedded",redirect_on_completion:"never",
 payment_method_types:["card"],adaptive_pricing:{enabled:false},metadata,
 payment_intent_data:{metadata},
 line_items:[{price_data:{currency:"usd",unit_amount:cents,product_data:{name:"Selling Your Business · 48 pages (test)"}},quantity:1}]
 },{idempotencyKey:"us-guide-"+order})
 if(session.livemode||!session.client_secret||session.amount_total!==cents||
 session.currency!=="usd"||!session.id.startsWith("cs_test_"))return json({},409)
 return json({publicKey:c.pk,clientSecret:session.client_secret})
 }
 let state="pending"
 if(receipt){
 const {at,pi}=JSON.parse(receipt)
 if(await marker(order+"/claimed"))state="delivered"
 else if(!Number.isFinite(at)||Date.now()>=at+86400000)state="expired"
 else{
 const p=await stripe.paymentIntents.retrieve(pi,{expand:["latest_charge"]})
 const charge=p.latest_charge
 state=!p.livemode&&p.status==="succeeded"&&p.currency==="usd"&&p.amount_received===cents&&
 p.metadata.order===order&&p.metadata.sku===sku&&charge&&typeof charge!=="string"&&charge.paid&&
 !charge.disputed&&!charge.refunded&&charge.amount_refunded===0?"paid":"revoked"
 }
 }
 if(action==="status"&&req.method==="GET")return json({state})
 if(action==="download"&&req.method==="POST"&&state==="paid"){
 const pdf=await readFile("private/edition/Selling-Your-Business.pdf")
 if(!(await once(order+"/claimed","1")))return json({},410)
 return new Response(new Uint8Array(pdf),{headers:{...headers,"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="Selling-Your-Business.pdf"'}})
 }
 return json({},403)
 }catch{return json({},503)}
}
export {route as GET,route as POST}
