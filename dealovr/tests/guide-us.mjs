import test from "node:test"
import assert from "node:assert/strict"
import {localDemo,lead,letter} from "../core/ebook/delivery.ts"
import {previewConfig} from "../core/ebook/config.ts"

test("US mail is for one 48-page attachment, no paid email flow",()=>{
 assert.equal(lead({email:" Reader@Example.com "}),"reader@example.com")
 for(const email of ["", "foo@bar", "a@x.org,b@y.net","a@x.org\nb@y.net"])assert.equal(lead({email}),null)
 assert.equal(lead({email:"a@b.co",website:"bot"}),null)
 for(const copy of [letter().html,letter().text])assert.match(copy,/48-page/)
})
test("no live checkouts or remote simulations",()=>{
 assert.equal(localDemo(new Headers({host:"dealovr.vercel.app"})),false)
 assert.equal(previewConfig({VERCEL_ENV:"production",GUIDE_TEST_KEY:"sk_live_no"}),null)
 assert.equal(previewConfig({}),null)
})
