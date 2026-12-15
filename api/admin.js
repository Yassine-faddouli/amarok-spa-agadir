import { all, load, save, STATUSES, clean } from './_store.js';
import { timingSafeEqual } from 'node:crypto';
const ok = k => { const a = Buffer.from(String(k || '')), b = Buffer.from(process.env.ADMIN_KEY || '#none#'); return a.length === b.length && timingSafeEqual(a, b); };
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const key = req.headers['x-admin-key'];
  if (!ok(key)) return res.status(401).json({ error: 'auth' });
  try {
    if (req.method === 'GET') return res.status(200).json({ bookings: await all(), statuses: STATUSES });
    if (req.method === 'POST') {
      const { ref, status, adminNote } = req.body || {};
      const bk = await load(clean(ref, 20));
      if (!bk) return res.status(404).json({ error: 'not found' });
      if (status && STATUSES.includes(status) && status !== bk.status) { bk.status = status; bk.history.push({ at: new Date().toISOString(), status, by: 'admin' }); }
      if (adminNote !== undefined) bk.adminNote = clean(adminNote, 600);
      await save(bk);
      return res.status(200).json({ booking: bk });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) { console.error(e); return res.status(500).json({ error: 'server' }); }
}
