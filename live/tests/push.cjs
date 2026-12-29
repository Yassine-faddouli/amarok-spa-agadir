// fake push service: checks the signature and opens each message with the reference library, like a phone would
const http=require('http'),crypto=require('crypto'),ece=require('http_ece');const P={},LOG=[];let mode='ok';
const mk=id=>{const e=crypto.createECDH('prime256v1');e.generateKeys();const auth=crypto.randomBytes(16);P[id]={e,auth};return{endpoint:`http://127.0.0.1:4803/p/${id}`,keys:{p256dh:e.getPublicKey().toString('base64url'),auth:auth.toString('base64url')}}};
http.createServer((q,s)=>{const c=[];q.on('data',d=>c.push(d));q.on('end',()=>{const b=Buffer.concat(c),o=(n,x)=>{s.writeHead(n,{'content-type':'application/json','access-control-allow-origin':'*'});s.end(JSON.stringify(x))};
 if(q.url.startsWith('/new/'))return o(200,mk(q.url.slice(5)));if(q.url=='/log')return o(200,LOG);if(q.url=='/reset'){LOG.length=0;mode='ok';return o(200,{})}if(q.url.startsWith('/mode/')){mode=q.url.slice(6);return o(200,{})}
 const id=q.url.slice(3),p=P[id];if(!p||mode=='gone'&&id=='old')return o(410,{});if(mode=='down')return o(503,{});
 try{const m=/^vapid t=([^,]+), k=(.+)$/.exec(q.headers.authorization),[h,y,g]=m[1].split('.'),raw=Buffer.from(m[2],'base64url');
  const key=crypto.createPublicKey({key:{kty:'EC',crv:'P-256',x:raw.subarray(1,33).toString('base64url'),y:raw.subarray(33).toString('base64url')},format:'jwk'});
  const sig=crypto.verify('sha256',Buffer.from(h+'.'+y),{key,dsaEncoding:'ieee-p1363'},Buffer.from(g,'base64url')),cl=JSON.parse(Buffer.from(y,'base64url'));
  const t=ece.decrypt(b,{version:'aes128gcm',privateKey:p.e,authSecret:p.auth.toString('base64url')}).toString();
  LOG.push({id,sig,aud:cl.aud,exp:cl.exp-Date.now()/1000|0,sub:cl.sub,ttl:q.headers.ttl,urg:q.headers.urgency,enc:q.headers['content-encoding'],len:b.length,...JSON.parse(t)});o(201,{})}catch(e){LOG.push({id,err:String(e)});o(400,{e:String(e)})}})}).listen(4803);
