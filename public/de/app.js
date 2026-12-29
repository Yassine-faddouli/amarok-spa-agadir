window.L10N={"Massage & Hammam": "Massage & Hammam", "1 h": "1 h", "Massage 4 mains": "4-Hände-Massage", "Massage amincissant": "Figurformende Massage", "Massage relaxant": "Entspannungsmassage", "Massage tonifiant": "Belebende Massage", "2 h": "2 h", "Massage 4 mains pierres chaudes": "4-Hände-Hot-Stone-Massage", "Massage spécial dos": "Rückenmassage", "30 min": "30 min", "Les pochons + drainage": "Kräuterstempel + Drainage", "Shiatsu": "Shiatsu", "Réflexologie plantaire": "Fußreflexzonenmassage", "45 min": "45 min", "Massage pierres chaudes": "Hot-Stone-Massage", "Hammam + gommage": "Hammam + Peeling", "Massage + Hammam + gommage": "Massage + Hammam + Peeling", "3 h": "3 h", "Trop de demandes. Réessayez dans quelques minutes.": "Zu viele Anfragen. Bitte versuchen Sie es in ein paar Minuten erneut.", "Erreur serveur. Réessayez.": "Serverfehler. Bitte versuchen Sie es erneut.", "Réservation introuvable.": "Buchung nicht gefunden.", "Nom requis.": "Bitte geben Sie einen Namen an.", "Numéro de téléphone incorrect : vérifiez les chiffres et le pays.": "Telefonnummer ungültig: Bitte prüfen Sie Ziffern und Land.", "Ce soin n’est pas disponible au paiement en ligne. Rechargez la page.": "Diese Behandlung kann nicht online bezahlt werden. Bitte laden Sie die Seite neu.", "Le tarif de ce soin a changé. Rechargez la page pour voir le nouveau prix.": "Der Preis dieser Behandlung hat sich geändert. Laden Sie die Seite neu, um den aktuellen Preis zu sehen.", "Choisissez un jour et une heure.": "Wählen Sie einen Tag und eine Uhrzeit.", "Le paiement par carte sera activé très prochainement. Réservez par WhatsApp en attendant.": "Die Kartenzahlung wird in Kürze freigeschaltet. Bis dahin buchen Sie bitte per WhatsApp.", "Trop de demandes. Réessayez plus tard ou écrivez-nous sur WhatsApp.": "Zu viele Anfragen. Versuchen Sie es später erneut oder schreiben Sie uns auf WhatsApp.", "Ce créneau vient d’être pris. Choisissez une autre heure.": "Dieser Termin wurde gerade vergeben. Bitte wählen Sie eine andere Uhrzeit.", "Le paiement en ligne est momentanément indisponible. Réessayez dans un instant.": "Die Online-Zahlung ist gerade nicht verfügbar. Bitte versuchen Sie es gleich noch einmal."};
{
const WA='212661668427',root=document.documentElement,TR=s=>(window.L10N&&window.L10N[s])||s;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

// header shadow + mobile bar + reveal
const hd=$('header.site'),mbar=$('.mbar');
// the floating bar steps aside while a booking / payment form is on screen
const forms=$$('#resa,#payform,#contact,#qb,#ty');const inForm=()=>forms.some(f=>{const r=f.getBoundingClientRect();return r.height&&r.top<innerHeight*.75&&r.bottom>innerHeight*.35;});
function onScroll(){hd&&hd.classList.toggle('sc',scrollY>10);mbar&&mbar.classList.toggle('show',scrollY>420&&!inForm());reveal();}
function reveal(){const h=innerHeight;$$('.rv-up:not(.in)').forEach(el=>{if(el.getBoundingClientRect().top<h*.92)el.classList.add('in')});}
addEventListener('scroll',onScroll,{passive:true});setInterval(reveal,700);onScroll();

// mobile nav
const mnav=$('.mnav'),scrim=$('.scrim');
const bg=$('.burger');function nav(o){if(!mnav||mnav.classList.contains('open')===o)return;mnav.classList.toggle('open',o);scrim&&scrim.classList.toggle('open',o);if(bg){bg.setAttribute('aria-expanded',o);setTimeout(()=>(o?$('[data-close]',mnav):bg).focus({preventScroll:true}),60);}}
$('.burger')&&($('.burger').onclick=()=>nav(true));$$('[data-close]').forEach(b=>b.onclick=()=>nav(false));
addEventListener('keydown',e=>{if(e.key==='Escape')nav(false)});
mnav&&mnav.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.hash&&a.pathname===location.pathname)nav(false);}); // a link to this same page: close the menu to show it

// languages: same page, same choices
$$('.lng').forEach(l=>{const b=$('.lng-b',l),set=o=>{l.classList.toggle('open',o);b.setAttribute('aria-expanded',o);};
  $$('a',l).forEach(a=>{a.dataset.u=a.getAttribute('href');});
  b.onclick=()=>{$$('a',l).forEach(a=>a.setAttribute('href',a.dataset.u+location.search+location.hash));set(!l.classList.contains('open'));};
  document.addEventListener('click',e=>{if(!l.contains(e.target))set(false);});addEventListener('keydown',e=>{if(e.key==='Escape')set(false);});});

// hero slideshow
const slides=$$('.slide'),dots=$$('.dots button');let si=0,timer;
function go(i){if(!slides.length)return;si=(i+slides.length)%slides.length;slides.forEach((s,k)=>{s.classList.toggle('on',k===si);if(k===si){s.style.animation='none';s.offsetHeight;s.style.animation='';}});dots.forEach((d,k)=>d.classList.toggle('on',k===si));const sn=$('.slide-n b');if(sn)sn.textContent='0'+(si+1);}
function auto(){clearInterval(timer);timer=setInterval(()=>go(si+1),6500);}
dots.forEach((d,k)=>d.onclick=()=>{go(k);auto();});if(slides.length){go(0);auto();}

// open status (Africa/Casablanca) — hours from site: every day 08:00–23:00
const OPEN=8*60,CLOSE=23*60;
function casa(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Casablanca',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());const g=t=>p.find(x=>x.type===t).value;return{d:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),m:(+g('hour')%24)*60+ +g('minute')};}
function status(){const {m}=casa(),open=m>=OPEN&&m<CLOSE;$$('.dot').forEach(d=>d.classList.toggle('off',!open));$$('.openTxt').forEach(t=>t.textContent=open?(m>=CLOSE-30?'Offen · schließt bald (23:00)':'Offen · bis 23:00'):'Geschlossen · öffnet um 08:00 Uhr');}
status();setInterval(status,60000);
const H=$('#hours');if(H){const {d}=casa();const N=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];H.innerHTML=[1,2,3,4,5,6,0].map(i=>`<span class="${i===d?'today':''}">${N[i]}</span><span class="${i===d?'today':''}">08:00 – 23:00</span>`).join('');}

// date & time pickers (no year, 24h slots)
(function(){const t=new Date();
  const MO=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  document.querySelectorAll('input[type=date]').forEach(inp=>{const w=document.createElement('div');w.className='dm';
    w.innerHTML='<input class="dm-d" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="JJ" aria-label="Jour" autocomplete="off"><span class="dm-s">/</span><input class="dm-m" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="MM" aria-label="Mois" autocomplete="off"><span class="dm-l"></span>';
    const h=document.createElement('input');h.type='hidden';h.id=inp.id;if(inp.hasAttribute('data-req'))h.setAttribute('data-req','');w.appendChild(h);
    const dd=w.querySelector('.dm-d'),mm=w.querySelector('.dm-m'),lb=w.querySelector('.dm-l');
    const calc=()=>{dd.value=dd.value.replace(/\D/g,'');mm.value=mm.value.replace(/\D/g,'');const d=+dd.value,m=+mm.value;h.value='';lb.textContent='';w.classList.remove('bad');
      if(!d||!m)return;const today=new Date(t.getFullYear(),t.getMonth(),t.getDate());let y=t.getFullYear(),x=new Date(y,m-1,d);if(x<today)x=new Date(++y,m-1,d);
      if(m>12||d>31||x.getMonth()!==m-1||x.getDate()!==d){w.classList.add('bad');lb.textContent='Date invalide';return;}
      h.value=isoD(x);let wd=x.toLocaleDateString('de-DE',{weekday:'long'});lb.textContent=wd.charAt(0).toUpperCase()+wd.slice(1)+' '+d+' '+MO[m-1];w.classList.remove('err');h.classList.remove('err');};
    dd.addEventListener('input',()=>{calc();if(dd.value.length===2||+dd.value>3)mm.focus();});
    mm.addEventListener('input',calc);mm.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!mm.value)dd.focus();});
    const pv=inp.value||new URLSearchParams(location.search).get('d');if(pv&&/^\d{4}-\d{2}-\d{2}$/.test(pv)){dd.value=String(+pv.slice(8));mm.value=String(+pv.slice(5,7));}
    inp.replaceWith(w);calc();
    new MutationObserver(()=>{w.classList.toggle('err',h.classList.contains('err'));if(h.classList.contains('err')&&!dd.value)dd.focus();}).observe(h,{attributes:true,attributeFilter:['class']});});
  document.querySelectorAll('input[type=time]').forEach(inp=>{const sel=document.createElement('select');sel.id=inp.id;if(inp.hasAttribute('data-req'))sel.setAttribute('data-req','');
    for(let m=8*60;m<=22*60;m+=30){const v=`${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;sel.add(new Option(v,v));}
    sel.value=inp.value&&[...sel.options].some(o=>o.value===inp.value)?inp.value:'11:00';inp.replaceWith(sel);});
  const n=new URLSearchParams(location.search).get('n'),nb=document.getElementById('r-nb');if(n&&nb)nb.value=n;
  function isoD(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
})();
// forms → WhatsApp
function send(msg,form){const url='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();const fb=$('.fb',form);if(fb){$('a',fb).href=url;fb.style.display='block';}window.__toast&&window.__toast('Ihre WhatsApp-Nachricht ist fertig: Sie müssen sie nur noch absenden.');}
function need(form){let ok=true;$$('[data-req]',form).forEach(i=>{const bad=!i.value.trim();i.classList.toggle('err',bad);if(bad&&ok){i.focus();ok=false;}});return ok;}
const fr=d=>d?new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}).replace(/\b1 (?=[a-zéû])/,'1 '):'';
// booking helpers: save first (dashboard), then WhatsApp or card
const isoDay=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
async function saveBooking(p){try{const c=new AbortController();const tm=setTimeout(()=>c.abort(),15000);
  const r=await fetch('/api/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create',lang:root.lang,...p}),signal:c.signal});clearTimeout(tm);
  const j=await r.json();if(r.ok&&j.ref)return {ref:j.ref};return {error:TR(j.error)||'Fehler, bitte erneut versuchen.',slot:j.code==='slot'};}catch(e){return {error:'Keine Verbindung, bitte erneut versuchen.'};}}
function openWA(msg,form){const url='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);const fb=form&&$('.fb',form);if(fb){$('a',fb).href=url;fb.style.display='block';}
  if(matchMedia('(pointer:coarse)').matches){location.href=url;return;}send(msg,form);}
const slugOf=sel=>{const o=sel&&sel.selectedOptions[0];return o?o.dataset.s||'':'';};
const canPay=sel=>{const s=slugOf(sel);return !!(window.CATALOG&&window.CATALOG[s]);};
function toPay(sel,pre){try{sessionStorage.setItem('amk-prefill',JSON.stringify(pre))}catch(e){}location.href='/de/payer/?s='+encodeURIComponent(slugOf(sel));}
function busy(btn,on,txt){if(!btn)return;btn.disabled=on;if(on){btn.dataset.t=btn.innerHTML;btn.innerHTML=txt;}else if(btn.dataset.t)btn.innerHTML=btn.dataset.t;}

const rf=$('#resa');if(rf){
  const P=new URLSearchParams(location.search),q=P.get('soin'),qs0=P.get('s');{const s=$('#r-soin');const hit=qs0&&[...s.options].find(o=>o.dataset.s===qs0)||q&&[...s.options].find(o=>o.text===q);if(hit)s.value=hit.value;}
  const soin=$('#r-soin'),note=$('#r-cardnote'),payB=$('[data-ch=carte]',rf);
  const nbS=$('#r-nb');const rph=window.AmkPhone&&window.AmkPhone($('#r-tel'));const itemOf=()=>window.CATALOG&&window.CATALOG[slugOf(soin)];let di=0;const durOf=()=>{const c=itemOf();return c?(c.opts[di]||c.opts[0]).dur:'1 h';};
  // several people: the price of each one and the total, on the page and in the message
  const pri=p=>+nbS.value>1?p+' DH pro Person, gesamt '+p*nbS.value+' DH':p+' DH';
  const tot=()=>{let e=$('#r-tot');if(!e){e=document.createElement('p');e.id='r-tot';e.className='hint';e.style.cssText='margin:-4px 0 14px;color:var(--gold2)';e.setAttribute('aria-live','polite');$('#r-durs-w').after(e);}const c=itemOf(),n=+nbS.value,p=c&&(c.opts[di]||c.opts[0]).price;e.hidden=!(p&&n>1);e.textContent=p?n+' × '+p+' DH = '+n*p+' DH':'';};
  const drawDur=()=>{di=0;const c=itemOf(),w=$('#r-durs-w');w.hidden=!(c&&c.opts.length>1);$('#r-durs').innerHTML=w.hidden?'':c.opts.map((o,i)=>`<label><input type="radio" name="rdur" value="${i}" ${i?'':'checked'}><span>${o.lbl||o.dur} · ${o.price} DH</span></label>`).join('');};drawDur();
  const sync=()=>{const ok=!soin.value||canPay(soin);payB.hidden=!ok;note.hidden=ok;};
  // coming back from the card page: keep what was already typed
  try{const p=JSON.parse(sessionStorage.getItem('amk-prefill')||'null');if(p&&P.get('garde')){sessionStorage.removeItem('amk-prefill');const set=(id,v)=>{if(v)$(id).value=v;};set('#r-name',p.name);set('#r-tel',p.tel);set('#r-msg',p.note);set('#r-date',p.date);set('#r-time',p.time);if(p.persons)nbS.value=String(Math.min(+p.persons||1,6));const c=itemOf(),i=c?c.opts.findIndex(o=>o.dur===p.dur):-1;if(i>0){di=i;$$('#r-durs input')[i].checked=true;}}}catch(e){}
  const rcal=window.AmkCal&&$('#r-cal')?window.AmkCal($('#r-cal'),{dateInput:$('#r-date'),timeInput:$('#r-time'),getDur:durOf,getPersons:()=>parseInt(nbS.value)||1}):null;
  ['#r-durs','#r-soin','#r-nb'].forEach(k=>$(k).addEventListener('change',()=>setTimeout(tot)));setTimeout(tot);$('#r-durs').addEventListener('change',e=>{di=+e.target.value;rcal&&rcal.refresh();});soin.addEventListener('change',()=>{sync();drawDur();rcal&&rcal.refresh();});nbS.addEventListener('change',()=>rcal&&rcal.refresh());sync();
  let ch='whatsapp';$$('[data-ch]',rf).forEach(b=>b.addEventListener('click',()=>{ch=b.dataset.ch;}));
  rf.addEventListener('submit',async e=>{e.preventDefault();ch=(e.submitter&&e.submitter.dataset.ch)||ch;
    const miss='Bitte füllen Sie die mit * markierten Felder aus.';if(!soin.value||!$('#r-name').value.trim()||!$('#r-tel').value.trim()){need(rf);$('#r-err').textContent=miss;window.__toast(miss,1);return;}
    if(rcal&&(!$('#r-date').value||!$('#r-time').value)){need(rf);rcal.flag();$('#r-err').textContent='Wählen Sie im Kalender einen Tag und dann eine Uhrzeit.';return;}
    if(!need(rf)){$('#r-err').textContent=miss;return;}
    const v=id=>$(id).value.trim();const tit=($('input[name=tit]:checked',rf)||{}).value||'';
    if(rph?!rph.valid():v('#r-tel').replace(/\D/g,'').length<8){$('#r-tel').classList.add('err');$('#r-tel').focus();$('#r-err').textContent='Telefonnummer ungültig: Bitte prüfen Sie Ziffern und Land.';return;}
    const telV=rph?rph.e164():v('#r-tel'),telP=rph?rph.pretty():v('#r-tel');
    $('#r-err').textContent='';
    if(ch==='carte'&&canPay(soin)){toPay(soin,{dur:durOf(),name:v('#r-name'),tel:telV,date:v('#r-date'),time:v('#r-time'),persons:v('#r-nb'),note:v('#r-msg')});return;}
    const btn=e.submitter||$('[data-ch=whatsapp]',rf);busy(btn,true,'Wird gespeichert …');
    const sv=await saveBooking({channel:'whatsapp',title:tit,item:{id:slugOf(soin),name:soin.value,dur:itemOf()?durOf():''},persons:v('#r-nb'),name:v('#r-name'),tel:telV,date:v('#r-date'),time:v('#r-time'),note:v('#r-msg'),website:''});
    busy(btn,false);
    if(sv.error){$('#r-err').textContent=sv.error;if(sv.slot&&rcal){rcal.refresh(true);rcal.flag();}return;}const ref=sv.ref;
    const msg=`Hallo Amarok Spa 👋\nBuchungsanfrage – Ref. ${ref}\n• Anrede: ${tit}\n• Vor- & Nachname: ${v('#r-name')}\n• Telefon: ${telP}\n• Personenzahl: ${v('#r-nb')}\n• Wunschdatum: ${fr(v('#r-date'))}\n• Wunschzeit: ${v('#r-time')}\n• Ich möchte: ${itemOf()?(itemOf().fr||itemOf().name)+' ('+durOf()+' · '+pri((itemOf().opts[di]||itemOf().opts[0]).price)+')':soin.value}${v('#r-msg')?'\n• Nachricht: '+v('#r-msg'):''}\nVielen Dank!`;
    openWA(msg,rf);});}
const cf=$('#contact');if(cf){cf.addEventListener('submit',e=>{e.preventDefault();if(!need(cf))return;const v=id=>$(id).value.trim();
  const msg=`Hallo Amarok Spa 👋\n${v('#c-msg')}\n\n— ${v('#c-name')}${v('#c-tel')?' · '+v('#c-tel'):''}`;send(msg,cf);});}
$$('#year').forEach(y=>y.textContent=new Date().getFullYear());

// ---------- v3 ----------
// opening animation
function ready(){root.classList.add('ready');reveal();}
if(root.classList.contains('intro-on')){
  let done=false;const end=()=>{if(done)return;done=true;root.classList.add('intro-out');setTimeout(ready,250);setTimeout(()=>{root.classList.remove('intro-on','intro-out');},1300);try{sessionStorage.setItem('amk-intro','1')}catch(e){}};
  const it=$('.intro');it&&it.addEventListener('click',end);addEventListener('keydown',end,{once:true});setTimeout(end,2500);
}else{requestAnimationFrame(()=>requestAnimationFrame(ready));}
// progress bar + back to top
const prog=$('.prog'),top=$('.totop');
function onS2(){const h=document.documentElement.scrollHeight-innerHeight;prog&&(prog.style.transform=`scaleX(${h>0?scrollY/h:0})`);top&&top.classList.toggle('show',scrollY>900);}
addEventListener('scroll',onS2,{passive:true});onS2();
top&&(top.onclick=()=>scrollTo({top:0,behavior:'smooth'}));
// slide counter
// page transitions (internal .html links)
$$('a[href^="/"]').forEach(a=>a.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey||a.target==='_blank')return;const href=a.getAttribute('href');if(!href||(a.hash&&a.pathname===location.pathname))return;ev.preventDefault();root.classList.add('leaving');setTimeout(()=>{location.href=href},280);}));
addEventListener('pageshow',e=>{if(e.persisted){root.classList.remove('leaving');root.classList.add('ready');}});
// mobile accordion
$$('.mnav .grp>button').forEach(b=>b.onclick=()=>{const g=b.parentElement;const o=!g.classList.contains('open');g.classList.toggle('open',o);b.setAttribute('aria-expanded',o);});
// filters
$$('.filters').forEach(f=>{const grid=f.nextElementSibling;f.querySelectorAll('button').forEach(b=>b.onclick=()=>{f.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));const k=b.dataset.f;grid.querySelectorAll('.pcard').forEach(c=>{const show=k==='all'||(c.dataset.f||'').split(' ').includes(k);c.classList.toggle('hide',!show);if(show){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');c.classList.add('in');}});});});
// toast
const toast=$('.toast');let tt;function showToast(m,bad){if(!toast)return;$('span',toast).textContent=m;$('i',toast).textContent=bad?'!':'✓';toast.classList.toggle('bad',!!bad);toast.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('show'),4200);}
window.__toast=showToast;
// an error leaves as soon as the client corrects it, and never hides the page while he fills the form
const calm=()=>{toast&&toast.classList.contains('bad')&&toast.classList.remove('show')};addEventListener('pointerdown',calm);
['input','change','click'].forEach(v=>document.addEventListener(v,e=>{const f=e.target.closest&&e.target.closest('form');if(v!=='click')calm();if(f)setTimeout(()=>{$$('.err',f).forEach(i=>{if(i.value&&i.value.trim())i.classList.remove('err')});const m=$('#r-err',f);if(m&&!$('.err',f))m.textContent='';});},true));
// quick booking (home)
const qb=$('#qb');if(qb){const qs=$('#qb-soin'),qpay=$('[data-ch=carte]',qb);let qch='whatsapp';$$('[data-ch]',qb).forEach(b=>b.addEventListener('click',()=>{qch=b.dataset.ch;}));const qsync=()=>{qpay.hidden=!canPay(qs);};qs.addEventListener('change',qsync);qsync();
  qb.addEventListener('submit',e=>{e.preventDefault();const ch=(e.submitter&&e.submitter.dataset.ch)||qch;const nb=parseInt($('#qb-nb').value)||1;
  if(ch==='carte'&&canPay(qs)){toPay(qs,{persons:nb});return;}
  location.href='/de/reservation/?s='+encodeURIComponent(slugOf(qs))+'&n='+Math.min(nb,6)+'#resa';});}
// parallax on exception band
const px=$$('.except .bg, .phead .bg');function para(){px.forEach(b=>{const r=b.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;b.style.translate=`0 ${(r.top*-0.12).toFixed(1)}px`;});}
addEventListener('scroll',para,{passive:true});para();
// header hide/show on scroll direction
let lastY=scrollY;addEventListener('scroll',()=>{const y=scrollY;if(hd){const mOpen=mnav&&mnav.classList.contains('open');hd.classList.toggle('hide',y>lastY&&y>320&&!mOpen);}lastY=y;},{passive:true});
// fade images in once decoded
$$('img[loading]').forEach(i=>{const ok=()=>i.classList.add('ok');if(i.complete&&i.naturalWidth)ok();else{i.addEventListener('load',ok);i.addEventListener('error',ok);}});
// word reveal for section headlines
$$('.head h2, .split h2, .why h2, .cta h2, .except h2, .seo h2, .rv-top h2').forEach(h=>{if(h.dataset.split)return;h.dataset.split=1;
  [...h.childNodes].forEach(n=>{if(n.nodeType===3){const f=document.createDocumentFragment();n.textContent.split(/([ \t\r\n]+)/).forEach(w=>{if(!w)return;if(/^[ \t\r\n]+$/.test(w)){f.append(w);return;}const o=document.createElement('span');o.className='wd';const i=document.createElement('span');i.textContent=w;o.append(i);f.append(o);});n.replaceWith(f);}
  else if(n.nodeType===1&&n.tagName!=='BR'){const o=document.createElement('span');o.className='wd';const i=document.createElement('span');n.replaceWith(o);i.append(n);o.append(i);}});
  h.querySelectorAll('.wd>span').forEach((s,k)=>s.style.transitionDelay=(k*0.05)+'s');
  const host=h.closest('.rv-up');if(!host){h.classList.add('rv-up');}});
reveal();
}
