import { db, cfgOf, sweepPaid, freeSlots, durMin } from './_store.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const d = await db(req.query.fresh ? 0 : 15000), cfg = cfgOf(d);
    const dur = Math.min(Math.max(durMin(req.query.dur) || 60, 15), 360);
    const persons = Math.min(Math.max(parseInt(req.query.persons) || 1, 1), 20);
    const days = freeSlots(cfg, await sweepPaid(d.bookings), dur, persons, null, cfg.daysAhead);
    return res.status(200).json({ days, capacity: cfg.capacity, hours: { open: cfg.open, close: cfg.close, weeklyClosed: cfg.weeklyClosed } });
  } catch (e) { console.error(e); return res.status(500).json({ error: 'server' }); }
}
