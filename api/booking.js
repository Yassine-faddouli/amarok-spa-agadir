import { save, load, clean } from './_store.js';
import { randomBytes } from 'node:crypto';
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRef = () => 'AMK-' + [...randomBytes(5)].map(b => ALPH[b % ALPH.length]).join('');

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = req.body || {};
  try {
    if (b.action === 'create') {
      if (b.website) return res.status(200).json({ ref: 'AMK-OK' }); // honeypot
      const name = clean(b.name, 80), tel = clean(b.tel, 30);
      if (name.length < 2 || tel.replace(/\D/g, '').length < 8) return res.status(400).json({ error: 'Nom et téléphone requis.' });
      const it = b.item || {};
      const booking = {
        ref: newRef(), createdAt: new Date().toISOString(), status: 'en attente',
        channel: b.channel === 'whatsapp' ? 'whatsapp' : 'carte', title: clean(b.title, 20),
        service: clean(it.name, 120), serviceId: clean(it.id, 80), duration: clean(it.dur, 30),
        price: Number(it.price) || null, persons: Math.min(Math.max(parseInt(b.persons) || 1, 1), 20),
        name, tel, date: clean(b.date, 20), time: clean(b.time, 10), note: clean(b.note, 600),
        gift: !!b.gift, giftName: clean(b.giftName, 80), giftMsg: clean(b.giftMsg, 300),
        payLink: clean(b.payLink, 400), history: [{ at: new Date().toISOString(), status: 'en attente', by: b.channel === 'whatsapp' ? 'client · WhatsApp' : 'client · carte' }]
      };
      booking.total = booking.price ? booking.price * booking.persons : null;
      await save(booking);
      return res.status(200).json({ ref: booking.ref });
    }
    if (b.action === 'return') {
      const ref = clean(b.ref, 20).toUpperCase();
      const bk = await load(ref);
      if (!bk) return res.status(404).json({ error: 'not found' });
      if (bk.status === 'en attente') {
        bk.status = 'paiement à vérifier'; bk.returnedAt = new Date().toISOString();
        bk.history.push({ at: bk.returnedAt, status: bk.status, by: 'client' });
        await save(bk);
      }
      return res.status(200).json({ ref: bk.ref, status: bk.status, name: bk.name, service: bk.service, duration: bk.duration, date: bk.date, time: bk.time, persons: bk.persons, total: bk.total, gift: bk.gift, giftName: bk.giftName });
    }
    return res.status(400).json({ error: 'action' });
  } catch (e) { console.error(e); return res.status(500).json({ error: 'server' }); }
}
