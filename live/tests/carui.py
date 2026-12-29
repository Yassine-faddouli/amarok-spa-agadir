import json,datetime as D,sys,re
from playwright.sync_api import sync_playwright as P
C=sys.argv[1];ADM=sys.argv[2];T=sys.argv[3];SC=sys.argv[4];bad=0;q=lambda a:(D.date.today()+D.timedelta(a)).isoformat()
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:300])
FAKE="""(()=>{let cur=JSON.parse(localStorage.getItem('fk')||'null');const wrap=s=>({endpoint:s.endpoint,options:{applicationServerKey:Uint8Array.from(atob(s.k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)).buffer},toJSON:()=>({endpoint:s.endpoint,keys:s.keys}),unsubscribe:async()=>{cur=null;localStorage.removeItem('fk');return true}});
PushManager.prototype.getSubscription=async()=>cur&&wrap(cur);PushManager.prototype.subscribe=async o=>{const s=await(await fetch('http://127.0.0.1:4803/new/ui'+Date.now())).json();s.k=btoa(String.fromCharCode(...o.applicationServerKey)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');cur=s;localStorage.setItem('fk',JSON.stringify(s));return wrap(s)}})()"""
IP='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
AN='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
spa='spa' in T
def login(a):
    a.goto(C+ADM);a.wait_for_timeout(700)
    if not spa: a.locator('#login input[type=password]').first.fill('test-local');a.keyboard.press('Enter')
    a.wait_for_selector('#app:not([hidden])',timeout=15000);a.wait_for_timeout(1300)
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--headless=new'])
    def ctx(ua,ios=False,**k):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,user_agent=ua,bypass_csp=True,**k);c.add_init_script(FAKE if not ios else "delete window.PushManager;delete window.Notification")
        if spa:c.add_init_script("localStorage.setItem('amk-admin','"+'a'*64+"')")
        return c
    c=ctx(IP,True);a=c.new_page();login(a);t=a.inner_text('body');ok('iPhone: explains the home screen first','Sur l’écran d’accueil' in t and a.locator('[data-al=on]:visible').count()==0);a.screenshot(path=f'/tmp/{T}-ip.png');c.close()
    c=ctx(AN,permissions=['notifications']);er=[];a=c.new_page();a.on('pageerror',lambda e:er.append(str(e)));login(a);ok('Android: offer shown',a.locator('[data-al=on]:visible').count()==1);a.screenshot(path=f'/tmp/{T}-an.png')
    a.locator('[data-al=on]:visible').click();a.wait_for_timeout(2500);log=json.loads(c.request.get('http://127.0.0.1:4803/log').text());ok('one tap: on, and the test alert arrives',len(log)==1 and log[0]['t']=='Alertes activées',log);ok('offer gone',a.locator('[data-al=on]:visible').count()==0);a.screenshot(path=f'/tmp/{T}-on.png')
    if spa:a.click('[data-tab=acct]')
    else:a.locator('#nav [data-t=set]').click()
    a.wait_for_timeout(500);x=a.locator('[data-al=off]:visible');ok('settings show it on',x.count()==1);x.scroll_into_view_if_needed();a.screenshot(path=f'/tmp/{T}-set.png')
    # a real push event through the browser's own machinery
    d=c.new_cdp_session(a);reg=[];d.on('ServiceWorker.workerRegistrationUpdated',lambda e:reg.extend(e['registrations']));d.send('ServiceWorker.enable');a.wait_for_timeout(500);r=[x for x in reg if x['scopeURL'].endswith(SC)][-1]
    d.send('ServiceWorker.deliverPushMessage',{'origin':C,'registrationId':r['registrationId'],'data':json.dumps({'t':'Nouvelle demande : test','b':'Sara, sam. 2 janv.','g':'AMK-1'})});a.wait_for_timeout(1200)
    n=a.evaluate(f"navigator.serviceWorker.getRegistration('{SC}').then(r=>r.getNotifications()).then(l=>l.map(x=>[x.title,x.body,x.icon,x.badge]))");ok('the phone shows the notification',len(n)>=1 and n[-1][0]=='Nouvelle demande : test',n);print('     ',n)
    for u in {n[-1][2],n[-1][3]} if n else []: ok('   picture exists '+u.split('/')[-1],c.request.get(u).status==200)
    a.reload();a.wait_for_timeout(2000);ok('still on after reopening',a.locator('[data-al=on]:visible').count()==0)
    if spa:a.click('[data-tab=acct]')
    else:a.locator('#nav [data-t=set]').click()
    a.wait_for_timeout(500);a.locator('[data-al=off]:visible').click();a.wait_for_timeout(900);ok('switched off from settings',a.locator('[data-al=on]:visible').count()==1)
    m=a.evaluate("document.querySelector('link[rel=manifest]').href");mj=c.request.get(m);ok('home screen app file',mj.status==200 and 'json' in mj.headers['content-type'] and all(c.request.get(C+i['src']).status==200 for i in mj.json()['icons']),mj.headers)
    ok('nothing sticks out',a.evaluate("document.documentElement.scrollWidth-innerWidth")<=0);ok('no page error',not er,er);c.close()
    print('FAILS',bad);b.close()
