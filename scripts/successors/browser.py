# Local synthetic profile, no network other than the loopback Next server.
import os
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:3478'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for width in [1366,390,810]:
  p=b.new_page(viewport={'width':width,'height':844})
  p.set_default_timeout(18000)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  p.goto(base)
  p.get_by_text("Nur notwendige").first.click()
  api=base+'/api/successors'
  assert p.request.get(api).status==401
  assert p.request.post(api,data={'action':'publish','consent':True},headers={'Origin':base}).status==401
  assert p.request.post(api,data={'action':'inbox','page':0},headers={'Origin':base}).status==401
  profile={}
  box={}
  participant='requester'
  queries=[]
  def fixture(r):
   if r.request.method=='GET':return r.fulfill(json={'profile':profile or None})
   body=r.request.post_data_json
   a=body['action']
   if a=='contact':
    assert body['inboxConsent'] and body['consent']
    box.update(ticket='fictional',decision='pending',sector='Handwerk',country='DE',region='',requested_at='2026-06-01T08:00:00Z')
    return r.fulfill(json={'ok':True})
   if a=='inbox':
    return r.fulfill(json={'items':[dict(box,incoming=participant=='owner')] if box else [],'more':False})
   if a in ['accepted','declined']:
    assert participant=='owner'
    box.update(decision=a)
    return r.fulfill(json={'ok':True})
   if a=='withdraw':
    box.clear()
    return r.fulfill(json={'ok':True})
   if a=='search':
    queries.append(body)
    return r.fulfill(json={'items':[profile] if profile.get('state')=='published' else [],'more':False})
   if a=='save':
    profile.update(body['fields'],id='fictional',revision='rev',state='draft')
    profile.update(lo=250000,hi=500000)
   if a=='publish' and body['consent']:profile.update(state='published')
   if a=='hide':profile.update(state='hidden')
   if a=='revoke':profile.clear()
   r.fulfill(json={'profile':profile or None})
  p.route('**/api/successors',fixture)
  def click(label):p.get_by_text(label,exact=True).filter(visible=True).first.click()
  def fits():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if width<=1000:p.get_by_label('Menü öffnen').click()
  click('Nachfolger finden')
  p.wait_for_url(base+'/kaufgesuche')
  empty=p.get_by_text('Keine passenden öffentlichen Suchprofile')
  empty.wait_for()
  fits()
  p.screenshot(path=f'../evidence/fd-dir{width}.png')
  click('Suchprofil erstellen')
  p.wait_for_url(base+'/kaufgesuche/profil')
  p.locator('form select:enabled').first.select_option('Handwerk')
  p.locator('form input').first.fill('250000')
  p.locator('form input').last.fill('500000')
  click('Weiter')
  for i,val in enumerate(['Teamleitung','Zeitlich flexibel','Kapital bereitstellen','Standort','Noch offen']):
   p.locator('form select').nth(i).select_option(val)
  click('Entwurf speichern')
  publish=p.get_by_text('Profil veröffentlichen',exact=True)
  publish.wait_for()
  assert publish.is_disabled()
  p.locator('main input[type=checkbox]').press('Space')
  publish.click()
  p.get_by_text('Öffentlich sichtbar').wait_for()
  click('Alle Suchprofile')
  p.locator('article').wait_for()
  if width<768:click('Filter öffnen')
  p.locator('form select').nth(1).select_option('DE')
  p.locator('form select').nth(2).select_option('Bayern')
  p.locator('form input').first.fill('400000')
  p.locator('form input').nth(1).fill('600000')
  click('Profile anzeigen')
  p.locator('article').wait_for()
  assert queries[-1]['filter']['region']=='Bayern' and queries[-1]['filter']['lo']=='400000'
  assert 'Noch offen' in p.locator('article').inner_text()
  assert 'private@example.test' not in p.content()
  fits()
  p.locator('article').scroll_into_view_if_needed()
  p.screenshot(path=f'../evidence/fd-card{width}.png')
  click('Kontaktwunsch')
  click('Anfrage intern stellen')
  p.get_by_text('Anfrage erfasst.',exact=False).wait_for()
  click('Meine Anfragen')
  p.get_by_text('Offen',exact=True).wait_for()
  assert p.get_by_text('Annehmen',exact=True).count()==0
  participant='owner'
  click('Aktualisieren')
  p.get_by_text('Annehmen',exact=True).wait_for()
  p.screenshot(path=f'../evidence/fd-inbox{width}.png')
  fits()
  click('Annehmen')
  p.get_by_text('Interesse bestätigt',exact=True).wait_for()
  participant='requester'
  click('Aktualisieren')
  p.get_by_text('Anfrage zurücknehmen',exact=True).wait_for()
  p.get_by_text('Interesse bestätigt',exact=True).wait_for()
  click('Anfrage zurücknehmen')
  p.get_by_text('Keine Anfragen auf dieser Seite.').wait_for()
  p.goto(base+'/kaufgesuche')
  click('Suchprofil erstellen')
  click('Profil ausblenden')
  p.get_by_text('Ausgeblendet',exact=True).wait_for()
  p.go_back()
  empty.wait_for()
  assert p.locator('article').count()==0
  click('Suchprofil erstellen')
  p.once('dialog',lambda dialog:dialog.accept())
  click('Widerrufen und löschen')
  p.get_by_text('Weiter',exact=True).wait_for()
  assert not profile
  print('PASS synthetic UI',width,'navbar, empty, create, consent, public filter, inbox/accept/withdraw, hide/back, revoke')
  p.close()
 b.close()
