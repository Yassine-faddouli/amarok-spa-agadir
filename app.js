{
const WA='212661668427';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

// header shadow + mobile bar + reveal
const hd=$('header.site'),mbar=$('.mbar');
function onScroll(){hd&&hd.classList.toggle('sc',scrollY>10);mbar&&mbar.classList.toggle('show',scrollY>420);reveal();}
function reveal(){const h=innerHeight;$$('.rv-up:not(.in)').forEach(el=>{if(el.getBoundingClientRect().top<h*.92)el.classList.add('in')});}
addEventListener('scroll',onScroll,{passive:true});setInterval(reveal,700);onScroll();

// mobile nav
const mnav=$('.mnav'),scrim=$('.scrim');
function nav(o){mnav&&mnav.classList.toggle('open',o);scrim&&scrim.classList.toggle('open',o);}
$('.burger')&&($('.burger').onclick=()=>nav(true));$$('[data-close]').forEach(b=>b.onclick=()=>nav(false));
addEventListener('keydown',e=>{if(e.key==='Escape')nav(false)});

// hero slideshow
const slides=$$('.slide'),dots=$$('.dots button');let si=0,timer;
function go(i){if(!slides.length)return;si=(i+slides.length)%slides.length;slides.forEach((s,k)=>{s.classList.toggle('on',k===si);if(k===si){s.style.animation='none';s.offsetHeight;s.style.animation='';}});dots.forEach((d,k)=>d.classList.toggle('on',k===si));const sn=$('.slide-n b');if(sn)sn.textContent='0'+(si+1);}
function auto(){clearInterval(timer);timer=setInterval(()=>go(si+1),6500);}
dots.forEach((d,k)=>d.onclick=()=>{go(k);auto();});if(slides.length){go(0);auto();}

// open status (Africa/Casablanca) — hours from site: every day 08:00–23:00
const OPEN=8*60,CLOSE=23*60;
function casa(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Casablanca',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());const g=t=>p.find(x=>x.type===t).value;return{d:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),m:(+g('hour')%24)*60+ +g('minute')};}
function status(){const {m}=casa(),open=m>=OPEN&&m<CLOSE;$$('.dot').forEach(d=>d.classList.toggle('off',!open));$$('.openTxt').forEach(t=>t.textContent=open?(m>=CLOSE-30?'Ouvert · ferme bientôt (23h)':'Ouvert maintenant · jusqu’à 23h'):'Fermé · ouvre à 8h');}
status();setInterval(status,60000);
const H=$('#hours');if(H){const {d}=casa();const N=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];H.innerHTML=[1,2,3,4,5,6,0].map(i=>`<span class="${i===d?'today':''}">${N[i]}</span><span class="${i===d?'today':''}">08h – 23h</span>`).join('');}

// forms → WhatsApp
function send(msg,form){const url='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();const fb=$('.fb',form);if(fb){$('a',fb).href=url;fb.style.display='block';}window.__toast&&window.__toast('Votre message WhatsApp est prêt : il ne reste qu’à l’envoyer.');}
function need(form){let ok=true;$$('[data-req]',form).forEach(i=>{const bad=!i.value.trim();i.classList.toggle('err',bad);if(bad&&ok){i.focus();ok=false;}});return ok;}
const fr=d=>d?new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'';
const rf=$('#resa');if(rf){const dt=$('#r-date');const t=new Date();dt.min=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
  const q=new URLSearchParams(location.search).get('soin');if(q){const s=$('#r-soin');[...s.options].forEach(o=>{if(o.text.startsWith(q))s.value=o.value});}
  rf.addEventListener('submit',e=>{e.preventDefault();if(!need(rf))return;const v=id=>$(id).value.trim();const tit=($('input[name=tit]:checked',rf)||{}).value||'';
  const msg=`Bonjour Amarok Spa 👋\nDemande de réservation :\n• Titulaire : ${tit}\n• Nom & prénom : ${v('#r-name')}\n• Téléphone : ${v('#r-tel')}\n• Nombre de personnes : ${v('#r-nb')}\n• Date souhaitée : ${fr(v('#r-date'))}\n• Heure souhaitée : ${v('#r-time')}\n• Je voudrais : ${$('#r-soin').value}${v('#r-msg')?'\n• Message : '+v('#r-msg'):''}\nMerci !`;send(msg,rf);});}
const cf=$('#contact');if(cf){cf.addEventListener('submit',e=>{e.preventDefault();if(!need(cf))return;const v=id=>$(id).value.trim();
  const msg=`Bonjour Amarok Spa 👋\n${v('#c-msg')}\n\n— ${v('#c-name')}${v('#c-tel')?' · '+v('#c-tel'):''}`;send(msg,cf);});}
$$('#year').forEach(y=>y.textContent=new Date().getFullYear());

// ---------- v3 ----------
const root=document.documentElement;
// opening animation
function ready(){root.classList.add('ready');reveal();}
if(root.classList.contains('intro-on')){
  let done=false;const end=()=>{if(done)return;done=true;root.classList.add('intro-out');setTimeout(ready,250);setTimeout(()=>{root.classList.remove('intro-on','intro-out');},1300);try{sessionStorage.setItem('amk-intro','1')}catch(e){}};
  const it=$('.intro');it&&it.addEventListener('click',end);addEventListener('keydown',end,{once:true});setTimeout(end,2600);
}else{requestAnimationFrame(()=>requestAnimationFrame(ready));}
// progress bar + back to top
const prog=$('.prog'),top=$('.totop');
function onS2(){const h=document.documentElement.scrollHeight-innerHeight;prog&&(prog.style.transform=`scaleX(${h>0?scrollY/h:0})`);top&&top.classList.toggle('show',scrollY>900);}
addEventListener('scroll',onS2,{passive:true});onS2();
top&&(top.onclick=()=>scrollTo({top:0,behavior:'smooth'}));
// slide counter
// page transitions (internal .html links)
$$('a[href$=".html"],a[href*=".html?"]').forEach(a=>a.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey||a.target==='_blank')return;const href=a.getAttribute('href');if(!href||href.startsWith('#'))return;ev.preventDefault();root.classList.add('leaving');setTimeout(()=>{location.href=href},280);}));
addEventListener('pageshow',e=>{if(e.persisted){root.classList.remove('leaving');root.classList.add('ready');}});
// mobile accordion
$$('.mnav .grp>button').forEach(b=>b.onclick=()=>{const g=b.parentElement;const o=!g.classList.contains('open');g.classList.toggle('open',o);b.setAttribute('aria-expanded',o);});
// filters
$$('.filters').forEach(f=>{const grid=f.nextElementSibling;f.querySelectorAll('button').forEach(b=>b.onclick=()=>{f.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));const k=b.dataset.f;grid.querySelectorAll('.pcard').forEach(c=>{const show=k==='all'||(c.dataset.f||'').split(' ').includes(k);c.classList.toggle('hide',!show);if(show){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');c.classList.add('in');}});});});
// toast
const toast=$('.toast');let tt;function showToast(m){if(!toast)return;$('span',toast).textContent=m;toast.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('show'),4200);}
window.__toast=showToast;
// quick booking (home)
const qb=$('#qb');if(qb){const d=$('#qb-date');const t=new Date();d.min=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
  qb.addEventListener('submit',e=>{e.preventDefault();const soin=$('#qb-soin').value,nb=$('#qb-nb').value,dv=d.value;
  const msg=`Bonjour Amarok Spa 👋\nJe souhaite réserver :\n• Soin : ${soin}\n• Personnes : ${nb}\n• Date : ${dv?fr(dv):'à convenir'}\nQuelles heures sont disponibles ?`;send(msg,qb);});}
// parallax on exception band
const px=$$('.except .bg, .phead .bg');function para(){px.forEach(b=>{const r=b.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;b.style.translate=`0 ${(r.top*-0.12).toFixed(1)}px`;});}
addEventListener('scroll',para,{passive:true});para();
// header hide/show on scroll direction
let lastY=scrollY;addEventListener('scroll',()=>{const y=scrollY;if(hd){const mOpen=mnav&&mnav.classList.contains('open');hd.classList.toggle('hide',y>lastY&&y>320&&!mOpen);}lastY=y;},{passive:true});
// fade images in once decoded
$$('img[loading]').forEach(i=>{const ok=()=>i.classList.add('ok');if(i.complete&&i.naturalWidth)ok();else{i.addEventListener('load',ok);i.addEventListener('error',ok);}});
// word reveal for section headlines
$$('.head h2, .split h2, .why h2, .cta h2, .except h2, .seo h2, .rv-top h2').forEach(h=>{if(h.dataset.split)return;h.dataset.split=1;
  [...h.childNodes].forEach(n=>{if(n.nodeType===3){const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){f.append(w);return;}const o=document.createElement('span');o.className='wd';const i=document.createElement('span');i.textContent=w;o.append(i);f.append(o);});n.replaceWith(f);}
  else if(n.nodeType===1&&n.tagName!=='BR'){const o=document.createElement('span');o.className='wd';const i=document.createElement('span');n.replaceWith(o);i.append(n);o.append(i);}});
  h.querySelectorAll('.wd>span').forEach((s,k)=>s.style.transitionDelay=(k*0.05)+'s');
  const host=h.closest('.rv-up');if(!host){h.classList.add('rv-up');}});
reveal();
}
