import sys,re,json,urllib.parse as U
from playwright.sync_api import sync_playwright as P
S=sys.argv[1];spa=S=='spa';C='http://127.0.0.1:'+('4720' if spa else '4700');ADM='/admin/' if spa else '/admin';PW='test-local-spa' if spa else 'test-local';bad=0
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:400])
AN='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
wide=lambda a:a.evaluate("document.documentElement.scrollWidth-innerWidth")
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--headless=new'])
    for W,H in((390,844),(320,640),(1440,900)):
        n=f'{S}-{W}';er=[];post=[]
        def ctx():
            c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2,permissions=['clipboard-read','clipboard-write'],**({'user_agent':AN} if W<900 else {}));a=c.new_page();a.set_default_timeout(12000);a.on('pageerror',lambda e:er.append(str(e)));a.on('request',lambda r:post.append(r.url+' '+(r.post_data or '')));return c,a
        def login(a,t):
            a.fill('#k' if spa else '#lk',t);a.click('#lf button[type=submit]')
        def tab(a,car,sp): a.click(f'[data-tab={sp}]') if spa else a.click(f'#nav [data-t={car}]')
        c,a=ctx();a.goto(C+ADM);a.wait_for_timeout(500);a.screenshot(path=f'/tmp/tm-{n}-login.png');ok(n+' login says code',"ode personnel" in a.inner_text('#lf'))
        login(a,PW);a.wait_for_selector('#app:not([hidden])');tab(a,'set','acct');a.wait_for_timeout(900);f=a.locator('#tmf');f.scroll_into_view_if_needed();ok(n+' team box',f.is_visible());a.screenshot(path=f'/tmp/tm-{n}-empty.png')
        a.click('#tmf button');a.wait_for_timeout(300);ok(n+' empty name: asked','prénom' in a.inner_text('#tst' if spa else '#toast'),a.inner_text('#tst' if spa else '#toast'))
        post.clear();a.fill('#tmn','Karim');a.keyboard.press('Enter');a.wait_for_selector('.cod');a.wait_for_timeout(500);code=a.inner_text('.cod').strip();ok(n+' code shown',bool(re.fullmatch(r'([A-HJ-NP-Z2-9]{4}-){2}[A-HJ-NP-Z2-9]{4}',code)),code);ok(n+' code never sent to the server',not any(code in x or code.replace('-','') in x for x in post));a.screenshot(path=f'/tmp/tm-{n}-code.png')
        u=a.get_attribute('.cod ~ * a[href*="wa.me"]' if False else 'dialog[open] a[href*="wa.me"]','href');msg=U.parse_qs(U.urlparse(u).query)['text'][0];ok(n+' whatsapp message',msg.startswith('Bonjour Karim') and C+ADM+'#code='+code in msg and msg.count(code)==2,msg)
        if W==390:print('---\n'+msg+'\n---')
        a.mouse.click(5,5);a.wait_for_timeout(200);ok(n+' a tap beside does not lose the code',a.locator('.cod').is_visible())
        a.click('dialog[open] [data-cp]');a.wait_for_timeout(300);ok(n+' copied',a.evaluate('navigator.clipboard.readText()')==msg)
        a.click('dialog[open] [data-cx]' if spa else 'dialog[open] [data-x]');a.wait_for_timeout(300);t=a.inner_text('#tml');ok(n+' in the list',('Karim' in t) and 'Pas encore connecté' in t,t);ok(n+' code gone from the page',code not in a.content())
        a.locator('#tml').scroll_into_view_if_needed();a.screenshot(path=f'/tmp/tm-{n}-list.png');ok(n+' nothing sticks out',wide(a)<=0,wide(a))
        a.fill('#tmn','karim');a.keyboard.press('Enter');a.wait_for_timeout(900);ok(n+' same name: explained','Il y a déjà' in a.inner_text('#tst' if spa else '#toast'),a.inner_text('#tst' if spa else '#toast'));a.fill('#tmn','')
        # the owner taps Karim's link by mistake
        g=c.new_page();g.goto(C+ADM+'#code='+code);g.wait_for_selector('#app:not([hidden])');g.wait_for_timeout(400);ok(n+' owner stays owner, told why','comme propriétaire' in g.inner_text('#tst' if spa else '#toast') and (g.locator('[data-tab=pay]') if spa else g.locator('#nav [data-t=car]')).is_visible(),g.inner_text('#tst' if spa else '#toast'));ok(n+' code taken out of the address','code' not in g.url,g.url);g.close()
        # Karim, on his phone
        d,k=ctx();k.goto(C+ADM+'#code='+code);k.wait_for_selector('#app:not([hidden])');k.wait_for_timeout(900);ok(n+' Karim: one tap and he is in','code' not in k.url)
        hid=['[data-tab=pay]','#csv'] if spa else ['#nav [data-t=car]','.ch','#dx'];ok(n+' Karim: no price / payment / file',all(not k.locator(x).first.is_visible() for x in hid))
        k.screenshot(path=f'/tmp/tm-{n}-karim.png',full_page=W>900);t=k.inner_text('#app');ok(n+' Karim: no money of the month','encaissé' not in t.lower() and 'ce mois-ci' not in t.lower() and 'demain' in t.lower())
        for x in(['av','acct','res'] if spa else ['list','cal','set','home']):
            k.click(f'[data-tab={x}]' if spa else f'#nav [data-t={x}]');k.wait_for_timeout(450);ok(n+' Karim tab '+x,wide(k)<=0 and len(k.inner_text('#app'))>60,wide(k));k.screenshot(path=f'/tmp/tm-{n}-karim-{x}.png')
        tab(k,'set','acct');k.wait_for_timeout(400);t=k.inner_text('#app');ok(n+' Karim settings: his name, no password box','Karim' in t and not k.locator('input[type=password]:visible').count() and not k.locator('#tmf').count() and 'Manza' not in t,t)
        k.reload();k.wait_for_selector('#app:not([hidden])');ok(n+' Karim stays signed in',True)
        # signs out, then types the code by hand, badly
        (k.click('#out') if spa else (tab(k,'set','acct'),k.click('#lo')));k.wait_for_selector('#lf:visible');login(k,' '+code.lower().replace('-',' ')+' ');k.wait_for_selector('#app:not([hidden])');ok(n+' small letters and spaces accepted',True)
        # history
        if spa:
            k.click('[data-tab=res]');k.click('#add');k.fill('#d-name','Sara');k.fill('#d-tel','0612345678');k.fill('#d-svc','Massage');k.fill('#d-date','2027-02-%02d'%(W%27+1));k.select_option('#d-time','15:00');k.click('#d-ok');k.wait_for_timeout(1000);h=k.locator('.hs').first;h.scroll_into_view_if_needed();h.locator('summary').click();k.wait_for_timeout(200);ok(n+' history shows Karim','(Karim)' in h.inner_text(),h.inner_text());k.screenshot(path=f'/tmp/tm-{n}-hist.png');ok(n+' no overflow',wide(k)<=0)
        else:
            k.click('#nav [data-t=home]');k.click('#nb');k.wait_for_timeout(300);k.fill('[name=name]','Sara');k.fill('[name=tel]','0612345678');k.fill('[name=from]','2027-02-%02d'%(W%27+1));k.fill('[name=to]','2027-02-28');k.click('dialog[open] [data-ok]');k.wait_for_timeout(1200)
            if k.locator('#ask[open]').count():k.click('#askc [data-y]');k.wait_for_timeout(800)
            k.click('#nav [data-t=list]');k.wait_for_timeout(300);ref=k.evaluate("fetch('/api/admin',{headers:{'x-admin-key':localStorage.getItem('amk-admin')}}).then(r=>r.json()).then(j=>j.bookings[0].history[0].by)");ok(n+' history shows Karim',ref.startswith('Karim'),ref)
        # the owner removes him while his page is open
        a.on('dialog',lambda x:x.accept());a.click('#tml [data-'+('out' if spa else 'rm')+']');a.wait_for_timeout(400)
        if not spa:a.screenshot(path=f'/tmp/tm-{n}-ask.png');a.click('#askc [data-y]')
        a.wait_for_timeout(900);ok(n+' removed from the list',a.locator('#tml [data-id]').count()==0)
        k.reload();k.wait_for_selector('#login:visible');k.wait_for_timeout(500);ok(n+' Karim is out at once',not k.locator('#app').is_visible(),k.inner_text('#le'));login(k,code);k.wait_for_function("document.querySelector('#le').textContent.length>3");k.wait_for_timeout(700);ok(n+' his code: clear message','plus valable' in k.inner_text('#le'),k.inner_text('#le'));k.screenshot(path=f'/tmp/tm-{n}-dead.png')
        ok(n+' no page error',not er,er);c.close();d.close()
    print('FAILS',bad);b.close()
