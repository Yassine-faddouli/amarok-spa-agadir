import json,urllib.request as R,urllib.error as E,time,re,datetime as D
B='http://127.0.0.1:4720';bad=0;O=R.build_opener(R.ProxyHandler({}));day=lambda n:str(D.date.today()+D.timedelta(n))
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:400])
def rq(p,b=None,base=B,**h):
    q=R.Request(base+p,json.dumps(b).encode() if b is not None else None,{'content-type':'application/json',**{k.replace('_','-'):v for k,v in h.items()}})
    try:r=O.open(q,timeout=60)
    except E.HTTPError as e:r=e
    return r.status,json.loads(r.read())
P=lambda p:rq(p,base='http://127.0.0.1:4803')[1];log=lambda:(time.sleep(1.2),P('/log'))[1];al=lambda b=None:rq('/api/alert',b,x_admin_key='a'*64);adm=lambda b=None:rq('/api/admin',b,x_admin_key='a'*64)
def bk(i,t='15:00',d=5,ch='whatsapp',**k):return rq('/api/booking',{'action':'create','lang':'fr','channel':ch,'item':{'id':'massage-hammam','name':'x','dur':'1 h'},'persons':2,'name':'Sara Idrissi','tel':'+2126%08d'%(12340000+i),'date':day(d),'time':t,**k},cf_connecting_ip='8.8.4.%d'%i)
cron=lambda:O.open(B+'/cdn-cgi/handler/scheduled',timeout=30).read()
ok('signed out: refused',rq('/api/alert')[0]==401);s=P('/new/spa1');ok('on',al({'op':'on','sub':s})==(200,{'n':1}));l=log();ok('welcome alert arrives, signed',len(l)==1 and l[0]['sig'] and l[0]['t']=='Alertes activées',l);P('/reset')
r=bk(1);ok('reference ends with his number',re.fullmatch(r'AMK-0001-[A-Z2-9]{4}',r[1]['ref']),r);l=log();ok('booking rings',len(l)==1,l);print('     ',l[0]['t'],'|',l[0]['b'])
r=rq('/api/booking',{'action':'return','ref':r[1]['ref'].lower()});ok('client can read it back',r[0]==200,r)
P('/reset');bk(2,gift=True,giftName='Mama',date='',time='');l=log();print('     ',l and (l[0]['t'],l[0]['b']));P('/reset')
adm({'edit':{'name':'Tel client','tel':'0612345678','service':'Massage','duration':'1 h','persons':1,'date':day(6),'time':'10:00','total':300}});ok('added by himself: silent',log()==[]);x=[b for b in adm()[1]['bookings'] if b['channel']=='equipe'][0];ok('his own booking also ends with the number',x['ref'].startswith('AMK-5678-'),x['ref'])
adm({'manzaKey':'sk_live_abcdefghijklmnop'});c,j=bk(3,'12:00',7,'carte');ok('card page: silent until paid',c==200 and log()==[],(c,j));sid=j['checkoutUrl'].split('/')[-1];rq('/pay',{'id':sid,'status':'complete'},base='http://127.0.0.1:4802');cron();l=log();ok('paid, page closed: rings',len(l)==1 and l[0]['t'].startswith('Réservation payée'),l);print('     ',l and (l[0]['t'],l[0]['b']));cron();rq('/api/booking',{'action':'return','ref':j['ref']});ok('never twice',len(log())==1)
n=[rq('/api/booking',{'action':'return','ref':'AMK-0001-ZZ%02d'%i},cf_connecting_ip='6.6.6.6')[0] for i in range(18)];ok('guessing references stops after 15',n[:15]==[404]*15 and n[15:]==[429]*3,n);ok('others are not blocked',rq('/api/booking',{'action':'return','ref':j['ref']},cf_connecting_ip='6.6.6.7')[0]==200)
P('/mode/down');t=time.time();ok('push down: client not slowed',bk(5,'11:00',8)[0]==200 and time.time()-t<1.5);print('FAILS',bad)
