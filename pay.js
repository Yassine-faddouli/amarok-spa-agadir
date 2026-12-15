{
const WA = '212661668427';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dh = n => (n || n === 0) ? Number(n).toLocaleString('fr-FR') + ' Dh' : '—';
const frDate = d => d ? new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

/* ================= PAYER ================= */
const form = $('#payform');
if (form) {
  const q = new URLSearchParams(location.search);
  const cat = window.CATALOG || {}, links = window.PAY_LINKS || {};
  let id = q.get('s'); if (!cat[id]) id = Object.keys(cat)[0];
  const item = cat[id], gift = q.get('gift') === '1';
  let opt = 0;
  document.body.classList.toggle('is-gift', gift);
  if (gift) { $('#f-title').textContent = 'Votre bon cadeau'; document.title = 'Offrir ' + item.name + ' – Amarok Spa'; }
  $('#s-name').textContent = item.name; $('#s-desc').textContent = item.desc;
  $('#s-ic').innerHTML = (window.ICONS || {})[item.icon] || '';
  const durs = $('#s-durs');
  durs.innerHTML = item.opts.map((o, i) => `<label><input type="radio" name="dur" value="${i}" ${i === 0 ? 'checked' : ''}><span>${esc(o.dur)} · ${dh(o.price)}</span></label>`).join('');
  if (item.opts.length < 2) $('#s-durs-wrap').hidden = true;
  const pers = $('#p-pers');
  function render() {
    const o = item.opts[opt], n = gift ? 1 : +pers.value;
    $('#s-price').textContent = dh(o.price) + (n > 1 ? ' / pers.' : '');
    $('#s-pers').textContent = n; $('#s-total').textContent = dh(o.price * n);
  }
  durs.addEventListener('change', e => { opt = +e.target.value; render(); });
  pers.addEventListener('change', render); render();
  try { const pre = JSON.parse(sessionStorage.getItem('amk-prefill') || 'null'); if (pre) {
    const set = (sel, v) => { const el = $(sel); if (el && v) el.value = v; };
    set('#p-name', pre.name); set('#p-tel', pre.tel); set('#p-date', pre.date); set('#p-time', pre.time); set('#p-note', pre.note);
    if (pre.persons) { const n = Math.min(Math.max(parseInt(pre.persons) || 1, 1), 10); if ([...pers.options].some(o => +o.value === n)) { pers.value = String(n); render(); } }
    sessionStorage.removeItem('amk-prefill'); } } catch (e) {}
  const d = $('#p-date'), t = new Date();
  d.min = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

  const err = m => { $('#p-err').textContent = m || ''; };
  form.addEventListener('submit', async e => {
    e.preventDefault(); err('');
    const v = s => $(s).value.trim();
    const need = gift ? ['#p-gname', '#p-name', '#p-tel'] : ['#p-name', '#p-tel', '#p-date', '#p-time'];
    for (const s of need) { const el = $(s); const bad = !el.value.trim(); el.classList.toggle('err', bad); if (bad) { el.focus(); return err('Merci de remplir les champs marqués *.'); } }
    if (v('#p-tel').replace(/\D/g, '').length < 8) { $('#p-tel').classList.add('err'); return err('Numéro de téléphone invalide.'); }
    const o = item.opts[opt], n = gift ? 1 : +pers.value, link = (links[id + '|' + o.dur] || '').trim();
    const btn = $('#p-go'); btn.disabled = true; btn.querySelector('span').textContent = 'Enregistrement…';
    const payload = { action: 'create', channel: 'carte', item: { id, name: item.name, dur: o.dur, price: o.price }, persons: n, name: v('#p-name'), tel: v('#p-tel'),
      date: gift ? '' : v('#p-date'), time: gift ? '' : v('#p-time'), note: v('#p-note'), gift, giftName: gift ? v('#p-gname') : '', giftMsg: gift ? v('#p-gmsg') : '', payLink: link, website: v('#p-website') };
    let ref = null;
    try {
      const r = await fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Erreur'); ref = j.ref;
    } catch (x) {
      ref = 'AMK-' + Math.random().toString(36).slice(2, 7).toUpperCase(); // offline fallback: still lets the client pay & send details on WhatsApp
    }
    const bk = { ref, service: item.name, duration: o.dur, price: o.price, persons: n, total: o.price * n, name: payload.name, tel: payload.tel, date: payload.date, time: payload.time, gift, giftName: payload.giftName, note: payload.note, at: Date.now() };
    store.set('amk-last', bk);
    // step 2
    form.hidden = true; const s2 = $('#step2'); s2.hidden = false;
    document.querySelectorAll('.psteps li').forEach((li, i) => { li.classList.toggle('done', i === 0); li.classList.toggle('on', i === 1); });
    $('#r-ref').textContent = ref; $('#r-amt').textContent = dh(bk.total);
    if (n > 1) { const qn = $('#r-qty'); qn.hidden = false; qn.textContent = `Pour ${n} personnes : indiquez la quantité « ${n} » sur la page de paiement (prix unitaire ${dh(o.price)}).`; }
    const pay = $('#r-pay');
    if (link) { pay.href = link; }
    else {
      pay.removeAttribute('target');
      pay.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(`Bonjour Amarok Spa 👋 Je souhaite payer ma réservation ${ref} (${item.name} – ${o.dur} – ${dh(bk.total)}). Pouvez-vous m'envoyer le lien de paiement ?`);
      pay.querySelector('span').textContent = 'Recevoir le lien de paiement sur WhatsApp';
      pay.target = '_blank';
    }
    pay.addEventListener('click', () => { setTimeout(() => { $('#r-done').classList.add('pulse'); }, 1200); });
    $('#r-done').href = 'merci.html?ref=' + encodeURIComponent(ref);
    scrollTo({ top: s2.getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' });
  });
}

/* ================= MERCI ================= */
const ty = $('#ty');
if (ty) {
  const q = new URLSearchParams(location.search);
  const local = store.get('amk-last');
  const ref = (q.get('ref') || (local && local.ref) || '').toUpperCase();
  const show = (b, status) => {
    $('#m-title').textContent = 'Merci ' + (b.name ? b.name.split(' ')[0] : '') + ' !';
    const rows = [['Référence', b.ref], ['Soin', b.service + (b.duration ? ' · ' + b.duration : '')], b.gift ? ['Bon cadeau pour', b.giftName] : ['Date', [frDate(b.date), (b.time||'').replace(':','h')].filter(Boolean).join(' à ')], ['Personnes', b.persons], ['Montant', dh(b.total)], ['Statut', status || 'Paiement en cours de vérification']];
    $('#m-dl').innerHTML = rows.filter(r => r[1]).map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('');
    const msg = `Bonjour Amarok Spa 👋\nJe viens de payer ma réservation en ligne.\n• Référence : ${b.ref}\n• Soin : ${b.service}${b.duration ? ' (' + b.duration + ')' : ''}\n` + (b.gift ? `• Bon cadeau pour : ${b.giftName}\n` : `• Date : ${frDate(b.date)}${b.time ? ' à ' + b.time.replace(':','h') : ''}\n`) + `• Personnes : ${b.persons}\n• Montant : ${dh(b.total)}\n• Nom : ${b.name}\nMerci !`;
    $('#m-wa').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
    if (b.date && b.time) {
      const st = (b.date + 'T' + b.time).replace(/[-:]/g, '') + '00';
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Amarok Spa//FR', 'BEGIN:VEVENT', 'UID:' + b.ref + '@amarokspa', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
        'DTSTART;TZID=Africa/Casablanca:' + st, 'DURATION:PT' + (/(\d+)\s*h/.test(b.duration) ? b.duration.match(/(\d+)\s*h/)[1] + 'H' : '1H'),
        'SUMMARY:' + b.service + ' – Amarok Spa', 'LOCATION:N°57 Imm. Badr\\, Amsernat\\, Agadir', 'DESCRIPTION:Référence ' + b.ref, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      $('#m-ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    } else $('#m-ics').hidden = true;
  };
  if (local && (!ref || local.ref === ref)) show(local);
  if (ref) {
    fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'return', ref }) })
      .then(r => r.ok ? r.json() : null).then(j => { if (j) show({ ...(local || {}), ...j }, j.status === 'payé' ? 'Paiement confirmé ✓' : null); else if (!local) $('#m-none').hidden = false; })
      .catch(() => { if (!local) $('#m-none').hidden = false; });
  } else if (!local) { $('#m-none').hidden = false; $('#m-dl').hidden = true; }
}
}
