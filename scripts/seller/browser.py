import os,re,time,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
site=Path.cwd().name
v2=site=='quick'
url='http://127.0.0.1:3478'
out=Path('../quick-proof')
fee=re.compile(r'(?<!\d)87(?:[.,]00)?\s*(?:€|EUR)|(?:€|EUR)\s*87(?!\d)',re.I)
def check(p):
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not fee.search(p.locator('body').inner_text()+' '+p.locator('head').inner_html()),p.url
def snap(label):
 check(p)
 p.screenshot(path=str(out/f'{site}-{label}-{width}.png'),full_page=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for width in (390,1366):
  p=b.new_page(viewport={'width':width,'height':844})
  p.set_default_timeout(16000)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
  if v2:p.route('**/api/recent',lambda r:r.fulfill(json={'items':[]}))
  assert p.goto(url).status==200
  p.get_by_text("Nur notwendige").first.click()
  p.locator('.quick-list').wait_for()
  assert p.locator('.nach-hero + .quick-list').count()==1
  assert p.locator('.quick-list').bounding_box()['y']<740
  p.wait_for_timeout(350)
  snap("home")
  assert p.locator("footer a[href='/pricing']").count()
  assert p.locator('link[rel=canonical]').get_attribute('href').rstrip('/')=='https://www.firmadeal.de'
  print('PASS',site,width,'homepage',flush=True)
  p.locator('.quick-links a[href="#bewertung"]').press('Enter')
  p.locator('#sector').select_option('baeckerei')
  p.locator('#earnings').fill('120.000')
  p.locator('#earnings').press('Enter')
  p.get_by_text("Nur Branche",exact=False).first.click()
  check(p)
  p.get_by_text("Inserat vorbereiten",exact=True).first.click()
  p.wait_for_url(url+'/sell')
  p.wait_for_timeout(550)
  check(p)
  if v2:
   p.wait_for_selector('.nach-sell form button[type=submit]:enabled')
   assert p.locator('form select').first.input_value()=='Gastronomie'
   p.goto(url)
   p.locator('.nach-intents a[href="/sell"]').press('Enter')
   p.wait_for_url(url+'/sell')
   p.get_by_text('Betrieb',exact=True).wait_for()
   p.wait_for_selector('.nach-sell form button[type=submit]:enabled')
   def nxt():
    p.locator('form button[type=submit]').press('Enter')
    check(p)
   nxt()
   p.locator('form [role=alert]').wait_for()
   p.locator('input[value=Nachfolge],input[type=radio]').last.press('Space')
   p.locator('form select').first.select_option('Handwerk')
   p.locator('form select').nth(1).select_option('Bayern')
   snap("betrieb")
   nxt()
   assert 'zur Nachfolge' in p.locator('form input').first.input_value()
   p.locator('textarea').fill('Übergabe eines Fachbetriebs mit einem eingespielten Team.')
   snap("inserat")
   nxt()
   p.get_by_text('Käuferansicht',exact=True).wait_for()
   assert 'auf Anfrage' in p.locator('article').inner_text()
   snap("vorschau")
   p.get_by_text('Bearbeiten',exact=True).press('Enter')
   p.get_by_text('Foto · optional',exact=True).press('Enter')
   picker=p.locator('input[type=file]')
   bad={'name':'wrong.png','mimeType':'image/png','buffer':b'<svg></svg>'}
   picker.set_input_files(bad)
   p.get_by_text('Bild abgelehnt.',exact=False).wait_for()
   good=dict(name='local-only.png',mimeType='image/png',buffer=subprocess.check_output(['node','-e','require("sharp")({create:{width:100,height:100,channels:3,background:"blue"}}).png().toBuffer().then(b=>process.stdout.write(b))']))
   picker.set_input_files(good)
   p.locator('canvas').wait_for()
   p.get_by_text('Foto entfernen',exact=True).press('Enter')
   assert not p.locator('canvas').count()
   picker.set_input_files(good)
   p.locator('canvas').wait_for()
   nxt()
   p.locator('canvas').wait_for()
   assert 'local-only' not in p.content()
   p.locator('form input[type=checkbox]').press("Space")
   nxt()
   p.locator('input[type=email]').wait_for()
   check(p)
   data={}
   def mock(r):
    if r.request.method=='POST':
     f=r.request.post_data_json['fields']
     assert 'photo' not in f and 'local-only' not in str(f)
     data.update(id='local',revision='revision',state='draft',fields=f)
    r.fulfill(json=dict(uid='local',order=data or None,testCents=None))
   p.route('**/api/seller',mock)
   nxt()
   p.get_by_text('Kasse gesperrt',exact=False).wait_for()
   assert p.locator('form button[type=submit]').is_disabled()
   p.get_by_text('Zurück',exact=True).press('Enter')
   trigger=p.get_by_text('Bild lokal prüfen lassen',exact=True)
   for status,msg in [(409,'nicht mehr aktuell'),(422,'Fototest fehlgeschlagen'),(200,'Geprüft und verworfen')]:
    p.route('**/api/seller/photo',lambda r:r.fulfill(status=status,json={}),times=1)
    trigger.press('Enter')
    p.get_by_text(msg,exact=False).wait_for()
   p.reload()
   p.locator('article').wait_for()
   assert not p.locator('canvas').count() and 'zur Nachfolge' in p.locator('article').inner_text()
   assert not p.locator('form input[type=checkbox]').is_checked()
   assert 'Fachbetriebs' not in p.evaluate('JSON.stringify([location.href,localStorage,sessionStorage])')
   check(p)
   print("PASS direct skip, three groups, edit, local file, invalid, remove, stale, failed, success, pending tax, resume",flush=True)
  if v2:
   rows=[dict(id="demo-local-"+str(n),category=cat,country="DE",region=reg,city=reg,title="Lokaler Test · "+cat,created_at=day,price_confidential=True,asking_price=None) for n,(cat,reg,day) in enumerate([("Handwerk","Bayern","2025-08-03T12:00:00Z"),("Gastronomie","Berlin","2025-08-02T12:00:00Z"),("Produktion","Hessen","2025-08-01T12:00:00Z")])]
   p.route('**/api/recent',lambda r:r.fulfill(json={'items':rows}))
   p.goto(url)
   p.locator('.quick-list time').first.wait_for()
   assert len(p.locator('.quick-list time').all())==3
   assert '3.8.2025' in p.locator('.quick-list time').first.inner_text()
   snap('local-fixture')
   p.route('**/api/recent',lambda r:r.fulfill(status=503,json={}))
   p.reload()
   p.get_by_text("Die Vorschau ist derzeit",exact=False).first.wait_for()
   assert not p.locator('.quick-list time').count()
  for route in ('/pricing','/listings','/unternehmenswert','/unternehmenswert/baeckerei/bayern','/kaufgesuche','/blog','/agb'):
   r=p.goto(url+route)
   assert r.status==200,(route,r.status)
   p.wait_for_timeout(250)
   if route=='/pricing':assert fee.search(p.locator('body').inner_text())
   elif route!='/agb':
    assert not fee.search(p.locator('body').inner_text()+' '+p.locator('head').inner_html()),route
   assert 'demo-01' not in p.content()
  print('PASS',site,width,'pricing, no stray fees or fixture IDs, links',flush=True)
  p.close()
 b.close()
