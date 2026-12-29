// Amarok Spa on Cloudflare: everything added around the original program (base.js).
// WhatsApp code, card payment that follows the Manza key, phone alerts, and the owner's safeguards.
// Free names used here come from base.js: zt env, x limited, ne phone, g clean, _ Manza key, dt load, A update, H settings, nt busy bookings, ot free slots, ie minutes, Yt slot free, lt signed in, R now, O date
import { otpApi, otpTel } from './otp-server.js';
import { alerts } from './alerts.js';
import verif from './verif.js.txt';
import resa from './resa.js.txt';
import alertes from './alertes.js.txt';
import sw from './sw.js.txt';
import adminUi from './admin-ui.js.txt';
import badge from './badge.png';
import { T } from './texts.js';

const key = () => zt.OTP_API_KEY || '', ring = alerts({ db: () => zt.DB, any: () => !!zt.PUSH_TEST });
const PAGES = new Set(['/', '/hammam', '/massage', '/pack-massage-hammam', '/offrez-un-package', '/offrir-un-massage', '/nos-bons-cadeaux', '/services', '/reservation', '/payer']);
let seen = 0; // "connected" is remembered for a minute; "not connected" never, so a new key shows at once
const card = async () => { if (Date.now() - seen < 6e4) return true; try { if (await _()) { seen = Date.now(); return true; } } catch (e) { console.error(e); } return false; };
const text = s => ({ element(e) { e.setInnerContent(s); } });
const file = (s, type = 'text/javascript; charset=utf-8', more = {}) => new Response(s, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff', ...more } });
const swap = (h, a, b) => { if (!h.includes(a)) console.error('admin page: text not found', a.slice(0, 60)); return h.replace(a, () => b); };
const plain = async (e, env) => { // the stored page, always whole: it is changed on the way out
  const q = new Request(e); q.headers.delete('if-none-match'); q.headers.delete('if-modified-since'); const r = await env.ASSETS.fetch(q); if (r.status !== 200 || e.method !== 'GET') return { r };
  const h = new Headers(r.headers); ['etag', 'content-length', 'last-modified'].forEach(k => h.delete(k)); return { r, h };
};
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

async function adminPage(e, env) {
  const { r, h } = await plain(e, env); if (!h) return r; let t = await r.text();
  // WhatsApp code: verified or not
  t = swap(t, '<small><a href="tel:${esc(tel)}">${esc(b.tel)}</a></small>', "<small><a href=\"tel:${esc(tel)}\">${esc(b.tel)}</a></small>${b.telOk===true?'<small class=\"vk\">✓ Numéro vérifié</small>':b.telOk===false&&b.status==='en attente'?'<small class=\"vk no\">Numéro non vérifié : appelez d’abord</small>':''}");
  t = swap(t, '<div class="acts"><div class="r2', "<div class=\"acts${b.telOk===false&&b.status==='en attente'?' cf':''}\">${b.telOk===false&&b.status==='en attente'?`<a class=\"cl\" href=\"tel:${esc(tel)}\">Appeler</a>`:''}<div class=\"r2");
  t = swap(t, '</style>', '.who .vk{display:block;width:max-content;max-width:100%;margin-top:8px;padding:7px 12px;border-radius:12px;background:#1F3323;color:#A5DDA9;font-weight:600;font-size:13px}.who .vk.no{background:#38290F;color:#F1C27D}.acts .cl{display:flex;align-items:center;justify-content:center;min-height:44px;margin-bottom:8px;border-radius:12px;background:#C6A264;color:#201A12;font-weight:600;font-size:14px;text-decoration:none}.acts.cf .ok{background:none!important;color:inherit!important;border:1px solid #8A7246!important}#al-top{margin-bottom:26px}#al-top[hidden]{display:none}#al-top{padding:22px 18px}#al-top h3{margin:0 0 8px}#al-top p,#al-set p{color:var(--tx3);font-size:14px;line-height:1.6;margin:0}#al-top .row,#al-set .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}#al-top b,#al-set b{display:inline;margin:0;font:inherit;font-weight:600;color:var(--gold2)}#al-set .al-ok{letter-spacing:0;text-transform:none;font-size:inherit;color:#8fd493}</style>');
  // card payment follows the key
  t = swap(t, 'Collez la clé API Manza d’Amarok pour activer le paiement par carte.', 'Collez la clé API Manza d’Amarok : dès qu’elle est acceptée, les boutons «\u00a0payer par carte\u00a0» apparaissent tout seuls sur le site.');
  t = swap(t, 'Chaque réservation crée sa page de paiement et se confirme toute seule.', 'Les boutons «\u00a0payer par carte\u00a0» sont sur le site. Chaque réservation payée se confirme toute seule.');
  t = swap(t, "$('#pz-key').value='';drawPay(true,j.manzaInfo);", "$('#pz-key').value='';drawPay(true,j.manzaInfo);toast('Clé acceptée. Le paiement par carte est sur le site ✓');");
  // a full hour: he is asked before confirming one more client
  t = swap(t, "const j=await api('POST',{ref:b.ref,status:to});Object.assign(b,j.booking);", "let j;try{j=await api('POST',{ref:b.ref,status:to})}catch(z){if(z.code!=='full')throw z;if(!confirm(z.msg+' Confirmer quand même ?')){x.disabled=false;return}j=await api('POST',{ref:b.ref,status:to,force:true})}Object.assign(b,j.booking);");
  // phone alerts
  t = swap(t, '<link rel="icon"', '<link rel="manifest" href="/otp/admin.webmanifest"><meta name="theme-color" content="#1A1613"><meta name="apple-mobile-web-app-title" content="Amarok Spa"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="icon"');
  t = swap(t, '<div id="tab-res">', '<div id="tab-res"><div class="kpi" id="al-top" hidden></div>');
  t = swap(t, '<div id="tab-acct" hidden><div class="av">', '<div id="tab-acct" hidden><div class="av"><div class="kpi" id="al-set"></div>');
  t = swap(t, '<script src="/catalog.js', '<script src="/otp/alertes.js?v=1"></script><script src="/catalog.js');
  t = swap(t, "if(ST){$('#lf').hidden=true;", adminUi + "\nif(ST){$('#lf').hidden=true;");
  t = swap(t, "$('#app').hidden=false;render();", "$('#app').hidden=false;render();alCheck();");
  return new Response(t, { status: 200, headers: h });
}

async function bookingPage(e, env, path, bare, L) { // the code step goes in front of the WhatsApp button, only when its key is set
  if (bare !== '/reservation' || !key()) return env.ASSETS.fetch(e);
  const { r, h } = await plain(e, env); if (!h) return r;
  return new Response((await r.text()).replace(/<script src="((?:\/\w\w)?\/app\.js\?v=\w+)"[^>]*><\/script>/, (s, u) => `<script src="/otp/verif.js?v=3"></script><script src="/otp/resa.js?v=3"></script>` + s.replace(u, '/otp' + u)), { status: 200, headers: h });
}

globalThis.__amk = {
  tel: vt => key() ? otpTel(key(), vt) : null,
  otp: (b, ip) => otpApi({ key: key(), base: zt.OTP_API_BASE, ip, limit: (n, m, s) => x('otp-' + n, m, s), phone: v => { const q = ne(g(v, 30).replace(/^00/, '+'), 'MA'); return q && q.isValid() ? q.number : null; } }, b),
  // wrong references: 15 a day for one visitor
  missed: async ip => { const r = await zt.DB.prepare('SELECT n FROM rl WHERE k = ? AND exp > ?').bind('miss:' + ip, Math.floor(Date.now() / 1000)).first(); return !!r && r.n >= 15; },
  miss: ip => x('miss:' + ip, 1e9, 86400),
  // the same client sends the same hour again: the new request replaces the old one
  async twice(f) {
    if (!f.date || !f.time) return; const { results } = await zt.DB.prepare("SELECT ref FROM bookings WHERE tel = ? AND date = ? AND time = ? AND status = 'en attente' AND ref <> ? LIMIT 8").bind(f.tel, f.date, f.time, f.ref).all();
    for (const o of results) await A(o.ref, b => { if (b.status !== 'en attente' || b.service !== f.service || b.gift) return false; b.status = 'annulé'; b.history.push({ at: O(), status: 'annulé', by: 'remplacée par une nouvelle demande du client' }); });
  },
  // confirming (or putting back) a client on an hour that has no place left, or that is closed
  async full(t) {
    if (t.force || !['confirmé', 'payé', 'paiement à vérifier'].includes(t.status)) return null;
    const b = await dt(g(t.ref, 20)); if (!b || b.gift || !b.date || !b.time || !['en attente', 'annulé', 'paiement en cours'].includes(b.status) || await Yt(b, b.ref)) return null;
    const c = await H(), l = (await nt(b.date, b.date)).filter(o => o.ref !== b.ref), room = (ot({ ...c, capacity: 1e6, leadMin: -1440, daysAhead: 400 }, l, ie(b.duration), b.persons || 1, b.date, 1)[b.date] || []).includes(b.time);
    const s = he(b.time), z = s + ie(b.duration), n = l.filter(o => he(o.time) < z && he(o.time) + ie(o.duration) > s).reduce((k, o) => k + (o.persons || 1), 0);
    return [409, { code: 'full', error: room ? `Cette heure est complète : ${n} ${n > 1 ? 'personnes déjà confirmées' : 'personne déjà confirmée'} pour ${c.capacity} ${c.capacity > 1 ? 'places' : 'place'}.` : 'Cette heure est fermée ou bloquée dans vos disponibilités.' }];
  },
  tell(b, site) { // after the answer to the client, so nobody waits for it
    const paid = b.status === 'payé', who = b.gift && b.giftName ? `${b.name} pour ${b.giftName}` : b.name;
    __wu(ring.tell(b.ref + (paid ? ':paid' : ':new'), { t: `${b.gift ? (paid ? 'Bon cadeau payé' : 'Demande de bon cadeau') : paid ? 'Réservation payée' : 'Nouvelle demande'} : ${b.service}`, g: b.ref,
      b: `${who}${b.date ? ', ' + day(b.date) + (b.time ? ' à ' + b.time.replace(':', 'h') : '') : ''}${b.persons > 1 ? ', ' + b.persons + ' personnes' : ''}${b.total ? '. ' + b.total + ' DH' : ''}${!paid && b.telOk === false ? '. Numéro non vérifié.' : ''}` }, site || zt.SITE_URL || 'https://amarokspa.ma'));
  },
  clean: () => Math.random() < .004 ? ring.clean() : null,
  alert: async (e, b, site) => !await lt(e) ? [401, { error: 'auth' }] : ring.page(e.method, b, site, { t: 'Alertes activées', b: 'Vous serez prévenu ici à chaque nouvelle réservation.', g: 'hello' }),

  // every page file stays as it is; what changes is added or removed on the way to the visitor
  async page(e, env, path) {
    if (path.startsWith('/otp/')) {
      if (path === '/otp/verif.js') return file(verif); if (path === '/otp/resa.js') return file(resa); if (path === '/otp/alertes.js') return file(alertes);
      if (path === '/otp/alerte.js') return file(sw, undefined, { 'Service-Worker-Allowed': '/admin/', 'Cache-Control': 'no-cache' });
      if (path === '/otp/badge.png') return file(badge, 'image/png', { 'Cache-Control': 'public, max-age=86400' });
      if (path === '/otp/admin.webmanifest') return file(JSON.stringify({ name: 'Amarok Spa, réservations', short_name: 'Amarok Spa', id: '/admin/', start_url: '/admin/', scope: '/admin/', display: 'standalone', background_color: '#1A1613', theme_color: '#1A1613', lang: 'fr', icons: [192, 512].map(n => ({ src: `/img/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }), 'application/manifest+json');
      const m = path.match(/^\/otp((?:\/(?:en|ar|es|de))?\/app\.js)$/);
      if (m) { const r = await env.ASSETS.fetch(new URL(m[1], e.url)); return file((await r.text()).replace('openWA(msg,rf);});}', '(window.__amkSent||((a,b,c)=>c(a,b)))(msg,rf,openWA);});}')); }
      return env.ASSETS.fetch(e);
    }
    if (path === '/admin') return adminPage(e, env);
    const m = path.match(/^\/(en|ar|es|de)(?=\/|$)/), L = m ? m[1] : 'fr', bare = path.slice(m ? 3 : 0) || '/', t = T[L];
    if (!PAGES.has(bare) || await card()) return bookingPage(e, env, path, bare, L);
    // no Manza key: no trace of card payment
    if (bare === '/payer') { // an old link or an open tab: back to the normal booking, same treatment
      const q = new URL(e.url).searchParams, s = q.get('s'), root = L === 'fr' ? '' : '/' + L;
      return new Response(null, { status: 302, headers: { Location: q.get('gift') === '1' ? root + '/nos-bons-cadeaux/' : root + '/reservation/' + (s ? '?s=' + encodeURIComponent(s.slice(0, 80)) : '') + '#resa', 'Cache-Control': 'no-store' } });
    }
    const q = new Request(e); q.headers.delete('if-none-match'); q.headers.delete('if-modified-since');
    const r = await bookingPage(q, env, path, bare, L); if (r.status !== 200 || e.method !== 'GET') return r;
    const out = new Response(r.body, r); ['etag', 'last-modified', 'content-length'].forEach(k => out.headers.delete(k));
    const w = new HTMLRewriter()
      .on('head', { element(e) { e.append('<style>.np,#r-cardnote{display:none!important}</style>', { html: true }); } })
      .on('a.btn-pay', { element(e) { e.remove(); } })
      // the page scripts look for this button: it stays, but empty, out of sight and unable to send the form
      .on('button[data-ch="carte"]', { element(e) { e.setAttribute('type', 'button'); e.setAttribute('class', 'np'); e.setAttribute('tabindex', '-1'); e.setAttribute('aria-hidden', 'true'); e.setInnerContent(''); } })
      .on('button[data-ch="whatsapp"]', { element(e) { e.setAttribute('class', 'btn btn-t'); } }); // the only button left is the main one
    if (bare === '/') w.on('section.qb small', text(t.s));
    if (bare === '/reservation') w.on('.side p.lead', text(t.l));
    if (bare === '/nos-bons-cadeaux') w.on('.steps .step:nth-child(2) p', text(t.g));
    if (bare === '/services') w.on('.steps .step:nth-child(3) h3', text(t.h)).on('.steps .step:nth-child(3) p', text(t.p));
    return w.transform(out);
  }
};
