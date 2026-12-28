import {NextResponse,NextRequest} from 'next/server'
import {randomInt} from 'node:crypto'
import {localDemo,mailReady} from '../../../core/ebook/delivery'
import {previewConfig} from '../../../core/ebook/config'
export const dynamic='force-dynamic'
export function GET(req:NextRequest){
 const active=localDemo(req.headers)||(mailReady()&&previewConfig(process.env))
 const saved=req.cookies.get('guide-us-v1')?.value
 const arm=!active?'free':saved==='free'||saved==='paid'?saved:randomInt(2)?'paid':'free'
 const res=new NextResponse(null,{status:302,headers:{Location:'/seller-guide'+(arm==='free'?'/free':''),'Cache-Control':'private, no-store'}})
 if(active)res.cookies.set('guide-us-v1',arm,{sameSite:'lax',path:'/seller-guide',httpOnly:true,secure:!localDemo(req.headers),maxAge:86400*30})
 return res
}
