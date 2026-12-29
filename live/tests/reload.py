import re
from playwright.sync_api import sync_playwright as P
S='http://127.0.0.1:4720';bad=0
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:300])
DAY="[...document.querySelectorAll('#r-cal [data-d]')].filter(x=>!x.disabled).pop().click()";HR="(()=>{const l=[...document.querySelectorAll('#r-cal [data-t]')];l[l.length-2].click()})()"
with P() as p:
    b=p.chromium.launch(args=['--no-proxy-server'])
    def new(L=''):
        c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);c.add_init_script("try{sessionStorage.setItem('amk-intro','1')}catch(e){}");c.route('https://wa.me/**',lambda r:r.fulfill(body='wa'));g=c.new_page();g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)));g.sends=[];g.on('request',lambda r:g.sends.append(r.post_data) if r.method=='POST' and ('/api/verif' in r.url and '"send"' in (r.post_data or '') or '/api/booking' in r.url) else None);return g
    V="({s:document.querySelector('#r-soin').value,n:document.querySelector('#r-name').value,t:document.querySelector('#r-tel').value,c:document.querySelector('.tel select').value,d:document.querySelector('#r-date').value,h:document.querySelector('#r-time').value,p:document.querySelector('#r-nb').value,m:document.querySelector('#r-msg').value,dur:(document.querySelector('input[name=rdur]:checked')||{}).value,tit:(document.querySelector('input[name=tit]:checked')||{}).value,hint:document.querySelector('.tel-h').textContent})"
    for i,L in enumerate(['','/en','/ar','/es','/de']):
        g=new();g.goto(S+L+'/reservation/?s=massage-hammam');g.wait_for_timeout(900)
        g.evaluate("(()=>{const s=document.querySelector('#r-soin'),o=[...s.options].find(x=>x.dataset.s=='massage-hammam-gommage');s.value=o.value;s.dispatchEvent(new Event('change'))})()");g.wait_for_timeout(300)
        g.evaluate("document.querySelectorAll('input[name=rdur]')[1].click()");g.locator('label:has(input[name=tit])').nth(1).click();g.fill('#r-name','Client Exemple');g.select_option('.tel select','FR');g.fill('#r-tel','06123456%02d'%(40+i));g.fill('#r-msg','Anniversaire');g.select_option('#r-nb',index=2);g.wait_for_timeout(500);g.evaluate(DAY);g.wait_for_timeout(300);g.evaluate(HR);g.wait_for_timeout(500)
        v=g.evaluate(V);g.locator('.choice button:visible').click();g.wait_for_selector('dialog.ot input');g.wait_for_timeout(300);g.reload();g.wait_for_selector('dialog.ot input',timeout=12000);w=g.evaluate(V)
        ok(L+' phone reloaded the page: everything is back',v==w and v['h'] and v['c']=='FR',(v,w));ok(L+' code window is open again, no second code sent',len([s for s in g.sends if '"send"' in s])==1,g.sends);ok(L+' address unchanged',g.url==S+L+'/reservation/?s=massage-hammam',g.url)
        g.fill('dialog.ot input','482913');g.wait_for_selector('dialog.ot.end',timeout=9000);ok(L+' booking sent once',len([s for s in g.sends if 'create' in s])==1,g.sends)
        if L in('','/ar'):g.wait_for_timeout(400);g.screenshot(path=f'/tmp/end{L[1:]}.png')
        t=re.sub(r'\s+',' ',g.inner_text('dialog.ot.end'));L=='' and print('     ',t);g.locator('dialog.ot.end [data-x]').click();g.wait_for_timeout(1200);ok(L+' clean form after sending',g.input_value('#r-name')=='' and g.locator('dialog.ot').count()==0,g.input_value('#r-name'));ok(L+' no page error',not g.er,g.er);g.context.close()
    g=new();g.goto(S+'/reservation/?s=massage-hammam');g.wait_for_timeout(800);g.fill('#r-name','Client Exemple');g.fill('#r-tel','0612345699');g.wait_for_timeout(400);g.goto(S+'/massage/');g.goto(S+'/reservation/?s=hammam-gommage');g.wait_for_timeout(1000);v=g.evaluate(V);ok('comes back for another treatment: name kept, new treatment shown',v['n']=='Client Exemple' and 'ammam' in v['s'] and 'assage' not in v['s'] and not v['d'],v);ok('no window opens by itself',g.locator('dialog.ot').count()==0);g.context.close()
    g=new();g.goto(S+'/reservation/');g.wait_for_timeout(800);g.evaluate("(()=>{const s=document.querySelector('#r-soin');s.selectedIndex=s.options.length-1;s.dispatchEvent(new Event('change'))})()");g.fill('#r-name','X Y');g.wait_for_timeout(500);a=g.evaluate(V);g.reload();g.wait_for_timeout(1000);w=g.evaluate(V);ok('treatment without price is kept too',a['s']==w['s'] and w['s'],(a,w));ok('no page error',not g.er,g.er)
    print('FAILS',bad);b.close()
