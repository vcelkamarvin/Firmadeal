const assert=require("node:assert/strict")
const sharp=require("sharp")
const {cleanPhoto}=require("../../src/lib/cleanPhoto")
const {envelope,maxBytes}=require("../../src/lib/photoEnvelope")
const create=(width=128,height=96)=>sharp({create:{width,height,channels:3,background:"blue"}})
async function run(){
 for(const fmt of ["jpeg","png","webp"]){
 const source=await create().withMetadata().toFormat(fmt).toBuffer()
 const sanitized=await cleanPhoto(source,"image/"+fmt)
 const {width,height,format,exif,xmp,iptc,icc}=await sharp(sanitized).metadata()
 assert.equal(width,128);assert.equal(height,96);assert.equal(format,"webp")
 assert(!exif&&!xmp&&!iptc&&!icc)
 await assert.rejects(cleanPhoto(source,"image/svg+xml"))
 await assert.rejects(cleanPhoto(source,"image/"+(fmt==="jpeg"?"webp":"jpeg")))
 await assert.rejects(cleanPhoto(source.subarray(0,46),"image/"+fmt))
 }
 for(const [w,h] of [[36,90],[4097,120],[4000,3100]]){
 await assert.rejects(cleanPhoto(await create(w,h).png().toBuffer(),"image/png"))
 }
 const png=await create().png().toBuffer()
 const webp=await create().webp().toBuffer()
 png.write("acTL",37)
 webp.write("ANIM",12)
 assert.throws(()=>envelope(png,"image/png"))
 assert.throws(()=>envelope(webp,"image/webp"))
 await assert.rejects(cleanPhoto(Buffer.alloc(maxBytes+1),"image/png"))
 await assert.rejects(cleanPhoto(Buffer.from("<svg></svg>"),"image/png"))
 console.log("PASS format, metadata removal, size, dimensions, animation, MIME mismatch, invalid bytes")
}
run()
