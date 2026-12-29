import json,re
from playwright.sync_api import sync_playwright as P
B='http://127.0.0.1:4720';bad=0
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:300])
with P() as p:
    b=p.chromium.launch(args=['--no-proxy-server'])
    def page(W=390):
        c=b.new_context(viewport={'width':W,'height':844},is_mobile=W<500,has_touch=W<500);c.add_init_script("try{sessionStorage.setItem('amk-intro','1')}catch(e){}")
        c.route('https://wa.me/**',lambda r:r.fulfill(body='wa'));c.route('https://pay.example/**',lambda r:r.fulfill(body='MANZA'))
        g=c.new_page();g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)));return g
    def book(g,L,ph,svc='massage-hammam',btn='whatsapp'):
        g.goto(B+L+'/reservation/?s='+svc+'#resa');g.wait_for_timeout(700)
        g.fill('#r-name','Client Exemple');g.fill('#r-tel',ph)
        d=g.locator('#r-cal button:not([disabled])');n=d.count()
        g.evaluate("""()=>{const q=s=>[...document.querySelectorAll('#r-cal '+s)].filter(x=>!x.disabled&&/^\\d+$/.test(x.textContent.trim()));q('button').pop().click()}""");g.wait_for_timeout(500)
        g.evaluate("""()=>{[...document.querySelectorAll('#r-cal button')].filter(x=>!x.disabled&&/\\d\\d?[h:]\\d\\d/.test(x.textContent)).pop().click()}""");g.wait_for_timeout(300)
        g.locator(f'#resa [data-ch={btn}]').click()
    for i,L in enumerate(['','/en','/ar','/es','/de']):
        g=page();g.goto(B+L+'/');g.wait_for_timeout(500)
        ok(L+' home: one button, WhatsApp',g.locator('#qb button:visible').count()==1);g.select_option('#qb-soin',index=2);ok(L+' home: other treatment, still one',g.locator('#qb button:visible').count()==1)
        g.locator('#qb button:visible').click();g.wait_for_url('**/reservation/**');ok(L+' home goes to the booking',L+'/reservation/' in g.url,g.url)
        g.select_option('#r-soin',index=1);ok(L+' booking: one button',g.locator('.choice button:visible').count()==1 and not g.locator('#r-cardnote').is_visible())
        g.evaluate("()=>{const s=document.querySelector('#r-soin');s.selectedIndex=s.options.length-1;s.dispatchEvent(new Event('change'))}");ok(L+' service without price: no card sentence',not g.locator('#r-cardnote').is_visible())
        book(g,L,'06123456%02d'%(10+i));g.wait_for_selector('dialog.ot input',timeout=8000);g.fill('dialog.ot input','482913');g.wait_for_selector('dialog.ot.end',timeout=8000)
        ok(L+' code then "request sent"',True);ok(L+' no page error',not g.er,g.er);g.context.close()
    # owner pastes the key
    A=page(1280);A.on("dialog",lambda d:d.accept());A.add_init_script("localStorage.setItem('amk-admin','"+'a'*64+"')");A.goto(B+'/admin/');A.wait_for_timeout(900);A.locator('[data-tab=pay]').click();A.wait_for_timeout(300);A.screenshot(path='/tmp/ad0.png')
    v=page();v.goto(B+'/massage/');ok('client page before the key',v.locator('.btn-pay').count()==0)
    A.fill('#pz-key','sk_live_wrongwrongwrong');A.click('#pz-go');A.wait_for_timeout(900);ok('wrong key: clear message','ne reconnaît pas' in A.inner_text('#pz-err'),A.inner_text('#pz-err'))
    A.fill('#pz-key','sk_live_abcdefghijklmnop');A.click('#pz-go');A.wait_for_timeout(1200);ok('good key: toast','sur le site' in A.inner_text('#tst'),A.inner_text('#tst'));ok('good key: error gone',A.inner_text('#pz-err')=='',A.inner_text('#pz-err'));A.screenshot(path='/tmp/ad1.png');ok('admin no error',not A.er,A.er)
    v.reload();ok('client page right after',v.locator('.btn-pay').count()==11,v.locator('.btn-pay').count())
    for i,L in enumerate(['','/ar']):
        g=page();g.goto(B+L+'/');ok(L+' home: two buttons',g.locator('#qb button:visible').count()==2)
        book(g,L,'06123457%02d'%(10+i),btn='carte');g.wait_for_url('**/payer/**');g.wait_for_timeout(900);g.locator('#p-go').click();g.wait_for_url('https://pay.example/**',timeout=9000);ok(L+' card: arrives on the Manza page',True);ok(L+' no page error',not g.er,g.er)
    print('FAILS',bad);b.close()
