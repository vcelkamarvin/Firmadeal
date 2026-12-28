import {localDemo,letter} from '../../../../core/ebook/delivery'
import {readFile} from 'node:fs/promises'
export async function GET(req:Request){
 if(!localDemo(req.headers))return new Response(null,{status:404})
 const pdf=new URL(req.url).searchParams.has('pdf')
 return new Response(pdf?new Uint8Array(await readFile('private/edition/Selling-Your-Business.pdf')):letter().html.replace('</body>','<p style="text-align:center"><a href="?pdf">Attachment · Selling Your Business.pdf</a></p></body>'),{headers:{'Cache-Control':'no-store','Content-Type':pdf?'application/pdf':'text/html;charset=utf-8'}})
}
