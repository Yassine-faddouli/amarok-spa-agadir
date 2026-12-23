import { parsePhoneNumberFromString } from 'libphonenumber-js/min';
import { PRICES } from './catalog.js';
import { STATUSES, DEFAULT_CFG, clean, now, load, update, allRaw, createIfFree, slotFree, getConfig, setConfig, calendar, casaNow, durMin, manzaKey, testManzaKey, createCheckout, refreshPaid, sweepPaid, cleanup, kvGet, kvPut, limited, db } from './store.js';
import { accountApi, signedIn } from './auth.js';
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' };
const send = ([status, o]) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: H });
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRef = () => 'AMK-' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => ALPH[b % 32]).join('');
const pub = b => ({ ref: b.ref, status: b.status, name: b.name, service: b.service, duration: b.duration, date: b.date, time: b.time, persons: b.persons, total: b.total, gift: b.gift, giftName: b.giftName, card: b.card || '', processing: !!b.processing });
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null, hm = v => /^\d{2}:\d{2}$/.test(v) ? v : null;

async function booking(b, ip, origin) {
  if (b.action === 'return') {
    if (await limited('ret:' + ip, 60, 600)) return [429, { error: 'Trop de demandes. Réessayez dans quelques minutes.' }];
    let bk = await load(clean(b.ref, 20).toUpperCase());
    if (!bk) return [404, { error: 'Réservation introuvable.' }];
    if (bk.sessionId) bk = await refreshPaid(bk);
    return [200, pub(bk)];
  }
  if (b.action !== 'create') return [400, { error: 'action' }];
  if (b.website) return [200, { ref: 'AMK-OK' }]; // honeypot
  const name = clean(b.name, 80), ph = parsePhoneNumberFromString(clean(b.tel, 30).replace(/^00/, '+'), 'MA');
  if (name.length < 2) return [400, { error: 'Nom requis.' }];
  if (!ph || !ph.isValid()) return [400, { error: 'Numéro de téléphone incorrect\u00a0: vérifiez les chiffres et le pays.' }];
  const it = b.item || {}, card = b.channel !== 'whatsapp', gift = !!b.gift, at = now(), status = card ? 'paiement en cours' : 'en attente';
  // the price always comes from the server's own list, never from the browser
  let service = clean(it.name, 120), price = null;
  if (card) {
    const off = Object.hasOwn(PRICES, it.id) ? PRICES[it.id] : null; price = off && Object.hasOwn(off.opts, it.dur) ? off.opts[it.dur] : null;
    if (!price) return [400, { error: 'Ce soin n’est pas disponible au paiement en ligne. Rechargez la page.' }];
    if (it.price != null && Number(it.price) !== price) return [409, { error: 'Le tarif de ce soin a changé. Rechargez la page pour voir le nouveau prix.', code: 'price' }];
    service = off.name;
    if (!gift && !(iso(b.date) && hm(b.time))) return [400, { error: 'Choisissez un jour et une heure.' }];
    if (!(await manzaKey())) return [503, { error: 'Le paiement par carte sera activé très prochainement. Réservez par WhatsApp en attendant.', code: 'nopay' }];
  }
  let dur = clean(it.dur, 30);
  if (!card && Object.hasOwn(PRICES, it.id)) { const o = PRICES[it.id].opts; if (!Object.hasOwn(o, dur)) dur = Object.keys(o)[0]; service = PRICES[it.id].name; price = o[dur]; }
  const persons = Math.min(Math.max(parseInt(b.persons) || 1, 1), 20);
  const bk = { ref: newRef(), createdAt: at, lang: ['en', 'ar', 'es', 'de'].includes(b.lang) ? b.lang : 'fr', channel: card ? 'carte' : 'whatsapp', title: clean(b.title, 20), status, service, serviceId: clean(it.id, 80), duration: dur, price, persons, name, tel: ph.number,
    date: gift ? '' : iso(b.date) || '', time: gift ? '' : hm(b.time) || '', note: clean(b.note, 600), gift, giftName: clean(b.giftName, 80), giftMsg: clean(b.giftMsg, 300), total: price ? price * persons : null, history: [{ at, status, by: 'client · ' + (card ? 'carte' : 'whatsapp') }] };
  if (await limited('tel:' + bk.tel, 8, 3600) || await limited('ip:' + ip, 40, 3600)) return [429, { error: 'Trop de demandes. Réessayez plus tard ou écrivez-nous sur WhatsApp.' }];
  const slot = !!(bk.date && bk.time);
  if (!(await createIfFree(bk, slot))) return [409, { error: 'Ce créneau vient d’être pris. Choisissez une autre heure.', code: 'slot' }];
  if (!card) return [200, { ref: bk.ref }];
  try {
    const s = await createCheckout(bk, origin);
    await update(bk.ref, x => { x.sessionId = s.id; x.checkoutUrl = s.url; });
    return [200, { ref: bk.ref, checkoutUrl: s.url }];
  } catch (e) {
    console.error(e);
    await update(bk.ref, x => { x.status = 'annulé'; x.history.push({ at: now(), status: 'annulé', by: 'erreur Manza' }); });
    return [502, { error: 'Le paiement en ligne est momentanément indisponible. Réessayez dans un instant.' }];
  }
}

// staff adds a booking (phone, walk-in) or changes one
async function staffSave({ edit: e, ref, force }) {
  const old = ref ? await load(clean(ref, 20)) : null;
  if (ref && !old) return [404, { error: 'Réservation introuvable.' }];
  const name = clean(e.name, 80), ph = parsePhoneNumberFromString(clean(e.tel, 30).replace(/^00/, '+'), 'MA'), service = clean(e.service, 120), gift = !!old?.gift;
  if (name.length < 2) return [400, { error: 'Écrivez le nom du client.' }];
  if (!ph || !ph.isValid()) return [400, { error: 'Numéro de téléphone incorrect.' }];
  if (!service) return [400, { error: 'Choisissez le soin.' }];
  if (!gift && !(iso(e.date) && hm(e.time))) return [400, { error: 'Choisissez le jour et l’heure.' }];
  const total = e.total === '' || e.total == null ? null : Math.min(Math.max(Math.round(Number(e.total)) || 0, 0), 100000);
  const f = { name, tel: ph.number, note: clean(e.note, 600), ...(gift ? {} : { date: e.date, time: e.time }),
    // what was paid online stays as it was paid
    ...(old?.paidAt || (old?.sessionId && old.status === 'paiement en cours') ? {} : { service, duration: clean(e.duration, 30) || '1 h', ...(gift ? {} : { persons: Math.min(Math.max(parseInt(e.persons) || 1, 1), 20) }), total }) };
  const next = { ...(old || {}), ...f };
  const moved = !old || ['date', 'time', 'duration', 'persons'].some(k => old[k] !== next[k]);
  if (!gift && moved && !force && !(await slotFree(next, old?.ref))) return [409, { error: 'Cette heure est complète, fermée ou bloquée.', code: 'full' }];
  if (old) return [200, { booking: await update(old.ref, x => { const was = [x.date, x.time].join(' '); Object.assign(x, f); x.history.push({ at: now(), status: x.status, by: 'admin · modifiée' + (was !== [x.date, x.time].join(' ') ? ' (avant : ' + was + ')' : '') }); }) }];
  const at = now(), bk = { ref: newRef(), createdAt: at, channel: 'equipe', title: '', status: 'confirmé', serviceId: '', price: null, gift: false, giftName: '', giftMsg: '', ...f, history: [{ at, status: 'confirmé', by: 'admin' }] };
  await createIfFree(bk, false);
  return [200, { booking: bk }];
}

async function admin(req, b, origin) {
  if (!(await signedIn(req))) return [401, { error: 'auth' }];
  if (req.method === 'GET') {
    if (!(await limited('sweep', 1, 45))) await sweepPaid(12).catch(e => console.error(e));
    const k = await manzaKey();
    return [200, `{"bookings":${await allRaw()},"rest":${JSON.stringify({ statuses: STATUSES, config: await getConfig(), manza: !!k, manzaInfo: k ? { end: k.slice(-4), live: k.startsWith('sk_live') } : null })}}`];
  }
  if (b.manzaKey !== undefined) { // one-time connection: once saved, the key is locked
    if (await manzaKey()) return [409, { error: 'Le paiement est déjà connecté et verrouillé. Pour toute modification, contactez Aura Acquisition.' }];
    const key = clean(b.manzaKey, 300);
    if (!/^sk_live_[A-Za-z0-9_-]{10,}$/.test(key)) return [400, { error: 'Cette clé ne ressemble pas à une clé Manza (elle commence par sk_live_).' }];
    const t = await testManzaKey(key, origin);
    if (!t.ok) {
      const denied = t.status === 401 || t.status === 403, m = {
        accounts: t.status === 401 ? 'Manza ne reconnaît pas cette clé\u00a0: copiez-la en entier.' : 'Il manque la permission Comptes (Lecture). Créez une nouvelle clé avec cette permission.',
        none: 'Aucun compte en dirhams (MAD) avec cette clé. Vérifiez que le compte Manza est bien ouvert.',
        write: denied ? 'Il manque la permission Sessions de paiement (Écriture). Créez une nouvelle clé avec cette permission.' : 'Manza refuse de créer une page de paiement (' + t.status + '). Vérifiez avec Manza que le paiement par carte est activé sur ce compte.',
        read: 'Il manque la permission Sessions de paiement (Lecture). Créez une nouvelle clé avec cette permission.' };
      return [400, { error: ((!denied && (t.step === 'accounts' || t.step === 'read')) ? 'Manza ne répond pas (' + t.status + '). Réessayez.' : m[t.step]) + ' Rien n’a été enregistré.' }];
    }
    await kvPut('manza', { key, account: t.account, at: now() });
    return [200, { manza: true, manzaInfo: { end: key.slice(-4), live: key.startsWith('sk_live') } }];
  }
  if (b.config) {
    const c = b.config, cur = await getConfig();
    const next = { ...cur,
      capacity: Math.min(Math.max(parseInt(c.capacity) || cur.capacity, 1), 50), open: hm(c.open) || cur.open, close: hm(c.close) || cur.close,
      leadMin: Math.min(Math.max(parseInt(c.leadMin ?? cur.leadMin) || 0, 0), 1440),
      weeklyClosed: Array.isArray(c.weeklyClosed) ? [...new Set(c.weeklyClosed.map(Number).filter(n => n >= 0 && n <= 6))] : cur.weeklyClosed,
      closedDays: Array.isArray(c.closedDays) ? [...new Set(c.closedDays.map(iso).filter(d => d && d >= casaNow().iso))].sort() : cur.closedDays,
      blocked: c.blocked && typeof c.blocked === 'object' ? Object.fromEntries(Object.entries(c.blocked).filter(([d, v]) => iso(d) && d >= casaNow().iso && Array.isArray(v) && v.length).map(([d, v]) => [d, [...new Set(v.map(hm).filter(Boolean))].sort()])) : cur.blocked,
      step: DEFAULT_CFG.step, daysAhead: DEFAULT_CFG.daysAhead };
    if (next.weeklyClosed.length === 7 || next.close <= next.open) return [400, { error: 'Il faut au moins un jour ouvert et une heure de fermeture après l’ouverture.' }];
    return [200, { config: await setConfig(next) }];
  }
  if (b.edit) return await staffSave(b);
  const bk = await update(clean(b.ref, 20), x => {
    if (STATUSES.includes(b.status) && b.status !== x.status) { x.status = b.status; x.history.push({ at: now(), status: b.status, by: 'admin' }); }
    if (b.adminNote !== undefined) x.adminNote = clean(b.adminNote, 600);
  });
  return bk ? [200, { booking: bk }] : [404, { error: 'Réservation introuvable.' }];
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil((async () => { await sweepPaid(); await cleanup(); })().catch(e => console.error(e))); },
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname.replace(/\/$/, '');
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!['GET', 'POST'].includes(req.method)) return send([405, { error: 'method' }]);
    try {
      let b = {};
      if (+req.headers.get('content-length') > 60000) return send([413, { error: 'size' }]);
      if (req.method === 'POST') { const t = await req.text(); if (t.length > 60000) return send([413, { error: 'size' }]); try { b = JSON.parse(t) || {}; } catch { return send([400, { error: 'json' }]); } }
      const ip = req.headers.get('cf-connecting-ip') || 'local';
      if (p === '/api/slots') {
        const q = u.searchParams, dur = Math.min(Math.max(durMin(q.get('dur')), 15), 360), n = Math.min(Math.max(parseInt(q.get('persons')) || 1, 1), 20);
        return send([200, await calendar(dur, n)]);
      }
      if (p === '/api/pay') return send([200, { pay: !!(await manzaKey()) }]);
      if (p === '/api/booking' && req.method === 'POST') return send(await booking(b, ip, u.origin));
      if (p === '/api/admin') return send(await admin(req, b, u.origin));
      if (p === '/api/account') return send(await accountApi(req, b, ip));
      return send([404, { error: 'not found' }]);
    } catch (e) { console.error(e); return send([500, { error: 'Erreur serveur. Réessayez.' }]); }
  }
};
