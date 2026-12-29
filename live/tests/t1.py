import urllib.request as R,urllib.error as E,json,re,sys,html,time
B='http://127.0.0.1:4720';bad=0
class N(R.HTTPRedirectHandler):
    def redirect_request(s,*a,**k):return None
op=R.build_opener(R.ProxyHandler({}),N)
def g(p,b=None,m=None,**h):
    q=R.Request(B+p,json.dumps(b).encode() if b is not None else None,{'content-type':'application/json',**{k.replace('_','-'):v for k,v in h.items()}},method=m)
    try:r=op.open(q,timeout=60)
    except E.HTTPError as e:r=e
    return r.status,r.read().decode('utf8','replace'),r.headers
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:300])
PG=['/','/hammam/','/massage/','/pack-massage-hammam/','/offrez-un-package/','/offrir-un-massage/','/nos-bons-cadeaux/','/services/','/reservation/']
LG=['','/en','/ar','/es','/de']
import os
allp=[ '/'+os.path.relpath(d,'site').replace('.','')+'/' if d!='site' else '/' for d,_,f in os.walk('site') if 'index.html' in f]; allp=[p.replace('//','/') for p in allp]
RX={'':r'(?<!la )carte(?! complète)|payer|payez|réglez','/en':r'\bcard\b|pay online|pay now|online payment','/ar':r'بالبطاقة|البطاقة|ادفع إلكترون|الدفع الإلكتروني','/es':r'con tarjeta|pago en|pague|pagar','/de':r'mit Karte|Kartenzahlung|Online bezahlen|online mit|Online-Zahlung'}
def vis(t):
    t=re.sub(r'<(script|style)\b.*?</\1>','',t,flags=re.S);t=re.sub(r'<p class="fine" id="r-cardnote".*?</p>','',t,flags=re.S);return html.unescape(re.sub(r'<[^>]+>',' ',t))
raw=lambda p:open('site'+p+'index.html',encoding='utf8').read()
def off(tag):
    n=0;left=[]
    for l in LG:
        for p in PG:
            s,t,h=g(l+p);n+=1
            if s!=200 or 'btn-pay' in t.split('</head>')[1] or '/payer/' in t or (h.get('etag')):left.append((l+p,s,'btn'))
            f=re.findall(r'.{0,40}(?:'+RX[l]+r').{0,30}',vis(t),re.I)
            f=[x for x in f if not re.search('La carte|sobre la|carte des soins',x)]
            if f:left.append((l+p,f[:3]))
            r=raw(l+p)
            if r.count('data-ch="carte"')!=t.count('data-ch="carte"'):left.append((l+p,'btn count'))
            if abs(t.count('<')-r.count('<'))>r.count('btn-pay')*12+30 or not t.rstrip().endswith('</html>'):left.append((l+p,'broken',t.count('<'),r.count('<')))
    ok(f'{tag}: {n} pages without any trace of card payment',not left,left)
    d=[p for p in allp if p not in [l+q for l in LG for q in PG] and 'payer' not in p and 'admin' not in p and g(p)[1]!=raw(p)];ok(f'{tag}: the other pages are untouched ({len(allp)-len(LG)*(len(PG)+1)-1})',not d,d)
    for l in LG:
        s,_,h=g(l+'/payer/?s=hammam-gommage');ok(f'{tag}: {l}/payer/ goes to the booking',s==302 and h['location']==l+'/reservation/?s=hammam-gommage#resa',(s,h.get('location')))
    s,_,h=g('/en/payer/?s=massage-hammam&gift=1');ok(f'{tag}: gift link',s==302 and h['location']=='/en/nos-bons-cadeaux/',h.get('location'))
    s,_,h=g('/payer/?s=%22%3E%3Cscript%3E%0d%0aX:1');ok(f'{tag}: strange link is harmless',s==302 and '<' not in h['location'] and '\n' not in h['location'],h.get('location'))
def onn(tag):
    d=[]
    for l in LG:
        for p in PG+['/payer/']:
            s,t,h=g(l+p);r=raw(l+p)
            if p=='/reservation/':t=re.sub(r'<script src="/otp/(verif|resa)\.js\?v=3"></script>','',t).replace('src="/otp/','src="/')
            if s!=200 or t!=r:d.append((l+p,s,len(t),len(r)))
    ok(f'{tag}: the {len(LG)*(len(PG)+1)} pages are the originals, with card payment',not d,d)
bk=lambda ch='whatsapp',i=0,t='15:00':g('/api/booking',{'action':'create','lang':'fr','channel':ch,'item':{'id':'massage-hammam','name':'Massage & Hammam','dur':'1 h'},'persons':1,'name':'Client Exemple','tel':'+2126123456%02d'%i,'date':time.strftime('%Y-%m-%d',time.gmtime(time.time()+864000)),'time':t},cf_connecting_ip='9.9.9.%d'%i)
A=dict(x_admin_key='a'*64);K=lambda k:g('/api/admin',{'manzaKey':k},**A)
if __name__=='__main__':
    off('no key');s,t,_=g('/admin/');ok('admin explains it','apparaissent tout seuls sur le site' in t and 'Clé acceptée. Le paiement par carte est sur le site' in t and 'sur le site. Chaque réservation payée' in t)
    s,t,_=bk('carte',1);ok('card booking refused without key',s==503,(s,t));s,t,_=bk('whatsapp',2);ok('WhatsApp booking works without key',s==200,(s,t))
    ok('key refused when signed out',g('/api/admin',{'manzaKey':'sk_live_abcdefghijklmnop'})[0]==401)
    for k in ['','abc','pk_live_abcdefghijklmnop','sk_test_abcdefghijklmnop','sk_live_wrongwrongwrong','sk_live_readonlyreadonly','sk_live_noaccountnoacc']:
        s,t,_=K(k);ok('wrong key %-28s refused'%k[:26],s==400,(s,t));print('      ',json.loads(t).get('error'))
    ok('still off after wrong keys',json.loads(g('/api/pay')[1])=={'pay':False} and 'btn-pay' not in g('/massage/')[1])
    s,t,h=g('/massage/');e0=h.get('etag')
    t0=time.time();s,t,_=K('  sk_live_abcdefghijklmnop ');ok('good key accepted',s==200 and json.loads(t)['manza'],(s,t))
    s,t,_=g('/massage/');ok('card buttons back at the very next page (%.1f s after the key)'%(time.time()-t0),t.count('btn-pay"')==11,t.count('btn-pay"'))
    onn('key');s,t,h=g('/massage/');et=h.get('etag');s2,_,_=g('/massage/',if_none_match=et or 'x');ok('browser cache works again',s2==304,(et,s2))
    s,t,_=bk('carte',3,'16:00');ok('card booking opens the Manza page',s==200 and 'pay.example' in t,(s,t));s,t,_=bk('whatsapp',4,'17:00');ok('WhatsApp still works',s==200,(s,t))
    s,t,_=K('sk_live_abcdefghijklmnop');ok('key locked after that',s==409,(s,t))
    print('FAILS',bad)
