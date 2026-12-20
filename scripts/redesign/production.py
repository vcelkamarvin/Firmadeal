from playwright.sync_api import sync_playwright
from pathlib import Path
import os
base='http://127.0.0.1:3478'
out=Path('../evidence')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844})
 p.set_default_timeout(15000)
 attempted=[]
 def handler(r):
  address=r.request.url
  if address.startswith(base+'/'):return r.continue_()
  if any(k in address for k in ['analytics','clarity','gtag','googletag','pixel','facebook','doubleclick','posthog']):attempted.append('tracker')
  return r.abort()
 p.route("**/*",handler)
 p.goto(base)
 p.get_by_text("Nur notwendige").first.click()
 p.wait_for_timeout(500)
 links=set(p.locator("a[href^='/']").evaluate_all("els=>els.map(e=>e.getAttribute('href'))"))
 for href in sorted(links | {'/kaufgesuche/anfragen','/unternehmenswert/baeckerei/bayern','/sitemap.xml'}):
  r=p.request.get(base+href)
  print(href,r.status,flush=True)
  assert r.status==200 and 'demo-01' not in r.text() and 'Potsdam-Mittelmark' not in r.text()
  if href=='/sitemap.xml':
   assert '/sell<' not in r.text() and '/kaufgesuche/profil' not in r.text()
 for k,v in [('/bewertung','/unternehmenswert'),('/start','/sell'),('/preise','/pricing'),('/nachfolger-finden','/kaufgesuche')]:
  r=p.request.get(base+k,max_redirects=0)
  assert r.status==308 and r.headers['location'].endswith(v)
 assert p.request.get(base+'/pricing',headers={'Host':'firmadeal.de'},max_redirects=0).headers['location']=='https://www.firmadeal.de/pricing'
 p.get_by_text('Wer entscheidet über die Finanzierung?',exact=True).click()
 assert p.get_by_text('Über die Finanzierung entscheidet',exact=False).is_visible()
 assert 'vermittel' not in p.content().lower()
 assert p.locator("link[rel=canonical]").get_attribute('href').rstrip('/')=='https://www.firmadeal.de'
 p.locator(".nach-menu").press("Enter")
 p.keyboard.press("Escape")
 assert p.locator(".nach-menu").get_attribute("aria-expanded")=="false"
 assert p.locator('h1').first.inner_text().replace('\n',' ')== 'Wer führt Ihr Unternehmen weiter?'
 assert p.locator('.nach-intents a').first.get_attribute('href')=='/listings'
 assert p.locator('.nach-intents a').last.inner_text().startswith('Unternehmen verkaufen')
 p.locator('.quick-links a').first.click()
 p.wait_for_url(base+'/#bewertung')
 assert not p.get_by_text("87 €",exact=True).count()
 p.locator('#sector').select_option("baeckerei")
 p.locator('#earnings').fill("120.000,00")
 p.locator('#earnings').press("Enter")
 assert '420.000' in p.locator('#estimate').inner_text()
 marks=p.evaluate("performance.getEntriesByType('mark').filter(m=>m.name.startsWith('estimate_')).map(m=>[m.name,m.detail])")
 assert marks==[['estimate_start',None],['estimate_complete',None]]
 assert "120.000" not in p.evaluate("JSON.stringify([localStorage,sessionStorage,location.href])")
 p.goto(base+'/kaufgesuche')
 p.wait_for_timeout(850)
 assert not p.locator('.demo-note').count() and not p.get_by_text('Beispiel:',exact=False).count()
 assert not attempted
 for route in ['/sell','/kaufgesuche/profil','/kaufgesuche/anfragen']:
  p.goto(base+route)
  assert 'noindex' in p.locator("meta[name=robots]").first.get_attribute('content')
 for asset in Path('.next/static').rglob('*.js'):
  assert 'Potsdam-Mittelmark' not in asset.read_text()
 print("PASS links, canonical, aliases, visible FAQ, no demo (flag injected), noindex, keyboard, local event privacy",flush=True)
 b.close()
