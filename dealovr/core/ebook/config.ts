import {existsSync} from "node:fs"
export function previewConfig(e:Record<string,string|undefined>){
 const {GUIDE_TEST_KEY:key="",GUIDE_TEST_PUBLIC:pk="",GUIDE_ORIGIN:origin="",GUIDE_TEST_WEBHOOK:secret=""}=e
 if(e.VERCEL_ENV==="production" || e.GUIDE_APPROVAL!=="us-sandbox-only" ||
 !/^sk_test_[a-zA-Z0-9]+$/.test(key)||!/^pk_test_[a-zA-Z0-9]+$/.test(pk)||
 !/^whsec_[a-zA-Z0-9]+$/.test(secret)||!/^https:\/\/[a-z0-9.-]+$/.test(origin)||
 !e.BLOB_READ_WRITE_TOKEN||!existsSync("private/edition/Selling-Your-Business.pdf"))return null
 return {key,pk,origin,secret}
}
