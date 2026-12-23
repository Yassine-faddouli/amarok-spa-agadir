// Dashboard login. The browser stretches the password (PBKDF2, 310 000 rounds) and sends only the result;
// the server keeps a hash of that result, and gives a session token valid 12 h.
import { db, kvGet, kvPut, limited } from './store.js';
import { SETUP_HASH } from './setup.js';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const eq = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };
const proofOk = p => /^[0-9a-f]{64}$/.test(String(p || ''));
export async function salt() { let s = await kvGet('salt'); if (!s) { await db().prepare("INSERT OR IGNORE INTO kv VALUES('salt',?)").bind(JSON.stringify(rnd(16))).run(); s = await kvGet('salt'); } return s; }
export const account = async () => (await kvGet('admin')) || {};
const savePw = async proof => { await kvPut('admin', { ...(await account()), hash: await sha('amk:' + proof), pwAt: new Date().toISOString() }); await db().prepare('DELETE FROM sessions').run(); };
async function open() { const t = rnd(32); await db().batch([db().prepare('DELETE FROM sessions WHERE exp<?').bind(Date.now()), db().prepare('INSERT INTO sessions VALUES(?,?)').bind(await sha(t), Date.now() + 12 * 3600e3)]); return t; }
export async function signedIn(req) {
  const t = req.headers.get('x-admin-key'); if (!/^[0-9a-f]{64}$/.test(t || '')) return false;
  return !!(await db().prepare('SELECT 1 FROM sessions WHERE h=? AND exp>?').bind(await sha(t), Date.now()).first());
}
export async function accountApi(req, b, ip) {
  if (req.method === 'GET' && !req.headers.get('x-admin-key')) return [200, { salt: await salt(), ready: !!(await account()).hash }];
  if (b.op === 'login') {
    if (await limited('login:' + ip, 10, 600)) return [429, { error: 'Trop d’essais. Réessayez dans 10 minutes.' }];
    const a = await account();
    if (!a.hash) return [403, { error: 'Le mot de passe n’est pas encore créé. Ouvrez le lien d’activation.' }];
    if (!proofOk(b.proof) || !eq(await sha('amk:' + b.proof), a.hash)) return [401, { error: 'Mot de passe incorrect.' }];
    return [200, { token: await open() }];
  }
  if (b.op === 'setup') { // one-time activation link, works only while no password exists
    if (await limited('setup:' + ip, 10, 600)) return [429, { error: 'Trop d’essais. Réessayez dans 10 minutes.' }];
    if ((await account()).hash) return [409, { error: 'Le mot de passe a déjà été créé. Connectez-vous.' }];
    if (!proofOk(b.proof) || !eq(await sha(String(b.token || '')), SETUP_HASH)) return [403, { error: 'Lien d’activation non valable.' }];
    await savePw(b.proof); return [200, { token: await open() }];
  }
  if (!(await signedIn(req))) return [401, { error: 'Session terminée. Reconnectez-vous.' }];
  if (req.method === 'GET') return [200, { ok: true, pwAt: (await account()).pwAt || '' }];
  if (b.op === 'password') { if (!proofOk(b.proof)) return [400, { error: 'Mot de passe non valable.' }];
    if (await limited('pwd:' + ip, 10, 600)) return [429, { error: 'Trop d’essais. Réessayez dans 10 minutes.' }];
    if (!proofOk(b.old) || !eq(await sha('amk:' + b.old), (await account()).hash || '')) return [403, { error: 'Mot de passe actuel incorrect.' }];
    await savePw(b.proof); return [200, { token: await open() }]; }
  if (b.op === 'logout') { await db().prepare('DELETE FROM sessions WHERE h=?').bind(await sha(req.headers.get('x-admin-key'))).run(); return [200, { ok: true }]; }
  return [400, { error: 'op' }];
}
