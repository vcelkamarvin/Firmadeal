import http.server as hs,http.client as hc,threading,urllib.parse as up,shutil
from playwright.sync_api import sync_playwright
url='http://127.0.0.1:3478'
gw='http://127.0.0.1:5478'
sessions=[]
class Gateway(hs.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def serve(self):
  data=self.rfile.read(int(self.headers.get('Content-Length',0)))
  headers={}
  status=200
  if self.command=='OPTIONS':body=b''
  elif self.path.startswith(('/auth/v1/','/rest/v1/')):
   c=hc.HTTPConnection('127.0.0.1',5480 if self.path.startswith('/auth') else 5481,timeout=8)
   c.request(self.command,self.path[8:],data,{k:v for k,v in self.headers.items() if k.lower() in ['authorization','apikey','prefer','content-type','accept','range','accept-profile','content-profile','x-supabase-api-version']})
   r=c.getresponse();body=r.read();status=r.status
   headers={k:v for k,v in r.getheaders() if k.lower() in ['content-range','content-type']}
   c.close()
   if status>=400:
    try:print('proxy',status,json.loads(body).get('code'),flush=True)
    except:pass
  elif self.path=='/mock':body=b'Local fixture'
  elif self.path=='/v1/prices/price_fixture':
   body=json.dumps(dict(id='price_fixture',active=True,type='one_time',currency='eur',unit_amount=8700,tax_behavior='inclusive',livemode=False)).encode()
  elif self.path.startswith('/v1/checkout/sessions'):
   if self.command=='POST':
    q=up.parse_qs(data.decode())
    assert q['line_items[0][price]']==['price_fixture']
    sessions.append(dict(id='cs_test_fixture'+str(len(sessions)),mode=q['mode'][0],client_reference_id=q['client_reference_id'][0],metadata={k[9:-1]:v[0] for k,v in q.items() if k.startswith('metadata[')},status='open',payment_status='unpaid',livemode=False,url=gw+'/mock',currency='eur',amount_total=8700))
   body=json.dumps(sessions[-1]).encode()
  else:status=404;body=b'{}'
  self.send_response(status)
  self.send_header('Access-Control-Allow-Origin',url)
  self.send_header('Access-Control-Allow-Headers',self.headers.get('Access-Control-Request-Headers','*'))
  self.send_header('Access-Control-Allow-Methods','GET,POST,OPTIONS,PATCH,DELETE')
  if not headers:self.send_header('Content-Type','application/json')
  for k,v in headers.items():self.send_header(k,v)
  self.end_headers();self.wfile.write(body)
 do_GET=do_POST=do_PATCH=do_OPTIONS=do_DELETE=serve
server=stack.enter_context(hs.ThreadingHTTPServer(('127.0.0.1',5478),Gateway))
server.handle_error=lambda *a:None
threading.Thread(target=server.serve_forever,daemon=True).start()
stack.callback(server.shutdown)
repo=root.parent/'quick'
site=Path(tmp)/'site';site.mkdir()
archive=sp.check_output(['git','-C',str(repo),'archive','HEAD'])
sp.run(['tar','-xf','-','-C',str(site)],input=archive,check=True)
(site/'node_modules').symlink_to(repo/'node_modules')
sdk=site/'src/lib/stripe.ts'
assert sdk.read_text().count('apiVersion:')==1
sdk.write_text(sdk.read_text().replace('apiVersion:',"""host:"127.0.0.1",port:5478,protocol:"http",apiVersion:"""))
wh='whsec_'+secrets.token_hex(24)
(site/'next.config.mjs').write_text((site/'next.config.mjs').read_text().replace('  images: {','  devIndicators:false, images: {'))
web=launch(['node','node_modules/next/dist/bin/next','dev','--webpack','-H','127.0.0.1','-p','3478'],dict(NEXT_PUBLIC_FD_PHOTO_DEMO="local",FD_LOCAL_DEMO="synthetic-only",FD_EXAMPLES=sp.check_output(['node',str(repo/'scripts/redesign/examples.cjs')]).decode(),NEXT_PUBLIC_SITE_URL=url,NEXT_PUBLIC_SUPABASE_URL=gw,NEXT_PUBLIC_SUPABASE_ANON_KEY=anon,SUPABASE_SERVICE_ROLE_KEY=service,STRIPE_SECRET_KEY='sk_test_'+secrets.token_hex(24),STRIPE_WEBHOOK_SECRET=wh,STRIPE_SELLER_PRICE_ID='price_fixture',SELLER_CHECKOUT_MODE='test-after-reconciliation'),site)
threading.Thread(target=lambda: [None for _ in web.stdout],daemon=True).start()
out=root.parent/'quick-proof';out.mkdir(exist_ok=True)
def snap(p,key):
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.screenshot(path=str(out/(key+'.png')),full_page=True)
wait(web,lambda:http.urlopen(url,timeout=180).status==200,600)
print('PASS Next home',flush=True)
def hook(kind,paid=False,bad=False,legacy=False):
 s=sessions[-1]
 obj=dict(s,status='complete',payment_status='paid' if paid else 'unpaid')
 if legacy:obj.update(metadata={},id='cs_test_old')
 event={'id':'evt_fixture'+('old' if legacy else '')+kind,'livemode':False,'type':'checkout.session.'+kind,'data':{'object':obj}}
 raw=json.dumps(event)
 ts=str(int(time.time()))
 digest=hmac.new(wh.encode(),(ts+'.'+raw).encode(),hashlib.sha256).hexdigest()
 try:req(url+'/api/stripe-webhook',event,{'stripe-signature':'t='+ts+',v1='+('0'*64 if bad else digest)})
 except he.HTTPError as e:
  if bad and e.code==400:return
  raise
 assert not bad
def count(t):return int(sql('select count(*) from public.'+t))
def state():return sql('select state from seller_orders')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(root.parent/'browser-test/chrome'),args=['--no-sandbox'])
 for width in [1366]:
  p=b.new_page(viewport={'width':width,'height':844})
  p.set_default_timeout(120000)
  p.on('response',lambda r: print('HTTP',r.status,'local',flush=True) if r.status>=400 and r.url.startswith((url,gw)) else None)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url+'/',gw+'/')) else r.abort())
  p.goto(url,timeout=180000)
  p.get_by_text("Nur notwendige").first.click()
  p.locator('.nach-empty').wait_for()
  p.wait_for_timeout(400)
  snap(p,'home')
  assert 'vermittel' not in p.content().lower() and 'Finanzierungspartner' in p.content()
  p.locator('#sector').select_option("other")
  p.locator('#earnings').fill("300000")
  p.locator('#earnings').press('Enter')
  assert 'kein Faktor' in p.locator('#estimate').inner_text()
  p.locator('#sector').select_option('baeckerei')
  p.locator('#earnings').fill('-1')
  p.locator('#earnings').press('Enter')
  assert 'Verlust' in p.locator('#estimate').inner_text()
  p.locator('#earnings').fill('120.000')
  p.locator('#earnings').press('Enter')
  assert '240.000' in p.locator('#estimate').inner_text()
  snap(p,'estimate')
  assert '€' in p.locator('#estimate').inner_text()
  p.get_by_text('Nur Branche',exact=False).first.click()
  p.get_by_text('Inserat vorbereiten',exact=True).first.click()
  p.wait_for_url(url+'/sell')
  p.wait_for_selector('form select:enabled')
  assert p.locator('form select').first.input_value()=='Gastronomie'
  p.locator('form select').nth(1).select_option('Bayern')
  def nxt():
   p.locator('button[type=submit]').press('Enter')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')

  nxt()
  assert "zum Verkauf" in p.locator("form input").first.input_value()
  p.locator('form input').first.fill('Fiktiver Familienbetrieb')
  p.locator("form summary").first.click()
  assert not p.locator('form input').nth(1).input_value()
  p.locator('form input').nth(3).fill('7654321')
  p.locator('textarea').fill('Dieser fiktive Familienbetrieb steht zur Übergabe bereit.')
  p.locator('form select').select_option('Kurzfristig')
  nxt()
  p.get_by_text('Bearbeiten',exact=True).click()
  assert p.locator('form input').nth(3).input_value()=='7654321'
  nxt()
  assert '7654321' not in p.locator('form').inner_html()
  snap(p,'preview')
  assert '87 €' not in p.locator('body').inner_text()
  assert '7654321' not in p.evaluate("JSON.stringify([localStorage,sessionStorage,location.href])")

  nxt()
  p.get_by_role('alert').first.wait_for()
  p.locator('form input[type=checkbox]').press('Space')
  nxt()
  p.locator('form input[type=email]').wait_for()
  assert p.request.get(url+'/api/seller').status==401
  assert p.request.post(url+'/api/create-checkout-session',data={'approved':True},headers={'Origin':url}).status==401

  print('PASS valuation to approved preview, guest refusal',flush=True)
  p.locator('input[type=email]').fill(email)
  p.locator('input[type=password]').fill(passw)
  nxt()
  def checkout(label):
   p.get_by_text(label,exact=True).click()
   p.wait_for_url(gw+'/mock')
  p.get_by_text('Zur Kasse',exact=True).wait_for()
  assert '87 €' in p.locator('form').inner_text().replace(chr(160),' ')
  snap(p,'recap')
  draft=p.request.get(url+'/api/seller').json()['order']
  def photo(actor,rev):
   raw=sp.check_output(['node','-e','require("sharp")({create:{width:100,height:100,channels:3,background:"blue"}}).png().toBuffer().then(b=>process.stdout.write(b))'],cwd=site)
   return actor.request.post(url+'/api/seller/photo',data=raw,headers={'Origin':url,'Content-Type':'image/png','X-Draft':draft['id'],'X-Revision':rev}).status
  print('Testing photo',flush=True)
  checks=[photo(p,draft['revision']),photo(p,draft['id'])];print('Photo statuses',checks,flush=True);assert checks==[200,409]
  assert photo(b.new_page(),draft['revision'])==401
  print('PASS signed owner / stale revision / anonymous photo',flush=True)
  assert state()=='draft' and not count('public_listings')
  print('PASS local sign in, draft private',flush=True)
  checkout('Zur Kasse')
  p.goto(url+'/sell')
  p.get_by_text('Zahlung ausstehend.',exact=False).wait_for()
  checkout('Kasse erneut öffnen')
  assert len(sessions)==1 and state()=='checkout'
  hook('completed',True,True)
  hook('completed')
  assert not count('public_listings') and state()=='checkout'
  hook('async_payment_failed')
  assert state()=='draft' and not count('seller_receipts')
  print('PASS abandoned, resumed, invalid signature, pending, failed',flush=True)
  p.goto(url+'/sell')
  p.get_by_text('Zahlung fehlgeschlagen',exact=False).wait_for()
  p.locator('form input[type=checkbox]').check()
  nxt();nxt()
  checkout('Zur Kasse')
  assert len(sessions)==2
  hook('completed',True);hook('completed',True);hook('async_payment_succeeded',True)
  assert state()=='paid' and count('seller_receipts')==count('public_listings')==1
  assert '7654321' not in str(req(gw+'/rest/v1/public_listings'))
  print('PASS paid once, duplicate and delayed event, projection',flush=True)
  def recent():
   resp=p.request.get(url+'/api/recent')
   assert 'no-store' in resp.headers['cache-control']
   return resp.json()['items']
  assert recent()==[]
  sql('update seller_receipts set test_mode=false')
  assert len(recent())==1 and 'Fiktiver' not in str(recent()) and '7654321' not in str(recent())
  for st in ('paused','expired','draft'):
   sql("update listings set status='"+st+"'")
   assert not recent()
  sql("update listings set status='active',plan_expires_at=now()")
  assert not recent()
  sql("update listings set plan_expires_at=now()+interval '1 day';update seller_receipts set test_mode=true")
  assert not recent()
  print('PASS isolated fixture recent projection/status/expiry/test exclusions',flush=True)
  p.goto(url+'/sell')
  p.get_by_text('Zahlung bestätigt',exact=True).wait_for()
  assert sql("select total from preview_metrics where metric='verified_paid'")=='1'
  api=url+'/api/successors'
  def visible(n):
   r=req(api,dict(action='search',filter={},page=0),{'Origin':url})
   assert len(r['items'])==n and not re.search('owner|email|phone|revision|consent_at|@',str(r))
  def call(action,expected=200,**data):
   r=p.request.post(api,headers={'Origin':url},data=dict(action=action,**data))
   assert r.status==expected
  def rev():return p.request.get(api).json()['profile']['revision']
  visible(0)
  call('save',fields=dict(sector='Handwerk',country='DE',region='',lo=None,hi='',experience='Teamleitung',horizon='Zeitlich flexibel',intent='Kapital bereitstellen',preserve='Standort',management='Noch offen'))
  visible(0)
  call('publish',400,revision=rev());visible(0)
  call('publish',revision=rev(),consent=True);visible(1)
  for key,n in [('Kapital bereitstellen',1),('Strategisch erweitern',0)]:
   assert len(req(api,dict(action='search',filter=dict(intent=key,country='DE',region='Berlin'),page=0),{'Origin':url})['items'])==n
  # Two independent, confirmed Auth users in separate browser contexts.
  second='other@example.invalid';pw2=secrets.token_hex(18)
  authreq('admin/users',{'email':second,'password':pw2,'email_confirm':True},True)
  other=b.new_page(viewport={'width':390,'height':844})
  other.set_default_timeout(120000)
  other.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url+'/',gw+'/')) else r.abort())
  print('Testing second browser',flush=True)
  other.goto(url+'/login?redirect=/kaufgesuche/profil')
  other.get_by_text("Nur notwendige").first.click()
  other.locator('form input[type=email]').fill(second)
  other.locator('form input[type=password]').fill(pw2)
  other.locator('form button[type=submit]').click()
  other.wait_for_url(url+'/kaufgesuche/profil')
  other.locator('form select:enabled').first.wait_for()
  assert other.request.get(api).json()['profile'] is None
  otherdata=other.request.get(url+'/api/seller').json()
  assert otherdata['order'] is None
  assert photo(other,draft['revision'])==409
  assert other.request.post(url+'/api/seller',data=dict(uid=otherdata['uid'],id=draft['id'],revision=draft['revision'],fields=draft['fields']),headers={'Origin':url}).status==409
  def post(actor,action,**d):
   return actor.request.post(api,headers={'Origin':url},data=dict(action=action,**d))
  assert post(other,'hide',revision=rev()).status==409
  assert post(other,'contact',id='demo-01',consent=True,inboxConsent=True).status==400
  target=post(other,'search',filter={},page=0).json()['items'][0]['id']
  assert post(other,'contact',id=target,consent=True,inboxConsent=True).status==200
  p.bring_to_front()
  p.goto(url+'/kaufgesuche/anfragen')
  p.get_by_text('Annehmen',exact=True).click()
  p.get_by_text('Interesse bestätigt',exact=True).wait_for()
  other.bring_to_front()
  other.goto(url+'/kaufgesuche/anfragen')
  other.get_by_text('Interesse bestätigt',exact=True).wait_for()
  assert email not in other.content() and second not in p.content()
  assert sql("select total from preview_metrics where metric='successor_match'")=='1'
  assert sql("select total from preview_metrics where metric='successor_published'")=='1'
  call('hide',revision=rev());visible(0)
  assert not post(other,'inbox',page=0).json()['items']
  print('PASS two real local logins, owner boundaries, accepted intent in both inboxes, metrics and hide',flush=True)
  print('PASS directory private draft, no consent, published projection, hidden',flush=True)
  for table in ['seller_orders','seller_receipts','successors','contact_intents','checkout_review','preview_metrics']:
   try: assert req(gw+'/rest/v1/'+table)==[]
   except he.HTTPError as e:assert e.code in (401,403)
  hook('completed',True,legacy=True);hook('completed',True,legacy=True)
  assert count('checkout_review')==1 and count('seller_receipts')==count('public_listings')==1
  print('PASS anon private tables, duplicate legacy event held once, no activation',flush=True)
  for width in [390,1366]:
   q=b.new_page(viewport={'width':width,'height':844})
   q.set_default_timeout(120000)
   q.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url+'/',gw+'/')) else r.abort())
   q.goto(url)
   q.get_by_text("Nur notwendige").first.click()
   q.locator(".nach-empty").wait_for()
   assert 'Fiktiver Familienbetrieb' not in q.content()
   snap(q,'buyer'+str(width))
   q.locator('.nach-intro a[href="/listings"]').click()
   q.wait_for_url(url+'/listings')
   q.get_by_text("Fiktiver Familienbetrieb",exact=False).first.wait_for()
   snap(q,'browse'+str(width))
   if width<800:q.get_by_label('Menü öffnen').click()
   q.locator('header nav a[href="/kaufgesuche"]').first.click()
   q.wait_for_url(url+'/kaufgesuche')
   q.get_by_text('Beispiel: Restaurant',exact=True).wait_for()
   assert q.locator("article").count()==10 and not q.locator("article a,article button").count()
   assert 'demo-01' not in q.content()
   snap(q,'directory'+str(width))
   if width<768:q.get_by_text('Filter öffnen',exact=True).click()
   q.locator('form select').nth(0).select_option('Handwerk')
   q.locator('form select').nth(1).select_option('DE')
   q.locator('form select').nth(2).select_option('Bayern')
   q.locator('form input').first.fill('600000')
   q.locator('form input').nth(1).fill('700000')
   q.get_by_text('Profile anzeigen',exact=True).press('Enter')
   q.get_by_text('Beispiel: SHK-Betrieb',exact=True).wait_for()
   if width<768:q.get_by_text('Filter öffnen',exact=True).wait_for()
   assert q.locator("article").count()==1
   snap(q,'filter'+str(width))
   q.goto(url+'/bewertung')
   q.wait_for_url(url+'/unternehmenswert')
   q.locator('#sector').wait_for()
   snap(q,'value'+str(width))
   print('PASS buyer home, browse, 10 isolated demos, filter boundary and alias',width,flush=True)
 b.close()
