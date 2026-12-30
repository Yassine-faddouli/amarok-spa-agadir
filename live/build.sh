#!/bin/bash
# Amarok Spa: original program (base.js) + our changes (src/) -> dist/worker.js
cd "$(dirname "$0")"; ES=/home/claude/otp/node_modules/.bin/esbuild; mkdir -p dist
for f in verif resa alertes equipe sw; do $ES src/$f.js --minify --charset=utf8 --log-level=error > src/$f.js.txt || exit 1; done; cp src/admin-ui.js src/admin-ui.js.txt
$ES src/main.js --bundle --minify --charset=utf8 --format=iife --platform=neutral --loader:.txt=text --loader:.png=binary --log-level=error --outfile=dist/add.js || exit 1
python3 -I - <<'P'
b=open('base.js',encoding='utf8',newline='').read(); a=open('dist/add.js',encoding='utf8').read().strip()
def sub(x,y,n=1):
    global b; assert b.count(x)==n,(b.count(x),x[:80]); b=b.replace(x,y)
sub('import{env as zt}from"cloudflare:workers";','import{env as zt,waitUntil as __wu}from"cloudflare:workers";')
# reference with the last 4 digits of the client's number
sub('ir=n(()=>"AMK-"+[...crypto.getRandomValues(new Uint8Array(8))].map(','ir=n(T=>(T=(String(T||"").replace(/\\D/g,"").match(/\\d{4}$/)||[""])[0],"AMK-"+(T&&T+"-"))+[...crypto.getRandomValues(new Uint8Array(T?4:8))].map(')
sub('f={ref:ir(),createdAt:u,','f={ref:ir(a.number),createdAt:u,'); sub('E={ref:ir(),createdAt:y,channel:"equipe"','E={ref:ir(s.tel),createdAt:y,channel:"equipe"')
# shorter references: guessing is limited
sub('if(await x("ret:"+t,60,600))return[429,','if(await x("ret:"+t,60,600)||await __amk.missed(t))return[429,')
sub('let h=await dt(g(e.ref,20).toUpperCase());return h?','let h=await dt(g(e.ref,20).toUpperCase());h||await __amk.miss(t);return h?')
sub('if(!i)return[200,{ref:f.ref}];','if(!i){await __amk.twice(f).catch(h=>console.error(h));__amk.tell(f,r);return[200,{ref:f.ref}]}')
sub('let d=await A(g(t.ref,20),a=>{tt.includes(t.status)','let q=await __amk.full(t);if(q)return q;let d=await A(g(t.ref,20),a=>{tt.includes(t.status)')
x='if(t.paid)return await A(e.ref,r=>{if(r.paidAt)return!1;r.status="pay\\xE9",r.paidAt=O(),r.card=t.card,r.history.push({at:r.paidAt,status:"pay\\xE9",by:"Manza"})});'
sub(x,x.replace('return await A(','{let q=!1,z=await A(').replace('if(r.paidAt)return!1;','if(r.paidAt)return q=!1;q=!0;')[:-1]+';q&&__amk.tell(z);return z}')
sub('w(a==="/api/admin"?await a0(e,o,d.origin):','w(a==="/api/admin"?await a0(e,o,d.origin):a==="/api/alert"?await __amk.alert(e,o,d.origin):')
sub('await $t(),await tr()','await $t(),await tr(),await __amk.clean()')
sub('__amkOtp.tel(','__amk.tel('); sub('__amkOtp.page(','__amk.page('); sub('__amkOtp.api(o,i)','__amk.otp(o,i,$I)')
# limits count one IPv6 block as one visitor
sub('let i=e.headers.get("cf-connecting-ip")||"local";','let $I=e.headers.get("cf-connecting-ip")||"local",i=__amk.net($I);')
# the team: each person has a code, sees the bookings and the hours, and his name is kept in the history
sub('async function a0(e,t,r){if(!await lt(e))return[401,{error:"auth"}];','async function a0(e,t,r){let $me=await __amk.who(e);if(!$me)return[401,{error:"auth"}];let $by=$me.owner?"admin":$me.name;if(!$me.owner&&e.method!=="GET"&&__amk.no(t))return[403,{error:"Cette action est r\\xE9serv\\xE9e au propri\\xE9taire."}];')
sub('config:await H(),manza:!!a,manzaInfo:a?{','config:await H(),me:$me.owner?{owner:!0}:{owner:!1,name:$me.name},manza:!!a,manzaInfo:a&&$me.owner?{')
sub('if(t.edit)return await n0(t);','if(t.edit)return await n0(t,$by);'); sub('async function n0({edit:e,ref:t,force:r}){','async function n0({edit:e,ref:t,force:r},$by){')
sub('a.history.push({at:O(),status:t.status,by:"admin"})','a.history.push({at:O(),status:t.status,by:$by})'); sub('...s,history:[{at:y,status:"confirm\\xE9",by:"admin"}]','...s,history:[{at:y,status:"confirm\\xE9",by:$by}]')
sub('by:"admin \\xB7 modifi\\xE9e"+(','by:$by+" \\xB7 modifi\\xE9e"+('); sub('let v=[f.date,f.time].join(" ");','let v=[f.date,f.time].join(" "),$p=f.total;')
sub('" (avant : "+v+")":"")','" (avant : "+v+")":"")+($p!==f.total?" (prix avant : "+($p==null?"aucun":$p+" DH")+")":"")')
sub('i={...o,capacity:','i={...o,by:$by,at:O(),capacity:')
sub('if(t.config){let a=t.config,o=await H(),','if(t.config){let $o=await H();if($o.at&&$o.at!==t.config.at)return[409,{code:"cfg",error:"Ces r\\xE9glages viennent d\\u2019\\xEAtre modifi\\xE9s par "+($o.by==="admin"?"le propri\\xE9taire":$o.by)+". Voici la derni\\xE8re version : refaites votre changement."}];let a=t.config,o=$o,')
sub('a==="/api/account"?await or(e,o,i):','a==="/api/account"?await __amk.account(e,o,i)||await or(e,o,i):'); sub('{error:"Mot de passe incorrect."}','{error:"Mot de passe ou code incorrect."}')
# Manza: the open account in dirhams, the exact reason of a refusal, a key pasted with spaces or quotes
sub('.find(d=>(d.currency_code||d.currency||"").toUpperCase()==="MAD");return r?r.id:null}','.filter(d=>(d.currency_code||d.currency||"").toUpperCase()==="MAD"),$o=r.find(__amk.open);return $o?$o.id:r.length?!1:null}')
sub('if(!r.ok)return{ok:!1,step:"accounts",status:r.status};let d=Zd(await r.json().catch(()=>({})));if(!d)return{ok:!1,step:"none",status:200};','if(!r.ok)return{ok:!1,step:"accounts",status:r.status,type:await __amk.why(r)};let d=Zd(await r.json().catch(()=>({})));if(!d)return{ok:!1,step:d===!1?"closed":"none",status:200};')
sub('!o.ok)return console.error("manza test",o.status,(await o.text()).slice(0,300)),{ok:!1,step:"write",status:o.status};','!o.ok)return{ok:!1,step:"write",status:o.status,type:await __amk.why(o)};')
sub('{ok:!1,step:"read",status:$.status}}n(qt,','{ok:!1,step:"read",status:$.status,type:await __amk.why($)}}n(qt,')
sub('let a=g(t.manzaKey,300);if(!/^sk_live_','let a=g(t.manzaKey,300).replace(/[\\s"\'\\u00ab\\u00bb\\u201c\\u201d\\u2019]/g,"");if(/^pk_/.test(a))return[400,{error:"Ceci est la cl\\xE9 publique (pk_). Copiez la cl\\xE9 secr\\xE8te : elle commence par sk_live_."}];if(!/^sk_live_')
sub('let o=await qt(a,r);if(!o.ok){let i=','let o=await qt(a,r).catch(i=>(console.error(i),{ok:!1,step:"net",status:0}));if(!o.ok){let $w=__amk.reason(o);if($w)return[400,{error:$w+" Rien n\\u2019a \\xE9t\\xE9 enregistr\\xE9."}];let i=')
k='export{A2 as default};'; assert b.count(k)==1; open('dist/worker.js','w',encoding='utf8',newline='').write(b.replace(k,a+k))
P
node --check --input-type=module < dist/worker.js && ls -l dist/worker.js | awk '{print $5}'
