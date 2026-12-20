from playwright.sync_api import sync_playwright
from pathlib import Path
from os import getenv
url="http://127.0.0.1:3492"
out=Path("../quick-proof")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=getenv("CHROME"),args=["--no-sandbox"])
 p=b.new_page(viewport={"width":390,"height":844})
 p.set_default_timeout(12000)
 external=[]
 def restrict(r):
  if r.request.url.startswith(url+"/"):return r.continue_()
  external.append(True);r.abort()
 p.route("**/*",restrict)
 p.goto(url)
 assert p.locator("input:checked").count()==0 and p.locator("input[type=checkbox]").count()==2
 assert p.request.get(url+"/confirm").status==404
 assert p.request.get(url+"/unsubscribe").status==404
 p.screenshot(path=str(out/'letter-mobile.png'),full_page=True)
 for i in range(2):p.locator("input[type=checkbox]").nth(i).press("Space")
 p.locator("summary").press("Enter")
 p.locator("select[name=region]").select_option("Bayern")
 p.locator("button").press("Enter")
 p.wait_for_url(url+"/mailbox")
 for _ in range(2):
  with p.expect_navigation():p.get_by_text("Anmeldung bestätigen",exact=True).first.click()
 assert p.locator("select[name=region]").input_value()=="Bayern"
 p.locator("select[name=region]").select_option("Hessen")
 with p.expect_navigation():p.get_by_text("Auswahl speichern",exact=True).click()
 assert p.locator("select[name=region]").input_value()=="Hessen"
 with p.expect_navigation():p.get_by_text("Abbestellen",exact=True).first.click()
 assert p.locator('article').count()==1
 p.goto(url+"/internal")
 assert 'bestätigt 0' in p.locator("body").inner_text() and 'bestätigt 1' in p.locator('body').inner_text()
 p.goto(url+"/editions")
 for width in [390,1366]:
  p.set_viewport_size(dict(width=width,height=844))
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert p.locator("article").count()==2 and "87 €" not in p.content()
  p.screenshot(path=str(out/("letter-editions-"+str(width)+".png")),full_page=True)
 assert not external
 print("PASS footer, separate confirmations, preferences, revoke, admin counts, GET safe, no remote requests, mobile + desktop")
 b.close()
