{
const WA = '212661668427', TR = s => (window.L10N && window.L10N[s]) || s;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dh = n => (n || n === 0) ? Number(n).toLocaleString('fr-FR') + ' DH' : '—';
const frDate = d => d ? new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/\b1 (?=[a-zéû])/, '1er ') : '';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

/* ================= PAYER ================= */
const form = $('#payform');
if (form) {
  const q = new URLSearchParams(location.search);
  const cat = window.CATALOG || {}, links = {};
  let id = q.get('s'); if (!cat[id]) id = Object.keys(cat)[0];
  const item = cat[id], gift = q.get('gift') === '1';
  let opt = 0;
  document.body.classList.toggle('is-gift', gift);
  if (gift) { $('#f-title').textContent = 'Votre bon cadeau'; $('#f-sub').textContent = 'Étape 1 sur 3 · Dites-nous à qui vous l’offrez.'; document.title = 'Offrir ' + item.name + ' – Amarok Spa'; }
  $('#s-name').textContent = item.name; $('#s-desc').textContent = item.desc;
  $('#s-ic').innerHTML = (window.ICONS || {})[item.icon] || '';
  const durs = $('#s-durs');
  durs.innerHTML = item.opts.map((o, i) => `<label><input type="radio" name="dur" value="${i}" ${i === 0 ? 'checked' : ''}><span>${esc(o.lbl || o.dur)} · ${dh(o.price)}</span></label>`).join('');
  if (item.opts.length < 2) $('#s-durs-wrap').hidden = true;
  const pers = $('#p-pers');
  function render() {
    const o = item.opts[opt], n = gift ? 1 : +pers.value;
    $('#s-price').textContent = dh(o.price) + (n > 1 ? ' / pers.' : '');
    $('#s-pers').textContent = n; $('#s-total').textContent = dh(o.price * n);
  }
  let cal = null; const phone = window.AmkPhone && window.AmkPhone($('#p-tel'));
  durs.addEventListener('change', e => { opt = +e.target.value; render(); cal && cal.refresh(); });
  pers.addEventListener('change', () => { render(); cal && cal.refresh(); }); render();
  try { const pre = JSON.parse(sessionStorage.getItem('amk-prefill') || 'null'); if (pre) {
    const set = (sel, v) => { const el = $(sel); if (el && v) el.value = v; };
    const pi = item.opts.findIndex(o => o.dur === pre.dur); if (pi > 0) { opt = pi; durs.querySelectorAll('input')[pi].checked = true; render(); }
    set('#p-name', pre.name); set('#p-tel', pre.tel); set('#p-date', pre.date); set('#p-time', pre.time); set('#p-note', pre.note);
    if (pre.persons) { const n = Math.min(Math.max(parseInt(pre.persons) || 1, 1), 10); if ([...pers.options].some(o => +o.value === n)) { pers.value = String(n); render(); } }
    sessionStorage.removeItem('amk-prefill'); } } catch (e) {}
  // back from the card page without paying: put everything back in the form
  if (q.get('annule')) { const l = store.get('amk-last'); if (l && l.ref === q.get('annule')) {
    const i = item.opts.findIndex(o => o.dur === l.duration), set = (sel, v) => { const el = $(sel); if (el && v) el.value = v; };
    if (i > 0) { opt = i; durs.querySelectorAll('input')[i].checked = true; }
    set('#p-name', l.name); set('#p-tel', l.tel); set('#p-date', l.date); set('#p-time', l.time); set('#p-note', l.note); set('#p-gname', l.giftName); set('#p-gmsg', l.giftMsg);
    if (!gift && l.persons) pers.value = String(l.persons); render(); } }
  if (!gift && window.AmkCal) cal = window.AmkCal($('#p-cal'), { dateInput: $('#p-date'), timeInput: $('#p-time'), getDur: () => item.opts[opt].dur, getPersons: () => +pers.value || 1, onChange: (d, t) => { if (d && t) err(''); } });
  if (q.get('annule')) setTimeout(() => window.__toast && window.__toast('Paiement non finalisé. Vos informations sont gardées\u00a0: vous pouvez réessayer.', 1), 900);

  addEventListener('pageshow', e => { if (!e.persisted) return; const l = store.get('amk-last'); if (l && l.paid) { location.replace(location.pathname.replace(/payer\/?$/, 'merci/') + '?ref=' + l.ref); return; } /* "Back" after paying: show the paid booking, never the pay button again */ const b = $('#p-go'); b.disabled = false; b.querySelector('span').textContent = 'Payer par carte'; cal && cal.refresh(true); });
  // card payment not connected yet: say it at once, not after the form is filled
  const closed = on => { document.body.classList.toggle('nopay-on', on); form.hidden = on; $('#nopay').hidden = !on; };
  if (store.get('amk-nopay')) closed(true);
  fetch('/api/pay').then(r => r.json()).then(j => { if (typeof j.pay === 'boolean') { store.set('amk-nopay', !j.pay); closed(!j.pay); } }).catch(() => {});
  if (gift) { $('#nopay a').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Bonjour Amarok Spa 👋 J’aimerais offrir un bon cadeau : ' + (item.fr || item.name) + '. Comment ça se passe ?'); $('#nopay a').target = '_blank'; $('#nopay p').textContent = 'En attendant, demandez votre bon cadeau sur WhatsApp : nous nous occupons du reste.'; $('#nopay a').lastChild.textContent = 'Demander sur WhatsApp'; }
  else $('#nopay a').addEventListener('click', e => { e.preventDefault(); const v = s => $(s).value.trim();
    try { sessionStorage.setItem('amk-prefill', JSON.stringify({ name: v('#p-name'), tel: phone ? phone.e164() || v('#p-tel') : v('#p-tel'), note: v('#p-note'), date: v('#p-date'), time: v('#p-time'), persons: pers.value, dur: item.opts[opt].dur })); } catch (x) {}
    location.href = '/reservation/?garde=1&s=' + encodeURIComponent(id) + '#resa'; });
  const err = m => { $('#p-err').textContent = m || ''; };
  form.addEventListener('submit', async e => {
    e.preventDefault(); err('');
    const v = s => $(s).value.trim();
    for (const sel of (gift ? ['#p-gname', '#p-name', '#p-tel'] : ['#p-name', '#p-tel'])) { const el = $(sel); const bad = !el.value.trim(); el.classList.toggle('err', bad); if (bad) { el.focus(); return err('Merci de remplir les champs marqués *.'); } }
    if (phone ? !phone.valid() : v('#p-tel').replace(/\D/g, '').length < 8) { $('#p-tel').classList.add('err'); $('#p-tel').focus(); return err('Numéro de téléphone incorrect\u00a0: vérifiez les chiffres et le pays.'); }
    if (!gift && (!v('#p-date') || !v('#p-time'))) { cal && cal.flag(); return err('Choisissez un jour puis une heure dans le calendrier.'); }
    const o = item.opts[opt], n = gift ? 1 : +pers.value, link = (links[id + '|' + o.dur] || '').trim();
    const btn = $('#p-go'), lab = btn.querySelector('span'), lab0 = lab.textContent; btn.disabled = true; lab.textContent = 'Redirection vers le paiement…';
    const payload = { action: 'create', lang: document.documentElement.lang, channel: 'carte', item: { id, name: item.name, dur: o.dur, price: o.price }, persons: n, name: v('#p-name'), tel: phone ? phone.e164() : v('#p-tel'),
      date: gift ? '' : v('#p-date'), time: gift ? '' : v('#p-time'), note: v('#p-note'), gift, giftName: gift ? v('#p-gname') : '', giftMsg: gift ? v('#p-gmsg') : '', payLink: link, website: v('#p-website') };
    let j;
    try {
      const r = await fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      j = await r.json(); if (!r.ok) { btn.disabled = false; lab.textContent = lab0; if (j.code === 'slot' && cal) { cal.refresh(true); cal.flag(); } return err(TR(j.error) || 'Erreur, réessayez.'); }
    } catch (x) { btn.disabled = false; lab.textContent = lab0; return err('Connexion impossible. Vérifiez votre connexion et réessayez.'); }
    const ref = j.ref;
    const bk = { ref, service: item.name, duration: o.dur, price: o.price, persons: n, total: o.price * n, name: payload.name, tel: payload.tel, date: payload.date, time: payload.time, gift, giftName: payload.giftName, giftMsg: payload.giftMsg, note: payload.note, at: Date.now(), checkoutUrl: j.checkoutUrl || link || '' };
    store.set('amk-last', bk);
    if (j.checkoutUrl) { location.href = j.checkoutUrl; return; }   // Manza hosted card page
    btn.disabled = false; lab.textContent = lab0; err('Le paiement en ligne est momentanément indisponible. Réessayez dans un instant.');
  });
}

/* ================= MERCI ================= */
const ty = $('#ty');
if (ty) {
  const q = new URLSearchParams(location.search);
  const local = store.get('amk-last');
  const ref = (q.get('ref') || (local && local.ref) || '').toUpperCase();
  if (!ref) location.replace('/'); // opened by hand, without a booking: nothing to show here
  const show = (b, state) => {
    const first = b.name ? b.name.split(' ')[0] : '';
    const paid = state === 'payé' || state === 'terminé';
    $('#m-title').textContent = paid ? 'Merci ' + first + ' !' : (state === 'wait' ? 'Un instant…' : 'Paiement non finalisé');
    $('#m-h').textContent = paid ? 'Votre réservation est confirmée' : state === 'wait' ? 'Nous vérifions votre paiement' : 'Votre paiement n’a pas encore été reçu';
    $('#m-p').textContent = paid ? 'Votre paiement a bien été accepté. Présentez simplement votre référence à l’accueil.' : state === 'wait' ? 'Cela prend quelques secondes, ne fermez pas cette page.' : (b.gift ? '' : 'Votre créneau est bloqué quelques minutes. ') + 'Vous pouvez réessayer le paiement ci-dessous.';
    ty.classList.toggle('paid', paid); ty.classList.toggle('unpaid', !paid && state !== 'wait');
    const rows = [['Référence', b.ref], ['Soin', TR(b.service) + (b.duration ? ' · ' + TR(b.duration) : '')], b.gift ? ['Bon cadeau pour', b.giftName] : ['Date', [frDate(b.date), (b.time || '').replace(':', 'h')].filter(Boolean).join(' à ')], ['Personnes', b.persons], ['Montant', dh(b.total)], b.card ? ['Payé avec', b.card] : null, ['Statut', paid ? 'Payé ✓' : state === 'wait' ? 'Vérification…' : 'En attente de paiement']].filter(Boolean);
    $('#m-dl').innerHTML = rows.filter(r => r[1]).map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('');
    $('#m-ics').hidden = !(paid && b.date && b.time);
    $('#m-print').hidden = !paid;
    const rt = $('#m-retry'); rt.hidden = paid || state === 'wait' || !(local && local.ref === b.ref && local.checkoutUrl);
    if (!rt.hidden) $('#m-retry-a').href = local.checkoutUrl;
    if (paid && b.date && b.time) {
      const st = (b.date + 'T' + b.time).replace(/[-:]/g, '') + '00';
      const dm = String(b.duration || ''), mins = (+(dm.match(/(\d+)\s*h/) || [])[1] || 0) * 60 + (+(dm.match(/(\d+)\s*min/) || [])[1] || 0) || 60;
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Amarok Spa//FR', 'BEGIN:VEVENT', 'UID:' + b.ref + '@amarokspa', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
        'DTSTART;TZID=Africa/Casablanca:' + st, 'DURATION:PT' + mins + 'M',
        'SUMMARY:' + TR(b.service) + ' – Amarok Spa', 'LOCATION:N°57 Imm. Badr\\, Amsernat\\, Agadir', 'DESCRIPTION:Référence ' + b.ref, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      $('#m-ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
      if (/Instagram|FBAN|FBAV/.test(navigator.userAgent)) { // these in-app browsers can't open files or print
        const z = x => new Date(x).toISOString().replace(/[-:]/g, '').slice(0, 15), t0 = Date.parse(b.date + 'T' + b.time + ':00Z');
        const a = $('#m-ics'); a.removeAttribute('download'); a.target = '_blank'; a.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=Africa/Casablanca&text=' + encodeURIComponent(TR(b.service) + ' – Amarok Spa') + '&dates=' + z(t0) + '/' + z(t0 + mins * 60000) + '&location=' + encodeURIComponent('N°57 Imm. Badr, Amsernat, Agadir') + '&details=' + encodeURIComponent('Référence ' + b.ref);
        $('#m-print').hidden = true; $('#m-p').textContent += ' Faites une capture d’écran pour la garder.';
      }
    }
  };
  $('#m-print').addEventListener('click', () => print());
  const none = () => { for (const s of ['#m-h', '#m-p', '#m-dl', '#m-retry', '.ty-check', '.psteps']) { const el = $(s); if (el) el.hidden = true; } $('#m-ics').parentNode.hidden = true; $('#m-title').textContent = 'Réservation introuvable'; $('#m-none').hidden = false; $('#m-home').hidden = false; };
  if (!ref) none();
  else {
    if (local && local.ref === ref) show(local, 'wait');
    let tries = 0;
    const check = () => fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'return', ref }) })
      .then(r => r.ok ? r.json() : null).then(j => {
        if (!j) { if (!(local && local.ref === ref)) none(); return; }
        const b = { ...(local && local.ref === ref ? local : {}), ...j };
        if (j.status === 'payé' || j.status === 'terminé') { show(b, 'payé'); if (local && local.ref === ref) store.set('amk-last', { ...local, paid: true }); return; }
        if (j.status === 'paiement à vérifier') { show(b, 'payé'); $('#m-h').textContent = 'Votre réservation est enregistrée'; $('#m-p').textContent = 'Nous vérifions votre paiement et vous confirmons votre créneau très vite.'; return; }
        if (j.status === 'annulé') { show(b, 'non'); $('#m-p').textContent = 'La page de paiement est fermée. Vous pouvez refaire votre réservation. Si vous avez été débité, appelez-nous au 06 61 66 84 27.'; $('#m-retry').hidden = true; $('#m-home').hidden = false; return; }
        if (++tries < (j.processing ? 40 : 8)) { show(b, 'wait'); if (j.processing) $('#m-p').textContent = 'Votre banque confirme le paiement. Ne payez pas une deuxième fois et gardez cette page ouverte.'; setTimeout(check, 3000); }
        else if (j.processing) $('#m-p').textContent = 'Votre banque n’a pas encore répondu. Ne payez pas une deuxième fois : nous vous confirmons votre réservation dès que le paiement arrive.';
        else show(b, 'non');
      }).catch(() => { if (++tries < 6) setTimeout(check, 3000); else { $('#m-title').textContent = 'Connexion impossible'; $('#m-h').textContent = 'Nous n’arrivons pas à vérifier votre réservation'; $('#m-p').textContent = 'Vérifiez votre connexion et rechargez cette page. Si vous avez payé, votre réservation est bien gardée.'; } });
    check();
  }
}
}
