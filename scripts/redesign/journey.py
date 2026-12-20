import os,subprocess as sp,json,time,base64,hashlib,hmac,secrets,tempfile,sys,urllib.request as http,urllib.error as he,subprocess,signal,re
from pathlib import Path
from contextlib import ExitStack
root=Path.cwd()
tools=root/'clean/supabase/cache/stack/slim-services'
def exe(group,name):return str(next((tools/group).glob('*/linux-amd64/*/bin/'+name)))
def compact(b):
 s=b.decode(errors='ignore') if isinstance(b,bytes) else str(b)
 return [re.sub(r'[A-Za-z0-9._-]{24,}','...',x[:200]) for x in s.splitlines() if re.search('fatal|error|failed|unknown|denied|no such|not found|refused|invalid',x,re.I) and not re.search(r'password|token|key|secret|://|eyJ|credential|bearer|authorization',x,re.I)][-10:]
def stop(p):
 if p.poll() is None:
  os.killpg(p.pid,signal.SIGTERM)
  try:p.wait(timeout=5)
  except sp.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL)
def launch(cmd,vars={},cwd=None):
 p=sp.Popen(cmd,env={**env,**vars},cwd=cwd or tmp,stdout=sp.PIPE,stderr=sp.STDOUT,start_new_session=True)
 stack.callback(stop,p)
 return p
def check(cmd,inp='',vars={}):
 r=sp.run(cmd,input=inp.encode(),env={**env,**vars},cwd=tmp,capture_output=True)
 if r.returncode:raise RuntimeError('subprocess '+Path(cmd[0]).name+' '+str(compact(r.stdout+r.stderr)))
 return r.stdout.decode().strip()
def wait(p,fn,limit=120):
 for _ in range(limit):
  if p.poll()!=None:raise RuntimeError('startup '+str(compact(p.stdout.read())))
  try:
   if fn():return
  except Exception:pass
  time.sleep(.25)
 raise RuntimeError('service timed out')
def req(url,data=None,headers={},method=None):
 request=http.Request(url,headers={'Content-Type':'application/json',**headers},data=json.dumps(data).encode() if data!=None else None,method=method)
 with http.urlopen(request,timeout=45) as r:return json.loads(r.read() or b'null')
def jwt(role):
 def enc(obj):return base64.urlsafe_b64encode(obj).rstrip(b'=')
 def part(o):return enc(json.dumps(o).encode())
 body=part({'alg':'HS256','typ':'JWT'})+b'.'+part({'role':role,'iss':'supabase','exp':int(time.time())+2400})
 return (body+b'.'+enc(hmac.new(secret.encode(),body,hashlib.sha256).digest())).decode()
def sql(s):return check([exe('postgres','psql'),'-X','-h','127.0.0.1','-p','5588','-U','postgres','-Atq','-v','ON_ERROR_STOP=1'],s)
def authreq(path,payload=None,admin=False):return req('http://127.0.0.1:5480/'+path,payload,{'Authorization':'Bearer '+service} if admin else {})
def run():
 global stack,tmp,env,secret,service,anon,passw,email
 with ExitStack() as stack:
  repo=root.parent/'quick'
  assert not sys.flags.optimize
  print('Candidate',sp.check_output(['git','-C',str(repo),'rev-parse','HEAD']).decode().strip(),flush=True)
  assert not sp.check_output(['git','-C',str(repo),'status','--porcelain','--','supabase/migrations'])
  tmp=stack.enter_context(tempfile.TemporaryDirectory(dir=root))
  env={'HOME':tmp,'PATH':os.environ['PATH'],'LANG':'C.UTF-8','NEXT_TELEMETRY_DISABLED':'1','NO_PROXY':'localhost,127.0.0.1'}
  dbpass=secrets.token_hex(24)
  env['PGPASSWORD']=dbpass
  folder=tmp+'/pg'
  Path(tmp+'/pw').write_text(dbpass+'\n')
  check([exe('postgres','initdb'),'-D',folder,'-U','postgres','--auth-host=scram-sha-256','--pwfile='+tmp+'/pw','--encoding=UTF8','--locale=C'],dbpass+'\n')
  pg=launch([exe('postgres','postgres'),'-D',folder,'-h','127.0.0.1','-p','5588','-c','unix_socket_directories=','-c','log_statement=none','-c','log_min_error_statement=panic'])
  wait(pg,lambda:sql('select 1')=='1')
  print('PASS PostgreSQL 17 TCP loopback',flush=True)
  sql("""create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
  create role authenticator login noinherit password '%s';grant anon,authenticated,service_role to authenticator;
  create schema auth;create schema extensions;create extension if not exists pgcrypto with schema extensions;
  create role supabase_auth_admin login password '%s';alter schema auth owner to supabase_auth_admin;
  grant usage on schema extensions to supabase_auth_admin;alter role supabase_auth_admin set search_path=auth,public,extensions;"""%(dbpass,dbpass))
  secret=secrets.token_hex(34);anon=jwt('anon');service=jwt('service_role')
  uri='postgresql://%s:'+dbpass+'@127.0.0.1:5588/postgres?sslmode=disable'
  au={'GOTRUE_API_HOST':'127.0.0.1','GOTRUE_API_PORT':'5480','GOTRUE_DB_DRIVER':'postgres','GOTRUE_DB_DATABASE_URL':uri%'supabase_auth_admin','GOTRUE_SITE_URL':'http://127.0.0.1:3478','API_EXTERNAL_URL':'http://127.0.0.1:5478/auth/v1','GOTRUE_JWT_SECRET':secret,'GOTRUE_JWT_AUD':'authenticated','GOTRUE_JWT_DEFAULT_GROUP_NAME':'authenticated','GOTRUE_JWT_ADMIN_ROLES':'service_role','GOTRUE_EXTERNAL_EMAIL_ENABLED':'true','GOTRUE_MAILER_AUTOCONFIRM':'true','GOTRUE_DISABLE_SIGNUP':'true','GOTRUE_SMTP_HOST':'127.0.0.1','GOTRUE_SMTP_PORT':'5999','GOTRUE_LOG_LEVEL':'error'}
  check([exe('auth','auth'),'migrate'],vars=au)
  auth=launch([exe('auth','auth'),'serve'],au)
  wait(auth,lambda:authreq('health'))
  email='synthetic@example.invalid';passw=secrets.token_hex(16)
  usr=authreq('admin/users',{'email':email,'password':passw,'email_confirm':True},True)
  assert authreq('token?grant_type=password',{'email':email,'password':passw})['user']['id']==usr['id']
  print('PASS local Supabase Auth password grant, confirmed synthetic fixture',flush=True)
  sql("""create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::json->>'sub','')::uuid $$;
  grant usage on schema auth,public to anon,authenticated,service_role;
  alter default privileges in schema public grant select,insert,update,delete on tables to anon,authenticated,service_role;""")
  for f in sorted((root.parent/'quick/supabase/migrations').glob('*.sql')):sql(f.read_text())
  print('PASS actual migrations 001-006',flush=True)
  rest=launch([exe('postgrest','postgrest')],{'PGRST_DB_URI':uri%'authenticator','PGRST_DB_SCHEMAS':'public','PGRST_DB_ANON_ROLE':'anon','PGRST_JWT_SECRET':secret,'PGRST_SERVER_HOST':'127.0.0.1','PGRST_SERVER_PORT':'5481','PGRST_LOG_LEVEL':'error'})
  wait(rest,lambda:req('http://127.0.0.1:5481/public_listings')==[])
  print('PASS local PostgREST, empty public projection',flush=True)
  exec((root/'journey.inc').read_text(),globals())
if __name__=='__main__':
 try:run()
 except Exception as e:
  import traceback
  print('FAIL',type(e).__name__,getattr(e,'code',''),[(Path(f.filename).name,f.lineno) for f in traceback.extract_tb(e.__traceback__)][-10:])
  sys.exit(1)
