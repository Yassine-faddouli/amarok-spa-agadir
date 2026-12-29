import json,urllib.request as R,urllib.error as E,datetime as D,concurrent.futures as F,time
B='http://127.0.0.1:4720';bad=0;O=R.build_opener(R.ProxyHandler({}))
day=lambda n:str(D.date.today()+D.timedelta(n))
def ok(n,c,x=''):
    global bad;bad+=not c;print('OK ' if c else 'XX ',n,'' if c else str(x)[:260])
def rq(p,b=None,**h):
    q=R.Request(B+p,json.dumps(b).encode() if b is not None else None,{'content-type':'application/json',**{k.replace('_','-'):v for k,v in h.items()}})
    try:r=O.open(q,timeout=60)
    except E.HTTPError as e:r=e
    t=r.read()
    try:return r.status,json.loads(t)
    except Exception:return r.status,t[:200]
adm=lambda b=None:rq('/api/admin',b,x_admin_key='a'*64)
def bk(i,t='15:00',d=5,ch='whatsapp',pers=1,item=None,**k):
    return rq('/api/booking',{'action':'create','lang':'fr','channel':ch,'item':item or {'id':'massage-hammam','name':'Massage & Hammam','dur':'1 h'},'persons':pers,'name':k.pop('name','Client %d'%i),'tel':k.pop('tel','+2126%08d'%(12000000+i)),'date':day(d),'time':t,**k},cf_connecting_ip='8.8.%d.%d'%(i//250,i%250))
cfg=lambda **k:adm({'config':{**adm()[1]['rest']['config'],**k}})
ok('ordinary request',bk(1)[0]==200)
for n,a in {'yesterday':dict(d=-1),'after 60 days':dict(d=61),'before opening':dict(t='06:00'),'too late to finish (22:30)':dict(t='22:30'),'odd minute':dict(t='15:07'),'3 h treatment at 21:00':dict(t='21:00',item={'id':'massage-hammam-gommage','name':'x','dur':'3 h'})}.items():
    r=bk(2,**a);ok('refused: '+n,r[0]!=200,r)
ok('refused: bad phone',bk(3,tel='0612')[0]==400);ok('refused: no name',bk(3,name=' ')[0]==400)
r=bk(4,item={'id':'massage-hammam','name':'Hacked','dur':'1 h','price':1});b=[x for x in adm()[1]['bookings'] if x['ref']==r[1].get('ref')][0];ok('price typed by a hacker is ignored',b['total']==500 and b['service']=='Massage & Hammam',b)
c,j=cfg(capacity=1);ok('capacity 1 saved',j['config']['capacity']==1)
r=[bk(100+i,'10:00') for i in range(5)];ok('5 WhatsApp requests, same hour, 1 place: all kept as requests',all(x[0]==200 for x in r),r)
st=[adm({'ref':x[1]['ref'],'status':'confirmé'}) for x in r];n=sum(1 for x in adm()[1]['bookings'] if x['date']==day(5) and x['time']=='10:00' and x['status']=='confirmé')
print('     ',st[1][1].get('error'));ok('CONFIRM: owner is stopped or warned after the first one',n==1,f'{n} clients confirmed at the same hour with 1 place; answers {[x[0] for x in st]}')
s=rq('/api/slots?dur=60&persons=1')[1]['days'][day(5)];ok('confirmed hour disappears from the site','10:00' not in s)
ref=r[1][1]['ref'];adm({'ref':ref,'status':'annulé'});x=adm({'ref':ref,'status':'confirmé'});ok('RESTORE a cancelled booking on a full hour: warned',x[0]!=200,x[0])
x=adm({'edit':{'name':'Tel client','tel':'0612345678','service':'Massage','duration':'1 h','persons':1,'date':day(5),'time':'10:00','total':300}});ok('owner adds by hand on a full hour: warned',x[0]==409,x)
cfg(capacity=3);K=adm({'manzaKey':'sk_live_abcdefghijklmnop'})
with F.ThreadPoolExecutor(25) as ex: r=list(ex.map(lambda i:bk(200+i,'12:00',ch='carte'),range(25)))
s=[x[0] for x in r];ok('25 card clients, 3 places: exactly 3',s.count(200)==3 and s.count(409)==22,{k:s.count(k) for k in set(s)})
cfg(closedDays=[day(7)],blocked={day(8):['14:00']});ok('closed day refused',bk(300,d=7)[0]==409);ok('blocked hour refused',bk(301,'14:00',8)[0]==409);ok('1 h starting 30 min before a blocked hour refused',bk(302,'13:30',8)[0]==409);ok('next hour fine',bk(303,'14:30',8)[0]==200)
a=bk(400,'16:00',9,tel='+212699999999');b_=bk(401,'16:00',9,tel='+212699999999');n=[x for x in adm()[1]['bookings'] if x['tel']=='+212699999999' and x['status']=='en attente'];ok('SAME client, same hour, sent twice: one request left',len(n)==1,f'{len(n)} identical requests in the list')
r=bk(500,'17:00',9,name='<img src=x onerror=alert(1)>',note='=1+1;"x"\n@SUM(A1)');ok('strange text accepted as text',r[0]==200)
r=bk(501,'17:00',9,pers=6);ok('group bigger than the places refused',r[0]==409,r)
for i in range(9): r=bk(600,'18:00',10+i)
ok('same phone: stopped after 8 in an hour',r[0]==429,r)
ok('signed out: no list',rq('/api/admin')[0]==401)
print('FAILS',bad)
