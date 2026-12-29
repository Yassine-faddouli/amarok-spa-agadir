import json,urllib.request as R,urllib.error as E,datetime as D,hashlib,sys,subprocess,os
S=sys.argv[1];spa=S=='spa';B='http://127.0.0.1:'+('4720' if spa else '4700');bad=0;O=R.build_opener(R.ProxyHandler({}));day=lambda n:str(D.date.today()+D.timedelta(n))
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:300])
def rq(p,b=None,k=None,**h):
    q=R.Request(B+p,json.dumps(b).encode() if b is not None else None,{'content-type':'application/json',**({'x-admin-key':k} if k else {}),**{a.replace('_','-'):v for a,v in h.items()}})
    try:r=O.open(q,timeout=60)
    except E.HTTPError as e:r=e
    t=r.read()
    try:return r.status,json.loads(t)
    except Exception:return r.status,t[:200]
acc=lambda b=None,k=None,**h:rq('/api/account',b,k,**h);adm=lambda b=None,k=None:rq('/api/admin',b,k)
rest=lambda j:j.get('rest',j)
a=acc()[1];pr=lambda c,s=None:hashlib.pbkdf2_hmac('sha256',c.encode(),(s or a['code']).encode(),310000).hex()
bpr=lambda p:hashlib.scrypt(p.encode(),salt=a['salt'].encode() if False else bytes.fromhex(a['salt']) if False else a['salt'].encode(),n=16384,r=8,p=1,dklen=32).hex()
if spa: OWN='a'*64
else: OWN=acc({'op':'login','proof':bpr('test-local')})[1]['pass']
tok=lambda r:r[1].get('token') or r[1].get('pass')
ok('owner signed in',adm(k=OWN)[0]==200 and rest(adm(k=OWN)[1])['me']=={'owner':True})
C='K7PQ-M3XD-92TA';C2='ABCD-EFGH-2345'
r=acc({'op':'teamAdd','name':' Karim ','proof':pr(C)},OWN);ok('owner adds Karim',r[0]==200 and [x['name'] for x in r[1]['team']]==['Karim'],r);K=r[1]['team'][0]['id']
ok('list never gives code or fingerprint',set(r[1]['team'][0])=={'id','name','at','last'},r[1])
for n,e in {'':400,'   ':400,'<b>':200,'KARIM':409,'karim':409,'admin':400,'Gerant':400,'123':400}.items():
    r=acc({'op':'teamAdd','name':n,'proof':pr('X'+n)},OWN);ok(f'name "{n}" -> {e}',r[0]==e,r)
ok('strange name cleaned',[x['name'] for x in acc({'op':'team'},OWN)[1]['team']]==['Karim','b'],acc({'op':'team'},OWN)[1]);[acc({'op':'teamDel','id':x['id']},OWN) for x in acc({'op':'team'},OWN)[1]['team'] if x['name']=='b']
ok('no proof: refused',acc({'op':'teamAdd','name':'Zed'},OWN)[0]==400)
ok('stranger cannot list',acc({'op':'team'})[0]!=200);ok('stranger cannot add',acc({'op':'teamAdd','name':'Pirate','proof':pr('P')})[0]!=200)
ok('wrong code refused',acc({'op':'login','proof':pr('zz'),'code':pr(C2)})[0]==401);print('     ',acc({'op':'login','proof':pr('zz'),'code':pr(C2)})[1])
r=acc({'op':'login','proof':pr('zz'),'code':pr(C)});T=tok(r);ok('Karim signs in with his code',r[0]==200 and T and T.startswith('m.'),r)
j=adm(k=T);ok('Karim sees the bookings, marked as himself',j[0]==200 and rest(j[1])['me']=={'owner':False,'name':'Karim'} and rest(j[1])['manzaInfo'] is None,j[1])
ok('last sign-in kept',acc({'op':'team'},OWN)[1]['team'][0]['last'])
# forged passes
p=T.split('.');ok('longer date: refused',adm(k='.'.join([p[0],p[1],str(int(p[2])+1000),p[3]]))[0]==401);ok('other id: refused',adm(k='.'.join([p[0],'0'*12,p[2],p[3]]))[0]==401);ok('old date: refused',adm(k='.'.join([p[0],p[1],'1000000000000',p[3]]))[0]==401)
# forbidden
no=[('the Manza key',{'manzaKey':'sk_live_abcdefghijklmnop'}),('remove the Manza key',{'manzaKey':''}),('nothing known',{'op':'zzz'}),('Manza key hidden in a booking change',{'manzaKey':'sk_live_abcdefghijklmnop','op':'booking','ref':'AMK-1','config':{},'edit':{}})]
if not spa:
    F=adm(k=OWN)[1]['fleet'];c0=F[0]
    no+=[('site settings',{'op':'settings','settings':{'showFleet':True}}),('card payment on',{'op':'settings','settings':{'payOnline':True}}),('a price',{'op':'car','car':{'id':c0['id'],'day':1}}),('new car',{'op':'car','car':{'name':'X','day':1}}),('delete a car',{'op':'carDel','id':c0['id']}),('car order',{'op':'carOrder','ids':[]}),('car photo',{'op':'photo','id':c0['id'],'data':'data:image/png;base64,AAAA'}),('delete a booking',{'op':'bookingDel','ref':'AMK-1'})]
for n,b in no: r=adm(b,T);ok('Karim refused: '+n,r[0]==403,r)
for n,b in {'change the password':{'op':'password','salt':'0'*32,'proof':'0'*64,'old':'0'*64},'owner email':{'op':'email','email':'x@y.ma'},'see the team':{'op':'team'},'add someone':{'op':'teamAdd','name':'Ami','proof':pr('A')},'new code':{'op':'teamCode','id':K,'proof':pr('A')},'remove someone':{'op':'teamDel','id':K}}.items(): r=acc(b,T);ok('Karim refused: '+n,r[0]==403,r)
ok('Karim: account page closed',acc(k=T)[0]==403)
ok('nothing moved',(rest(adm(k=OWN)[1])['manza'] is False) and len(acc({'op':'team'},OWN)[1]['team'])==1)
if not spa: ok('cars and prices unchanged',adm(k=OWN)[1]['fleet']==F)
# allowed, with his name
if spa:
    r=rq('/api/booking',{'action':'create','lang':'fr','channel':'whatsapp','item':{'id':'massage-hammam','name':'Massage & Hammam','dur':'1 h'},'persons':1,'name':'Sara','tel':'+212612345678','date':day(5),'time':'15:00'});ref=r[1]['ref']
    r=adm({'ref':ref,'status':'confirmé'},T);ok('Karim confirms: his name is kept',r[0]==200 and r[1]['booking']['history'][-1]['by']=='Karim',r)
    r=adm({'edit':{'name':'Sara','tel':'0612345678','service':'Massage & Hammam','duration':'1 h','persons':1,'date':day(6),'time':'16:00','total':450},'ref':ref},T);h=r[1]['booking']['history'][-1]['by'];ok('Karim moves it and changes the price: both written',h.startswith('Karim · modifiée') and 'avant : '+day(5) in h and 'prix avant : 500 DH' in h,h);print('     ',h)
    r=adm({'edit':{'name':'Tel','tel':'0612345679','service':'Massage','duration':'1 h','persons':1,'date':day(6),'time':'10:00','total':300}},T);ok('Karim adds one by hand',r[0]==200 and r[1]['booking']['history'][0]['by']=='Karim',r)
    r=adm({'ref':ref,'adminNote':'vient avec une amie'},T);ok('Karim writes a note',r[0]==200)
    cf=rest(adm(k=T)[1])['config'];r=adm({'config':{**cf,'closedDays':[day(9)]}},T);ok('Karim closes a day, his name is kept',r[0]==200 and r[1]['config']['closedDays']==[day(9)] and r[1]['config']['by']=='Karim',r)
    r=adm({'ref':ref,'status':'annulé','by':'Abdellah'},T);ok('cannot sign as someone else',r[1]['booking']['history'][-1]['by']=='Karim',r)
    r=adm({'ref':ref,'status':'confirmé'},OWN);ok('owner still written as admin',r[1]['booking']['history'][-1]['by']=='admin',r)
    ok('public pages never show names','Karim' not in json.dumps(rq('/api/slots?dur=60&persons=1')[1]))
else:
    q={'from':day(20),'to':day(23),'h1':'10:00','h2':'10:00'}
    r=adm({'op':'bookingNew','booking':{'carId':c0['id'],'name':'Sara','tel':'0612345678','status':'confirmée',**q},'by':'Abdellah'},T);ref=r[1]['done']['ref'];g=lambda k=OWN:[x for x in adm(k=k)[1]['bookings'] if x['ref']==ref][0];ok('Karim adds a booking: his name, not the one he sends',g()['history'][0]['by']=='Karim · réservation manuelle',g())
    ok('answer after an action still limited',r[1]['me']=={'owner':False,'name':'Karim'} and r[1]['manzaInfo'] is None)
    r=adm({'op':'booking','ref':ref,'status':'en location'},T);ok('Karim hands over the car',g()['history'][-1]=={**g()['history'][-1],'status':'en location','by':'Karim'},g()['history'])
    t0=g()['total'];n0=len(g()['history']);adm({'op':'booking','ref':ref,'total':str(t0),'adminNote':'x'},T);ok('same amount: nothing written',len(g()['history'])==n0)
    adm({'op':'booking','ref':ref,'total':'777'},T);ok('Karim changes the amount: written',g()['history'][-1]['by']==f'Karim · montant {t0} DH → 777 DH',g()['history'][-1]);print('     ',g()['history'][-1]['by'])
    adm({'op':'booking','ref':ref,'edit':{'carId':c0['id'],'name':'Sara','tel':'0612345678',**q,'to':day(24)}},T);ok('Karim changes the dates: written',g()['history'][-1]['by']=='Karim · dates ou voiture modifiées',g()['history'][-1])
    r=adm({'op':'block','block':{'carId':c0['id'],'from':day(40),'to':day(41),'note':'vidange'}},T);x=r[1]['blocks'][-1];ok('Karim blocks dates, his name is kept',r[0]==200 and x['by']=='Karim',r);ok('Karim unblocks',adm({'op':'blockDel','id':x['id']},T)[1]['blocks']==[])
    adm({'op':'booking','ref':ref,'status':'annulée'},T);ok('a cancelled booking: Karim cannot delete it',adm({'op':'bookingDel','ref':ref},T)[0]==403);ok('owner can',adm({'op':'bookingDel','ref':ref},OWN)[0]==200)
    ok('older pages still work for Karim',adm(k=T)[0]==200 and rq('/api/admin?old=0',k=T)[0]==200)
# alerts
new=lambda i:json.loads(O.open(f'http://127.0.0.1:4803/new/{i}').read());logp=lambda:json.loads(O.open('http://127.0.0.1:4803/log').read());O.open('http://127.0.0.1:4803/reset').read()
al=lambda b,k:rq('/api/alert',b,k);so,sk,sk2=new('own'+S),new('kar'+S),new('kar2'+S)
def make(i): 
    if spa: return rq('/api/booking',{'action':'create','lang':'fr','channel':'whatsapp','item':{'id':'massage-hammam','name':'Massage & Hammam','dur':'1 h'},'persons':1,'name':'C%d'%i,'tel':'+2126700000%02d'%i,'date':day(7),'time':'15:00'},cf_connecting_ip='9.9.9.%d'%i)
    return rq('/api/booking',{'action':'create','fn':'Sara','ln':'C%d'%i,'cc':'+212','tel':'06700000%02d'%i,'car':c0['id'],'from':day(50+i),'to':day(52+i),'h1':'10:00','h2':'10:00','live':False,'lang':'fr'},x_t='k%d'%i)
ok('owner phone on',al({'op':'on','sub':so},OWN)[1].get('n')==1);r=al({'op':'on','sub':sk},T);ok('Karim phone on; he counts only his own',r[1].get('n')==1,r);ok('owner counts all',al({'op':'have','ep':so['endpoint']},OWN)[1]=={'on':True,'n':2})
import time
def rung(i): 
    O.open('http://127.0.0.1:4803/reset').read();r=make(i);assert r[0]==200,r;time.sleep(1.8);return sorted(x['id'] for x in logp())
x=rung(1);ok('new booking: both phones ring',x==sorted(['own'+S,'kar'+S]),x)
al({'op':'others','ep':sk['endpoint']},T);ok('"cut the others" by Karim leaves the owner phone',al({'op':'have','ep':so['endpoint']},OWN)[1]=={'on':True,'n':2})
# a phone set up by the owner, then used by Karim
al({'op':'on','sub':sk2},OWN);r=al({'op':'have','ep':sk2['endpoint']},T);ok('phone set up by the owner becomes Karim\'s when he uses it',r[1]=={'on':True,'n':2},r)
# new code
r=acc({'op':'teamCode','id':K,'proof':pr(C2)},OWN);ok('new code',r[0]==200 and r[1]['team'][0]['last'] is None,r);ok('old pass dead at once',adm(k=T)[0]==401);ok('old code dead',acc({'op':'login','proof':pr('zz'),'code':pr(C)})[0]==401);ok('his phones are silent',al({'op':'have','ep':so['endpoint']},OWN)[1]['n']==1)
T=tok(acc({'op':'login','proof':pr('zz'),'code':pr(C2)}));ok('new code works',adm(k=T)[0]==200);al({'op':'on','sub':sk},T)
# removed
r=acc({'op':'teamDel','id':K},OWN);ok('removed',r[1]['team']==[]);ok('pass dead at once',adm(k=T)[0]==401 and al({'op':'have','ep':''},T)[0]==401);ok('code dead',acc({'op':'login','proof':pr('zz'),'code':pr(C2)})[0]==401);x=rung(2);ok('his phone no longer rings, the owner\'s does',x==['own'+S],x)
ok('new code for a removed person: refused',acc({'op':'teamCode','id':K,'proof':pr(C)},OWN)[0]==404)
for x in ['', "' OR 1=1 --",None,5]: acc({'op':'teamDel','id':x},OWN)
ok('strange ids harmless',al({'op':'have','ep':so['endpoint']},OWN)[1]['n']==1)
# limits
for i in range(20): r=acc({'op':'teamAdd','name':'Pers '+chr(65+i),'proof':pr('L%d'%i)},OWN)
ok('20 people',r[0]==200);ok('21st refused',acc({'op':'teamAdd','name':'Trop','proof':pr('T')},OWN)[0]==409)
for i in range(11): r=al({'op':'on','sub':new(f'm{i}{S}')},OWN)
ok('12 phones',r[1].get('n')==12,r);r=al({'op':'on','sub':new('m99'+S)},OWN);ok('13th phone: clear message, nobody is cut silently',r[0]==409,r);print('     ',r[1])
r=[acc({'op':'login','proof':pr('zz'),'code':pr('G%d'%i)},cf_connecting_ip='7.7.7.7',x_real_ip='7.7.7.7',x_t='same')[0] for i in range(13)];ok('guessing codes is stopped after 10',r[:9]==[401]*9 and r[-1]==429,r)
[acc({'op':'teamDel','id':x['id']},OWN) for x in acc({'op':'team'},OWN)[1]['team']]
print('FAILS',bad)
