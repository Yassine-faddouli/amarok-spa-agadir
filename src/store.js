import { env } from 'cloudflare:workers';
export const db = () => env.DB;
export const STATUSES = ['paiement en cours', 'paiement à vérifier', 'en attente', 'confirmé', 'payé', 'terminé', 'annulé'];
export const clean = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
export const now = () => new Date().toISOString();

/* ---------- small key/value table ---------- */
export async function kvGet(k) { const r = await db().prepare('SELECT v FROM kv WHERE k=?').bind(k).first(); return r ? JSON.parse(r.v) : null; }
export const kvPut = (k, v) => db().prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v)).run();
export const kvDel = k => db().prepare('DELETE FROM kv WHERE k=?').bind(k).run();
const bump = () => db().prepare("UPDATE kv SET v=v+1 WHERE k='ver'");
// true when `k` was used more than `max` times in the window
export async function limited(k, max, windowS) {
  const t = Math.floor(Date.now() / 1000);
  const r = await db().prepare('INSERT INTO rl(k,n,exp) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN exp<?3 THEN 1 ELSE n+1 END, exp=CASE WHEN exp<?3 THEN ?2 ELSE exp END RETURNING n').bind(k, t + windowS, t).first();
  return r.n > max;
}

/* ---------- bookings ---------- */
export async function load(ref) { const r = await db().prepare('SELECT data FROM bookings WHERE ref=?').bind(ref).first(); return r ? JSON.parse(r.data) : null; }
// safe edit: re-reads and retries when someone else changed the booking first. change() returns false to write nothing.
export async function update(ref, change) {
  for (let i = 0; i < 6; i++) {
    const r = await db().prepare('SELECT data, rev FROM bookings WHERE ref=?').bind(ref).first();
    if (!r) return null;
    const b = JSON.parse(r.data);
    if (change(b) === false) return b;
    const [w] = await db().batch([db().prepare('UPDATE bookings SET data=?, status=?, date=?, time=?, sid=?, paid=?, rev=rev+1 WHERE ref=? AND rev=?').bind(JSON.stringify(b), b.status, b.date || '', b.time || '', b.sessionId || null, b.paidAt ? 1 : 0, ref, r.rev), bump()]);
    if (w.meta.changes) return b;
  }
  throw new Error('busy');
}
// raw JSON for the dashboard: the last 12 months, plus every upcoming one
export async function allRaw() {
  const { results } = await db().prepare('SELECT data FROM bookings WHERE date>=?1 OR created>=?2 ORDER BY created DESC LIMIT 4000').bind(casaNow().iso, Date.now() - 365 * 864e5).all();
  return '[' + results.map(r => r.data).join(',') + ']';
}
const PAY_MIN = 20, HOLD_MIN = 25; // the card page closes after 20 min; the slot stays held a little longer, so a late payment never overbooks
async function busyBetween(from, to) {
  const { results } = await db().prepare("SELECT data FROM bookings WHERE date BETWEEN ? AND ? AND time<>'' AND (status IN ('confirmé','payé','terminé','paiement à vérifier') OR (status='paiement en cours' AND created>?))").bind(from, to, Date.now() - HOLD_MIN * 60000).all();
  return results.map(r => JSON.parse(r.data)).filter(b => !b.gift);
}
// saves the booking only if the slot is still free; two clients can never take the same last place
export async function createIfFree(b, slot) {
  const row = () => [b.ref, Date.parse(b.createdAt), b.date, b.time, b.status, b.tel, JSON.stringify(b)];
  if (!slot) { await db().batch([db().prepare('INSERT INTO bookings(ref,created,date,time,status,tel,data) VALUES(?,?,?,?,?,?,?)').bind(...row()), bump()]); return true; }
  for (let i = 0; i < 12; i++) {
    const ver = (await db().prepare("SELECT v FROM kv WHERE k='ver'").first()).v;
    const [cfg, busy] = await Promise.all([getConfig(), busyBetween(b.date, b.date)]);
    // a client who retries is not blocked by his own unpaid attempt
    const others = busy.filter(x => !(x.status === 'paiement en cours' && x.tel === b.tel));
    if (!((freeSlots(cfg, others, durMin(b.duration), b.persons, b.date, 1)[b.date] || []).includes(b.time))) return false;
    const [w] = await db().batch([
      db().prepare("INSERT INTO bookings(ref,created,date,time,status,tel,data) SELECT ?,?,?,?,?,?,? WHERE (SELECT v FROM kv WHERE k='ver')=?").bind(...row(), ver),
      db().prepare("UPDATE kv SET v=v+1 WHERE k='ver' AND v=?").bind(ver)]);
    if (w.meta.changes) return true;
    await new Promise(r => setTimeout(r, 20 + Math.random() * 60 * (i + 1)));
  }
  throw new Error('busy');
}

// staff check: is there room, ignoring the booking being moved and the "book ahead" delay
export async function slotFree(b, ref) {
  const [cfg, busy] = await Promise.all([getConfig(), busyBetween(b.date, b.date)]);
  if (b.date < casaNow().iso) return true; // writing down a past visit
  return (freeSlots({ ...cfg, leadMin: -1440, daysAhead: 400 }, busy.filter(x => x.ref !== ref), durMin(b.duration), b.persons || 1, b.date, 1)[b.date] || []).includes(b.time);
}

/* ---------- availability ---------- */
export const DEFAULT_CFG = { capacity: 40, open: '08:00', close: '23:00', step: 30, leadMin: 60, daysAhead: 60, weeklyClosed: [], closedDays: [], blocked: {} };
export const getConfig = async () => ({ ...DEFAULT_CFG, ...(await kvGet('config') || {}) });
export async function setConfig(c) { await kvPut('config', c); await bump().run(); return c; }
export const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const durMin = d => { const s = String(d || '').toLowerCase(); let m = 0; const h = s.match(/(\d+)\s*h/), mi = s.match(/(\d+)\s*min/); if (h) m += +h[1] * 60; if (mi) m += +mi[1]; return m || 60; };
export function casaNow() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = t => p.find(x => x.type === t).value;
  return { iso: `${g('year')}-${g('month')}-${g('day')}`, min: (+g('hour') % 24) * 60 + +g('minute') };
}
export function addDays(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const fmt = m => `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function freeSlots(cfg, busy, dur, persons, fromIso, days) {
  const t = casaNow(), out = {}, byDay = {};
  for (const b of busy) (byDay[b.date] ||= []).push({ s: toMin(b.time), e: toMin(b.time) + durMin(b.duration), n: b.persons || 1 });
  const last = addDays(t.iso, cfg.daysAhead - 1);
  for (let i = 0; i < days; i++) {
    const iso = addDays(fromIso || t.iso, i);
    if (iso < t.iso || iso > last) continue;
    if (cfg.weeklyClosed.includes(new Date(iso + 'T12:00:00Z').getUTCDay()) || cfg.closedDays.includes(iso)) { out[iso] = []; continue; }
    const blocked = new Set(cfg.blocked[iso] || []), dayB = byDay[iso] || [], list = [];
    for (let m = toMin(cfg.open); m + dur <= toMin(cfg.close); m += cfg.step) {
      if (iso === t.iso && m < t.min + cfg.leadMin) continue;
      let ok = true;
      for (let x = m; ok && x < m + dur; x += cfg.step) {
        if (blocked.has(fmt(x))) { ok = false; break; }
        let u = persons; for (const b of dayB) if (b.s <= x && x < b.e) u += b.n;
        if (u > cfg.capacity) ok = false;
      }
      if (ok) list.push(fmt(m));
    }
    out[iso] = list;
  }
  return out;
}
export async function calendar(dur, persons) {
  const cfg = await getConfig(), t = casaNow().iso;
  return { days: freeSlots(cfg, await busyBetween(t, addDays(t, cfg.daysAhead)), dur, persons, t, cfg.daysAhead), capacity: cfg.capacity, pay: !!(await manzaKey()), hours: { open: cfg.open, close: cfg.close, weeklyClosed: cfg.weeklyClosed } };
}

/* ---------- Manza ---------- */
const MZ = () => (env.MANZA_BASE_URL || 'https://ma.manza.finance').replace(/\/$/, '');
export const manzaKey = async () => (await kvGet('manza'))?.key || null;
const call = (key, method, p, body) => fetch(MZ() + '/' + p, { method, headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(8000) });
async function mz(method, p, body) {
  const r = await call(await manzaKey(), method, p, body), t = await r.text();
  if (!r.ok) throw Object.assign(new Error('manza ' + r.status + ' ' + t.slice(0, 300)), { status: r.status });
  try { return JSON.parse(t); } catch { return {}; }
}
function pickAccount(j) {
  const arr = Array.isArray(j) ? j : (j.data || j.accounts || j.items || []);
  const a = arr.find(x => (x.currency_code || x.currency || '').toUpperCase() === 'MAD');
  return a ? a.id : null;
}
const expiry = () => new Date(Date.now() + PAY_MIN * 60000).toISOString();
// full check before a key is saved and locked: accounts (read), payment sessions (write, then read)
export async function testManzaKey(key, origin) {
  const a = await call(key, 'GET', 'api/accounts');
  if (!a.ok) return { ok: false, step: 'accounts', status: a.status };
  const account = pickAccount(await a.json().catch(() => ({})));
  if (!account) return { ok: false, step: 'none', status: 200 };
  const body = { account_id: account, amount: '10.00', success_url: origin + '/merci/?ref=TEST&session_id={CHECKOUT_SESSION_ID}', cancel_url: origin + '/', description: 'Test de connexion du site – ne pas payer', metadata: { ref: 'TEST' }, expires_at: expiry() };
  let c = await call(key, 'POST', 'api/checkout_sessions', body);
  if (c.status === 422) { delete body.expires_at; c = await call(key, 'POST', 'api/checkout_sessions', body); }
  if (!c.ok) { console.error('manza test', c.status, (await c.text()).slice(0, 300)); return { ok: false, step: 'write', status: c.status }; }
  const s = await c.json().catch(() => ({}));
  if (!s.id || !s.url) return { ok: false, step: 'write', status: 200 };
  const g = await call(key, 'GET', 'api/checkout_sessions/' + encodeURIComponent(s.id));
  if (!g.ok) return { ok: false, step: 'read', status: g.status };
  return { ok: true, account };
}
export async function createCheckout(b, origin) {
  const m = await kvGet('manza'), L = b.lang && b.lang !== 'fr' ? '/' + b.lang : '';
  const body = {
    account_id: m.account, amount: Number(b.total).toFixed(2),
    success_url: `${origin}${L}/merci/?ref=${b.ref}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${L}/payer/?s=${encodeURIComponent(b.serviceId)}${b.gift ? '&gift=1' : ''}&annule=${b.ref}`,
    description: `${b.service} – ${b.duration} – ${b.persons} pers. – réf. ${b.ref}`.slice(0, 250),
    metadata: Object.fromEntries(Object.entries({ ref: b.ref, client: b.name, date: b.date, time: b.time }).filter(x => x[1])), expires_at: expiry()
  };
  const s = await mz('POST', 'api/checkout_sessions', body).catch(e => { if (e.status !== 422) throw e; delete body.expires_at; return mz('POST', 'api/checkout_sessions', body); });
  if (!s.id || !s.url) throw new Error('manza: no session url');
  return { id: s.id, url: s.url };
}
async function checkoutPaid(id) {
  const s = await mz('GET', 'api/checkout_sessions/' + encodeURIComponent(id));
  const st = String(s.status), paid = ['clearing', 'complete', 'completed'].includes(st) || !!s.completed_at;
  return { paid, st, card: s.transaction && s.transaction.card_last_four ? `${s.transaction.card_brand || 'Carte'} •••• ${s.transaction.card_last_four}` : '' };
}
const unpaid = b => b.sessionId && !b.paidAt && ['paiement en cours', 'annulé'].includes(b.status);
export async function refreshPaid(b) {
  if (!b || !unpaid(b) || !(await manzaKey())) return b;
  try {
    const r = await checkoutPaid(b.sessionId);
    if (r.paid) return await update(b.ref, x => {
      if (x.paidAt) return false;
      x.status = 'payé'; x.paidAt = now(); x.card = r.card; x.history.push({ at: x.paidAt, status: 'payé', by: 'Manza' });
    });
    if (r.st === 'processing') return { ...b, processing: true };
    // the card page is closed for good: free the slot and stop asking Manza about it
    if (r.st === 'expired') return await update(b.ref, x => {
      if (x.paidAt || !x.sessionId) return false;
      x.sessionId = null; if (x.status === 'paiement en cours') { x.status = 'annulé'; x.history.push({ at: now(), status: 'annulé', by: 'page de paiement expirée' }); }
    });
  } catch (e) { console.error(e); }
  return b;
}
// clients who paid but closed the page before coming back (also bookings cancelled by staff: money received is never invisible).
// Runs every 5 minutes on its own (cron), so no visitor ever waits for it.
export async function sweepPaid(max = 30) {
  if (!(await manzaKey())) return;
  const { results } = await db().prepare("SELECT data FROM bookings WHERE created>? AND sid IS NOT NULL AND paid=0 AND status IN ('paiement en cours','annulé') ORDER BY RANDOM() LIMIT ?").bind(Date.now() - 8 * 864e5, max).all();
  for (let i = 0; i < results.length; i += 6) await Promise.all(results.slice(i, i + 6).map(r => refreshPaid(JSON.parse(r.data)).catch(e => console.error(e))));
}
export async function cleanup() { await db().batch([db().prepare('DELETE FROM rl WHERE exp<?').bind(Math.floor(Date.now() / 1000)), db().prepare('DELETE FROM sessions WHERE exp<?').bind(Date.now())]); }
