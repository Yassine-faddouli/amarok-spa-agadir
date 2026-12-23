import { all, load, save, STATUSES, clean, getConfig, setConfig, sweepPaid, manzaOn, manzaKey, manzaFromEnv, setManzaKey, testManzaKey, DEFAULT_CFG } from './_store.js';
import { checkKey } from './_auth.js';
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null, hm = v => /^\d{2}:\d{2}$/.test(v) ? v : null;
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await checkKey(req.headers['x-admin-key']))) return res.status(401).json({ error: 'auth' });
  try {
    if (req.method === 'GET') {
      const bookings = await all();
      // re-check recent unpaid card bookings with Manza
      await sweepPaid(bookings, true);
      const k = await manzaKey();
      return res.status(200).json({ bookings, statuses: STATUSES, config: await getConfig(), manza: !!k, manzaInfo: k ? { end: k.slice(-4), live: k.startsWith('sk_live'), env: manzaFromEnv() } : null });
    }
    if (req.method === 'POST') {
      const body = req.body || {};
      if (body.manzaKey !== undefined) {
        // one-time connection: once a key is saved it is locked; only the owner key (Vercel env OWNER_KEY) can change it
        const owner = process.env.OWNER_KEY && req.headers['x-owner-key'] === process.env.OWNER_KEY;
        if ((await manzaOn()) && !owner) return res.status(409).json({ error: 'Le paiement est déjà connecté et verrouillé. Pour toute modification, contactez Aura Acquisition.' });
        const key = clean(body.manzaKey, 300);
        if (!key) { if (owner) await setManzaKey(null); return res.status(200).json({ manza: await manzaOn() }); }
        if (!/^sk_(live|test)_[A-Za-z0-9]{10,}$/.test(key)) return res.status(400).json({ error: 'Cette clé ne ressemble pas à une clé Manza (elle commence par sk_live_).' });
        const t = await testManzaKey(key, `https://${req.headers['x-forwarded-host'] || req.headers.host}`);
        if (!t.ok) {
          const denied = t.status === 401 || t.status === 403, m = {
            accounts: t.status === 401 ? 'Manza ne reconnaît pas cette clé\u00a0: copiez-la en entier.' : 'Il manque la permission Comptes (Lecture). Créez une nouvelle clé avec cette permission.',
            none: 'Cette clé ne donne accès à aucun compte. Vérifiez que le compte Manza est bien ouvert.',
            write: denied ? 'Il manque la permission Sessions de paiement (Écriture). Créez une nouvelle clé avec cette permission.' : 'Manza refuse de créer une page de paiement (' + t.status + '). Vérifiez avec Manza que le paiement par carte est activé sur ce compte.',
            read: 'Il manque la permission Sessions de paiement (Lecture). Créez une nouvelle clé avec cette permission.' };
          return res.status(400).json({ error: ((!denied && t.step !== 'none' && t.step !== 'write') ? 'Manza ne répond pas (' + t.status + '). Réessayez.' : m[t.step]) + ' Rien n’a été enregistré.' });
        }
        await setManzaKey(key);
        return res.status(200).json({ manza: true, manzaInfo: { end: key.slice(-4), live: key.startsWith('sk_live'), env: false } });
      }
      if (body.config) {
        const c = body.config, cur = await getConfig();
        const next = {
          ...cur,
          capacity: Math.min(Math.max(parseInt(c.capacity) || cur.capacity, 1), 50),
          open: hm(c.open) || cur.open, close: hm(c.close) || cur.close,
          leadMin: Math.min(Math.max(parseInt(c.leadMin ?? cur.leadMin) || 0, 0), 1440),
          weeklyClosed: Array.isArray(c.weeklyClosed) ? c.weeklyClosed.map(Number).filter(n => n >= 0 && n <= 6) : cur.weeklyClosed,
          closedDays: Array.isArray(c.closedDays) ? [...new Set(c.closedDays.map(iso).filter(Boolean))].sort() : cur.closedDays,
          blocked: c.blocked && typeof c.blocked === 'object' ? Object.fromEntries(Object.entries(c.blocked).filter(([d, v]) => iso(d) && Array.isArray(v) && v.length).map(([d, v]) => [d, [...new Set(v.map(hm).filter(Boolean))].sort()])) : cur.blocked,
          step: DEFAULT_CFG.step, daysAhead: DEFAULT_CFG.daysAhead
        };
        if (new Set(next.weeklyClosed).size === 7 || next.close <= next.open) return res.status(400).json({ error: 'Il faut au moins un jour ouvert et une heure de fermeture après l’ouverture.' });
        return res.status(200).json({ config: await setConfig(next) });
      }
      const bk = await load(clean(body.ref, 20));
      if (!bk) return res.status(404).json({ error: 'not found' });
      if (body.status && STATUSES.includes(body.status) && body.status !== bk.status) { bk.status = body.status; bk.history.push({ at: new Date().toISOString(), status: body.status, by: 'admin' }); }
      if (body.adminNote !== undefined) bk.adminNote = clean(body.adminNote, 600);
      await save(bk);
      return res.status(200).json({ booking: bk });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) { console.error(e); return res.status(500).json({ error: 'server' }); }
}
