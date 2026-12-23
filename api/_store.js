import { put, get, list, BlobPreconditionFailedError } from '@vercel/blob';
export const STATUSES = ['paiement en cours', 'paiement à vérifier', 'en attente', 'confirmé', 'payé', 'terminé', 'annulé'];
/* All bookings + settings live in ONE file (db.json). One read per request, one write per change, never a list():
   the storage plan counts every operation. Writes are conditional (ETag), so two clients can't overwrite each other. */
const DB = 'db.json';
const PUT = { access: 'private', contentType: 'application/json', addRandomSuffix: false };
// null = the file does not exist; any other failure throws (never mistake an outage for an empty agenda)
// (files over ~1 KB come back compressed with a weak tag W/"…", which a conditional write refuses: strip it)
async function readRaw(p) {
  const r = await get(p, { access: 'private', useCache: false });
  if (!r) return null;
  if (r.statusCode !== 200) throw new Error('blob ' + r.statusCode);
  return { data: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag.replace(/^W\//, '') };
}
async function readJSON(p) { const r = await readRaw(p); return r && r.data; }
const write = (p, o) => put(p, JSON.stringify(o), { ...PUT, allowOverwrite: true });
// first run only: gather the old one-file-per-booking data
async function migrate() {
  const files = []; let cursor, more = true;
  while (more) { const p = await list({ prefix: 'bookings/', cursor, limit: 1000 }); files.push(...p.blobs); cursor = p.cursor; more = p.hasMore; }
  const bookings = (await Promise.all(files.map(x => readJSON(x.pathname)))).filter(Boolean);
  const db = { bookings, config: await readJSON('config/availability.json') || {} };
  try { await put(DB, JSON.stringify(db), PUT); } catch (e) { const r = await readRaw(DB); if (r) return r; throw e; }
  return readRaw(DB);
}
let MEM = null, MEM_AT = 0;
const readDB = async () => { const r = await readRaw(DB) || await migrate(); MEM = r.data; MEM_AT = Date.now(); return r; };
// maxAge (ms): a recent copy is good enough to draw a calendar; bookings are always checked on fresh data
export async function db(maxAge = 0) { return maxAge && MEM && Date.now() - MEM_AT < maxAge ? MEM : (await readDB()).data; }
// change(data) edits the data; return false to write nothing. Re-run on fresh data if someone else wrote first.
export async function mutate(change) {
  for (let n = 0; n < 10; n++) {
    const { data, etag } = await readDB();
    const out = await change(data);
    if (out === false) return false;
    const day = new Date().toISOString().slice(0, 10), bak = data.backupDay !== day; data.backupDay = day;
    try { await put(DB, JSON.stringify(data), { ...PUT, ifMatch: etag }); }
    catch (e) { MEM = null; if (!(e instanceof BlobPreconditionFailedError)) throw e; await new Promise(r => setTimeout(r, 40 + Math.random() * 120 * (n + 1))); continue; }
    MEM = data; MEM_AT = Date.now();
    if (bak) await write(`backup/${day}.json`, data).catch(e => console.error('backup', e));
    return out;
  }
  throw new Error('busy');
}
export const sorted = l => [...l].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
export const all = async maxAge => sorted((await db(maxAge)).bookings);
export const load = async ref => (await db()).bookings.find(b => b.ref === ref) || null;
export async function update(ref, change) {
  const r = await mutate(d => { const b = d.bookings.find(x => x.ref === ref); return b && change(b) !== false ? b : false; });
  return r || load(ref);
}
export const clean = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

/* ---------- availability ---------- */
export const DEFAULT_CFG = { capacity: 3, open: '08:00', close: '23:00', step: 30, leadMin: 60, daysAhead: 60, weeklyClosed: [], closedDays: [], blocked: {} };
export const cfgOf = d => ({ ...DEFAULT_CFG, ...(d.config || {}) });
export const getConfig = async () => cfgOf(await db());
export async function setConfig(c) { await mutate(d => { d.config = c; }); return c; }
export const HOLD_MIN = 20; // an unpaid card booking holds its slot this long
export const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const durMin = d => { const s = String(d || '').toLowerCase(); let m = 0; const h = s.match(/(\d+)\s*h/); const mi = s.match(/(\d+)\s*min/); if (h) m += +h[1] * 60; if (mi) m += +mi[1]; return m || 60; };
// bookings that occupy a slot
export function occupies(b, now = Date.now()) {
  if (!b.date || !b.time || b.gift) return false;
  if (['confirmé', 'payé', 'terminé', 'paiement à vérifier'].includes(b.status)) return true;
  if (b.status === 'paiement en cours') return now - Date.parse(b.createdAt) < HOLD_MIN * 60000;
  return false;
}
// Casablanca "now" as {iso, min}
export function casaNow() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = t => p.find(x => x.type === t).value;
  return { iso: `${g('year')}-${g('month')}-${g('day')}`, min: (+g('hour') % 24) * 60 + +g('minute') };
}
export function addDays(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const fmt = m => `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// free start times per day for a treatment of `dur` minutes for `persons` people
export function freeSlots(cfg, bookings, dur, persons = 1, fromIso, days) {
  const now = casaNow(), out = {};
  const busy = bookings.filter(b => occupies(b));
  for (let i = 0; i < days; i++) {
    const iso = addDays(fromIso || now.iso, i);
    if (iso < now.iso) continue;
    const wd = new Date(iso + 'T12:00:00Z').getUTCDay();
    if (cfg.weeklyClosed.includes(wd) || cfg.closedDays.includes(iso)) { out[iso] = []; continue; }
    const blocked = new Set(cfg.blocked[iso] || []);
    const dayB = busy.filter(b => b.date === iso).map(b => ({ s: toMin(b.time), e: toMin(b.time) + durMin(b.duration), n: b.persons || 1 }));
    const list = [];
    for (let m = toMin(cfg.open); m + dur <= toMin(cfg.close); m += cfg.step) {
      if (iso === now.iso && m < now.min + cfg.leadMin) continue;
      let blk = false; for (let x = m; x < m + dur; x += cfg.step) if (blocked.has(fmt(x))) { blk = true; break; }
      if (blk) continue;
      // peak simultaneous use during [m, m+dur)
      let peak = 0; for (let x = m; x < m + dur; x += cfg.step) { let u = 0; for (const b of dayB) if (b.s <= x && x < b.e) u += b.n; peak = Math.max(peak, u); }
      if (peak + persons <= cfg.capacity) list.push(fmt(m));
    }
    out[iso] = list;
  }
  return out;
}

/* ---------- Manza ---------- */
const MZ = () => (process.env.MANZA_BASE_URL || 'https://ma.manza.finance').replace(/\/$/, '');
// key: Vercel env var, else the one saved from the dashboard (private blob, never sent back)
let KEY = null, KEY_AT = 0;
export async function manzaKey(fresh) {
  if (process.env.MANZA_API_KEY) return process.env.MANZA_API_KEY;
  if (!fresh && KEY_AT && Date.now() - KEY_AT < (KEY ? 600000 : 60000)) return KEY;
  const c = await readJSON('secret/manza.json'); KEY = c && c.key || null; KEY_AT = Date.now(); return KEY;
}
export async function setManzaKey(key) { await write('secret/manza.json', { key: key || null, at: new Date().toISOString() }); KEY = key || null; KEY_AT = Date.now(); ACC = null; }
export const manzaFromEnv = () => !!process.env.MANZA_API_KEY;
export const manzaOn = async () => !!(await manzaKey());
// full check before a key is saved and locked: accounts (read), payment sessions (write, then read)
export async function testManzaKey(key, origin) {
  const call = (method, p, body) => fetch(MZ() + '/' + p, { method, headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const a = await call('GET', 'api/accounts');
  if (!a.ok) return { ok: false, step: 'accounts', status: a.status };
  const id = pickAccount(await a.json().catch(() => ({})));
  if (!id) return { ok: false, step: 'none', status: 200 };
  const c = await call('POST', 'api/checkout_sessions', { account_id: id, amount: '10.00', success_url: origin + '/', cancel_url: origin + '/', description: 'Test de connexion du site – ne pas payer' });
  if (!c.ok) { console.error('manza test', c.status, (await c.text()).slice(0, 300)); return { ok: false, step: 'write', status: c.status }; }
  const s = await c.json().catch(() => ({}));
  if (!s.id || !s.url) return { ok: false, step: 'write', status: 200 };
  const g = await call('GET', 'api/checkout_sessions/' + encodeURIComponent(s.id));
  if (!g.ok) return { ok: false, step: 'read', status: g.status };
  return { ok: true };
}
function pickAccount(j) {
  const arr = Array.isArray(j) ? j : (j.data || j.accounts || j.items || []);
  const a = arr.find(x => (x.currency_code || x.currency || '').toUpperCase() === 'MAD') || arr[0];
  return a ? a.id : null;
}
async function mz(method, p, body) {
  const key = await manzaKey();
  const r = await fetch(MZ() + '/' + p, { method, headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {}
  if (!r.ok) { const e = new Error('manza ' + r.status + ' ' + t.slice(0, 300)); e.status = r.status; throw e; }
  return j;
}
let ACC = null;
async function accountId() {
  if (process.env.MANZA_ACCOUNT_ID) return process.env.MANZA_ACCOUNT_ID;
  if (ACC) return ACC;
  const id = pickAccount(await mz('GET', 'api/accounts'));
  if (!id) throw new Error('manza: no account');
  ACC = id; return ACC;
}
export async function createCheckout(b, origin) {
  const s = await mz('POST', 'api/checkout_sessions', {
    account_id: await accountId(), amount: Number(b.total).toFixed(2),
    success_url: `${origin}/merci?ref=${b.ref}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/payer?s=${encodeURIComponent(b.serviceId)}${b.gift ? '&gift=1' : ''}&annule=${b.ref}`,
    description: `${b.service} – ${b.duration} – ${b.persons} pers. – réf. ${b.ref}`.slice(0, 250),
    customer_name: b.name, metadata: { ref: b.ref, date: b.date, time: b.time }
  });
  return { id: s.id, url: s.url };
}
export async function checkoutPaid(id) {
  const s = await mz('GET', 'api/checkout_sessions/' + encodeURIComponent(id));
  const paid = ['clearing', 'complete', 'completed', 'paid', 'succeeded', 'settled'].includes(String(s.status)) || !!s.completed_at || !!(s.transaction && /succe|paid|complete|clear|settl/i.test(s.transaction.status || ''));
  return { paid, status: s.status, card: s.transaction && s.transaction.card_last_four ? `${s.transaction.card_brand || 'Carte'} •••• ${s.transaction.card_last_four}` : '' };
}
// ask Manza about a card booking that is not paid yet (also one cancelled by staff: money received must never be invisible)
const unpaid = b => b.sessionId && !b.paidAt && ['paiement en cours', 'annulé'].includes(b.status);
export async function refreshPaid(bk) {
  if (!bk || !unpaid(bk) || !(await manzaOn())) return bk;
  try {
    const r = await checkoutPaid(bk.sessionId);
    if (r.paid) return Object.assign(bk, await update(bk.ref, b => {
      if (b.paidAt) return false;
      b.status = 'payé'; b.paidAt = new Date().toISOString(); b.card = r.card; b.history.push({ at: b.paidAt, status: 'payé', by: 'Manza' });
    }));
  } catch (e) { console.error(e); }
  return bk;
}
// clients who paid but closed the page before coming back
let SWEPT = 0;
export async function sweepPaid(bookings, force) {
  if (!force && Date.now() - SWEPT < 45000) return bookings;
  SWEPT = Date.now();
  for (const b of bookings.filter(b => unpaid(b) && Date.now() - Date.parse(b.createdAt) < 48 * 3600e3)) await refreshPaid(b);
  return bookings;
}
