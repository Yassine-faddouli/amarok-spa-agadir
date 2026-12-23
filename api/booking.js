import { load, clean, all, mutate, update, cfgOf, sweepPaid, freeSlots, durMin, manzaOn, createCheckout, refreshPaid } from './_store.js';
import { PRICES } from './_catalog.js';
import { randomBytes } from 'node:crypto';
import { parsePhoneNumberFromString } from 'libphonenumber-js/min';
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRef = () => 'AMK-' + [...randomBytes(5)].map(b => ALPH[b % ALPH.length]).join('');
const pub = bk => ({ ref: bk.ref, status: bk.status, name: bk.name, service: bk.service, duration: bk.duration, date: bk.date, time: bk.time, persons: bk.persons, total: bk.total, gift: bk.gift, giftName: bk.giftName, card: bk.card || '' });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = req.body || {};
  try {
    if (b.action === 'create') {
      if (b.website) return res.status(200).json({ ref: 'AMK-OK' }); // honeypot
      const name = clean(b.name, 80), ph = parsePhoneNumberFromString(clean(b.tel, 30).replace(/^00/, '+'), 'MA');
      if (name.length < 2) return res.status(400).json({ error: 'Nom requis.' });
      if (!ph || !ph.isValid()) return res.status(400).json({ error: 'Numéro de téléphone incorrect\u00a0: vérifiez les chiffres et le pays.' });
      const tel = ph.number;
      const it = b.item || {}, channel = b.channel === 'whatsapp' ? 'whatsapp' : 'carte', gift = !!b.gift;
      // card payments: price always comes from the server's own list, never from the browser
      if (channel === 'carte') {
        const off = Object.hasOwn(PRICES, it.id) ? PRICES[it.id] : null, price = off && Object.hasOwn(off.opts, it.dur) ? off.opts[it.dur] : null;
        if (!price) return res.status(400).json({ error: 'Ce soin n’est pas disponible au paiement en ligne. Rechargez la page.' });
        it.name = off.name; it.price = price;
      }
      const booking = {
        ref: newRef(), createdAt: new Date().toISOString(), channel, title: clean(b.title, 20),
        status: channel === 'carte' ? 'paiement en cours' : 'en attente',
        service: clean(it.name, 120), serviceId: clean(it.id, 80), duration: clean(it.dur, 30),
        price: Number(it.price) || null, persons: Math.min(Math.max(parseInt(b.persons) || 1, 1), 20),
        name, tel, date: gift ? '' : clean(b.date, 10), time: gift ? '' : clean(b.time, 5), note: clean(b.note, 600),
        gift, giftName: clean(b.giftName, 80), giftMsg: clean(b.giftMsg, 300), payLink: clean(b.payLink, 400),
        history: [{ at: new Date().toISOString(), status: channel === 'carte' ? 'paiement en cours' : 'en attente', by: 'client · ' + channel }]
      };
      booking.total = booking.price ? booking.price * booking.persons : null;
      if (channel === 'carte' && !gift && !(booking.date && booking.time)) return res.status(400).json({ error: 'Choisissez un jour et une heure.' });
      const slot = !gift && booking.date && booking.time;
      if (slot) await sweepPaid(await all(), true);
      // check and save in one step, so two clients can never take the same last place
      let refuse = null;
      await mutate(d => {
        refuse = null;
        const hour = d.bookings.filter(x => x.tel === tel && Date.now() - Date.parse(x.createdAt) < 3600e3).length;
        if (hour >= 8) { refuse = [429, { error: 'Trop de demandes avec ce numéro. Réessayez plus tard ou écrivez-nous sur WhatsApp.' }]; return false; }
        if (slot) {
          // a client who retries is not blocked by his own unpaid attempt
          const others = d.bookings.filter(x => !(x.status === 'paiement en cours' && x.tel === tel && x.date === booking.date));
          const free = freeSlots(cfgOf(d), others, durMin(booking.duration), booking.persons, booking.date, 1)[booking.date] || [];
          if (!free.includes(booking.time)) { refuse = [409, { error: 'Ce créneau vient d’être pris. Choisissez une autre heure.', code: 'slot' }]; return false; }
        }
        d.bookings.push(booking);
      });
      if (refuse) return res.status(refuse[0]).json(refuse[1]);
      if (channel === 'carte' && booking.total && await manzaOn()) {
        const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
        try {
          const s = await createCheckout(booking, origin);
          await update(booking.ref, x => { x.sessionId = s.id; x.checkoutUrl = s.url; });
          return res.status(200).json({ ref: booking.ref, checkoutUrl: s.url });
        } catch (e) { console.error(e); await update(booking.ref, x => { x.status = 'annulé'; x.history.push({ at: new Date().toISOString(), status: 'annulé', by: 'erreur Manza' }); }); return res.status(502).json({ error: 'Le paiement en ligne est momentanément indisponible. Réessayez dans un instant.' }); }
      }
      return res.status(200).json({ ref: booking.ref });
    }
    if (b.action === 'return') {
      let bk = await load(clean(b.ref, 20).toUpperCase());
      if (!bk) return res.status(404).json({ error: 'not found' });
      if (bk.sessionId) bk = await refreshPaid(bk);
      else if (bk.status === 'paiement en cours' && !(await manzaOn())) { // manual-link fallback
        bk = await update(bk.ref, x => { x.status = 'paiement à vérifier'; x.returnedAt = new Date().toISOString(); x.history.push({ at: x.returnedAt, status: x.status, by: 'client' }); });
      }
      return res.status(200).json(pub(bk));
    }
    return res.status(400).json({ error: 'action' });
  } catch (e) { console.error(e); return res.status(500).json({ error: 'server' }); }
}
