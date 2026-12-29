#!/bin/bash
# Amarok Spa: original program (base.js) + our changes (src/) -> dist/worker.js
cd "$(dirname "$0")"; ES=/home/claude/otp/node_modules/.bin/esbuild; mkdir -p dist
for f in verif resa alertes sw; do $ES src/$f.js --minify --charset=utf8 --log-level=error > src/$f.js.txt || exit 1; done; cp src/admin-ui.js src/admin-ui.js.txt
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
sub('__amkOtp.tel(','__amk.tel('); sub('__amkOtp.page(','__amk.page('); sub('__amkOtp.api(','__amk.otp(')
k='export{A2 as default};'; assert b.count(k)==1; open('dist/worker.js','w',encoding='utf8',newline='').write(b.replace(k,a+k))
P
node --check --input-type=module < dist/worker.js && ls -l dist/worker.js | awk '{print $5}'
