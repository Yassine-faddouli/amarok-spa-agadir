import { all, load, save, STATUSES, clean, getConfig, setConfig, refreshPaid, manzaOn, DEFAULT_CFG } from './_store.js';
import { timingSafeEqual } from 'node:crypto';
const ok = k => { const a = Buffer.from(String(k || '')), b = Buffer.from(process.env.ADMIN_KEY || '#none#'); return a.length === b.length && timingSafeEqual(a, b); };
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null, hm = v => /^\d{2}:\d{2}$/.test(v) ? v : null;
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!ok(req.headers['x-admin-key'])) return res.status(401).json({ error: 'auth' });
  try {
    if (req.method === 'GET') {
      const bookings = await all();
      // re-check recent unpaid card bookings with Manza
      const recent = bookings.filter(b => b.status === 'paiement en cours' && b.sessionId && Date.now() - Date.parse(b.createdAt) < 48 * 3600e3);
      await Promise.all(recent.map(refreshPaid));
      return res.status(200).json({ bookings, statuses: STATUSES, config: await getConfig(), manza: manzaOn() });
    }
    if (req.method === 'POST') {
      const body = req.body || {};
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
