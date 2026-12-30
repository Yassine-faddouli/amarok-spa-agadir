window.L10N={"Massage & Hammam": "مساج وحمّام", "1 h": "ساعة", "Massage 4 mains": "مساج بأربع أيدٍ", "Massage amincissant": "مساج التنحيف", "Massage relaxant": "مساج الاسترخاء", "Massage tonifiant": "مساج منشّط", "2 h": "ساعتان", "Massage 4 mains pierres chaudes": "مساج بأربع أيدٍ بالأحجار الساخنة", "Massage spécial dos": "مساج الظهر", "30 min": "30 دقيقة", "Les pochons + drainage": "أكياس الأعشاب + مساج التصريف", "Shiatsu": "شياتسو", "Réflexologie plantaire": "رفلكسولوجيا القدمين", "45 min": "45 دقيقة", "Massage pierres chaudes": "مساج الأحجار الساخنة", "Hammam + gommage": "حمّام + تقشير", "Massage + Hammam + gommage": "مساج + حمّام + تقشير", "3 h": "3 ساعات", "Trop de demandes. Réessayez dans quelques minutes.": "طلبات كثيرة. حاول مجدداً بعد بضع دقائق.", "Réservation introuvable.": "لم نعثر على الحجز.", "Nom requis.": "الاسم مطلوب.", "Numéro de téléphone incorrect : vérifiez les chiffres et le pays.": "رقم الهاتف غير صحيح: تحقق من الأرقام والدولة.", "Ce soin n’est pas disponible au paiement en ligne. Rechargez la page.": "هذه الجلسة غير متاحة للدفع الإلكتروني. أعد تحميل الصفحة.", "Le tarif de ce soin a changé. Rechargez la page pour voir le nouveau prix.": "تغيّر سعر هذه الجلسة. أعد تحميل الصفحة لرؤية السعر الجديد.", "Choisissez un jour et une heure.": "اختر اليوم والساعة.", "Le paiement par carte sera activé très prochainement. Réservez par WhatsApp en attendant.": "سيتم تفعيل الدفع بالبطاقة قريباً جداً. احجز عبر واتساب في انتظار ذلك.", "Trop de demandes. Réessayez plus tard ou écrivez-nous sur WhatsApp.": "طلبات كثيرة. حاول لاحقاً أو راسلنا عبر واتساب.", "Ce créneau vient d’être pris. Choisissez une autre heure.": "تم حجز هذا الموعد للتو. اختر ساعة أخرى.", "Le paiement en ligne est momentanément indisponible. Réessayez dans un instant.": "الدفع الإلكتروني غير متاح مؤقتاً. حاول مجدداً بعد لحظات."};
{
const WA = '212661668427', TR = s => (window.L10N && window.L10N[s]) || s;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dh = n => (n || n === 0) ? Number(n).toString() + ' درهم' : '—';
const frDate = d => d ? new Date(d + 'T12:00').toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/\b1 (?=[a-zéû])/, '1 ') : '';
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
  if (gift) { $('#f-title').textContent = 'قسيمة هديتك'; $('#f-sub').textContent = 'الخطوة 1 من 3 · أخبرنا لمن تهديه.'; document.title = 'إهداء ' + item.name + ' – Amarok Spa'; }
  $('#s-name').textContent = item.name; $('#s-desc').textContent = item.desc;
  $('#s-ic').innerHTML = (window.ICONS || {})[item.icon] || '';
  const durs = $('#s-durs');
  durs.innerHTML = item.opts.map((o, i) => `<label><input type="radio" name="dur" value="${i}" ${i === 0 ? 'checked' : ''}><span>${esc(o.lbl || o.dur)} · ${dh(o.price)}</span></label>`).join('');
  if (item.opts.length < 2) $('#s-durs-wrap').hidden = true;
  const pers = $('#p-pers');
  function render() {
    const o = item.opts[opt], n = gift ? 1 : +pers.value;
    $('#s-price').textContent = dh(o.price) + (n > 1 ? ' / للشخص' : '');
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
  if (q.get('annule')) setTimeout(() => window.__toast && window.__toast('لم يكتمل الدفع. معلوماتك محفوظة: يمكنك المحاولة مجدداً.', 1), 900);

  addEventListener('pageshow', e => { if (!e.persisted) return; const l = store.get('amk-last'); if (l && l.paid) { location.replace(location.pathname.replace(/payer\/?$/, 'merci/') + '?ref=' + l.ref); return; } /* "Back" after paying: show the paid booking, never the pay button again */ const b = $('#p-go'); b.disabled = false; b.querySelector('span').textContent = 'ادفع بالبطاقة'; cal && cal.refresh(true); });
  // card payment not connected yet: say it at once, not after the form is filled
  const closed = on => { document.body.classList.toggle('nopay-on', on); form.hidden = on; $('#nopay').hidden = !on; };
  if (store.get('amk-nopay')) closed(true);
  fetch('/api/pay').then(r => r.json()).then(j => { if (typeof j.pay === 'boolean') { store.set('amk-nopay', !j.pay); closed(!j.pay); } }).catch(() => {});
  if (gift) { $('#nopay a').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('مرحباً Amarok Spa 👋 أودّ تقديم قسيمة هدية: ' + (item.fr || item.name) + '. كيف تتم العملية؟'); $('#nopay a').target = '_blank'; $('#nopay p').textContent = 'في انتظار ذلك، اطلب قسيمة هديتك عبر واتساب، ونحن نتكفّل بالباقي.'; $('#nopay a').lastChild.textContent = 'اطلب عبر واتساب'; }
  else $('#nopay a').addEventListener('click', e => { e.preventDefault(); const v = s => $(s).value.trim();
    try { sessionStorage.setItem('amk-prefill', JSON.stringify({ name: v('#p-name'), tel: phone ? phone.e164() || v('#p-tel') : v('#p-tel'), note: v('#p-note'), date: v('#p-date'), time: v('#p-time'), persons: pers.value, dur: item.opts[opt].dur })); } catch (x) {}
    location.href = '/ar/reservation/?garde=1&s=' + encodeURIComponent(id) + '#resa'; });
  const err = m => { $('#p-err').textContent = m || ''; };
  form.addEventListener('submit', async e => {
    e.preventDefault(); err('');
    const v = s => $(s).value.trim();
    for (const sel of (gift ? ['#p-gname', '#p-name', '#p-tel'] : ['#p-name', '#p-tel'])) { const el = $(sel); const bad = !el.value.trim(); el.classList.toggle('err', bad); if (bad) { el.focus(); return err('يرجى ملء الحقول المعلّمة بـ *.'); } }
    if (phone ? !phone.valid() : v('#p-tel').replace(/\D/g, '').length < 8) { $('#p-tel').classList.add('err'); $('#p-tel').focus(); return err('رقم الهاتف غير صحيح: تحقق من الأرقام والدولة.'); }
    if (!gift && (!v('#p-date') || !v('#p-time'))) { cal && cal.flag(); return err('اختر اليوم ثم الساعة من التقويم.'); }
    const o = item.opts[opt], n = gift ? 1 : +pers.value, link = (links[id + '|' + o.dur] || '').trim();
    const btn = $('#p-go'), lab = btn.querySelector('span'), lab0 = lab.textContent; btn.disabled = true; lab.textContent = 'جارٍ تحويلك إلى صفحة الدفع…';
    const payload = { action: 'create', lang: document.documentElement.lang, channel: 'carte', item: { id, name: item.name, dur: o.dur, price: o.price }, persons: n, name: v('#p-name'), tel: phone ? phone.e164() : v('#p-tel'),
      date: gift ? '' : v('#p-date'), time: gift ? '' : v('#p-time'), note: v('#p-note'), gift, giftName: gift ? v('#p-gname') : '', giftMsg: gift ? v('#p-gmsg') : '', payLink: link, website: v('#p-website') };
    let j;
    try {
      const r = await fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      j = await r.json(); if (!r.ok) { btn.disabled = false; lab.textContent = lab0; if (j.code === 'slot' && cal) { cal.refresh(true); cal.flag(); } return err(TR(j.error) || 'حدث خطأ، حاول مجدداً.'); }
    } catch (x) { btn.disabled = false; lab.textContent = lab0; return err('تعذّر الاتصال. تحقق من اتصالك بالإنترنت وحاول مجدداً.'); }
    const ref = j.ref;
    const bk = { ref, service: item.name, duration: o.dur, price: o.price, persons: n, total: o.price * n, name: payload.name, tel: payload.tel, date: payload.date, time: payload.time, gift, giftName: payload.giftName, giftMsg: payload.giftMsg, note: payload.note, at: Date.now(), checkoutUrl: j.checkoutUrl || link || '' };
    store.set('amk-last', bk);
    if (j.checkoutUrl) { location.href = j.checkoutUrl; return; }   // Manza hosted card page
    btn.disabled = false; lab.textContent = lab0; err('الدفع الإلكتروني غير متاح مؤقتاً. حاول مجدداً بعد لحظات.');
  });
}

/* ================= MERCI ================= */
const ty = $('#ty');
if (ty) {
  const q = new URLSearchParams(location.search);
  const local = store.get('amk-last');
  const ref = (q.get('ref') || (local && local.ref) || '').toUpperCase();
  if (!ref) location.replace('/ar/'); // opened by hand, without a booking: nothing to show here
  const show = (b, state) => {
    const first = b.name ? b.name.split(' ')[0] : '';
    const paid = state === 'payé' || state === 'terminé';
    $('#m-title').textContent = paid ? 'شكراً ' + first : (state === 'wait' ? 'لحظة من فضلك…' : 'لم يكتمل الدفع');
    $('#m-h').textContent = paid ? 'تم تأكيد حجزك' : state === 'wait' ? 'نتحقق من الدفع' : 'لم نستلم دفعتك بعد';
    $('#m-p').textContent = paid ? 'تم قبول الدفع بنجاح. يكفي إظهار المرجع عند الاستقبال.' : state === 'wait' ? 'يستغرق ذلك بضع ثوانٍ، لا تغلق هذه الصفحة.' : (b.gift ? '' : 'موعدك محجوز مؤقتاً لبضع دقائق. ') + 'يمكنك إعادة محاولة الدفع أدناه.';
    ty.classList.toggle('paid', paid); ty.classList.toggle('unpaid', !paid && state !== 'wait');
    const rows = [['المرجع', b.ref], ['الجلسة', TR(b.service) + (b.duration ? ' · ' + TR(b.duration) : '')], b.gift ? ['قسيمة هدية إلى', b.giftName] : ['التاريخ', [frDate(b.date), (b.time || '')].filter(Boolean).join(' الساعة ')], ['الأشخاص', b.persons], ['المبلغ', dh(b.total)], b.card ? ['الدفع بواسطة', b.card] : null, ['الحالة', paid ? 'مدفوع ✓' : state === 'wait' ? 'جارٍ التحقق…' : 'في انتظار الدفع']].filter(Boolean);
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
        'SUMMARY:' + TR(b.service) + ' – Amarok Spa', 'LOCATION:N°57 Imm. Badr\\, Amsernat\\, Agadir', 'DESCRIPTION:المرجع ' + b.ref, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      $('#m-ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
      if (/Instagram|FBAN|FBAV/.test(navigator.userAgent)) { // these in-app browsers can't open files or print
        const z = x => new Date(x).toISOString().replace(/[-:]/g, '').slice(0, 15), t0 = Date.parse(b.date + 'T' + b.time + ':00Z');
        const a = $('#m-ics'); a.removeAttribute('download'); a.target = '_blank'; a.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=Africa/Casablanca&text=' + encodeURIComponent(TR(b.service) + ' – Amarok Spa') + '&dates=' + z(t0) + '/' + z(t0 + mins * 60000) + '&location=' + encodeURIComponent('N°57 Imm. Badr, Amsernat, Agadir') + '&details=' + encodeURIComponent('المرجع ' + b.ref);
        $('#m-print').hidden = true; $('#m-p').textContent += ' التقط صورة للشاشة للاحتفاظ به.';
      }
    }
  };
  $('#m-print').addEventListener('click', () => print());
  const none = () => { for (const s of ['#m-h', '#m-p', '#m-dl', '#m-retry', '.ty-check', '.psteps']) { const el = $(s); if (el) el.hidden = true; } $('#m-ics').parentNode.hidden = true; $('#m-title').textContent = 'لم نعثر على الحجز'; $('#m-none').hidden = false; $('#m-home').hidden = false; };
  if (!ref) none();
  else {
    if (local && local.ref === ref) show(local, 'wait');
    let tries = 0;
    const check = () => fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'return', ref }) })
      .then(r => r.ok ? r.json() : null).then(j => {
        if (!j) { if (!(local && local.ref === ref)) none(); return; }
        const b = { ...(local && local.ref === ref ? local : {}), ...j };
        if (j.status === 'payé' || j.status === 'terminé') { show(b, 'payé'); if (local && local.ref === ref) store.set('amk-last', { ...local, paid: true }); return; }
        if (j.status === 'paiement à vérifier') { show(b, 'payé'); $('#m-h').textContent = 'تم تسجيل حجزك'; $('#m-p').textContent = 'نتحقق من الدفع ونؤكد لك موعدك في أقرب وقت.'; return; }
        if (j.status === 'annulé') { show(b, 'non'); $('#m-p').textContent = 'أُغلقت صفحة الدفع. يمكنك إعادة الحجز. إذا خُصم المبلغ من حسابك، فاتصل بنا على ⁦06 61 66 84 27⁩.'; $('#m-retry').hidden = true; $('#m-home').hidden = false; return; }
        if (++tries < (j.processing ? 40 : 8)) { show(b, 'wait'); if (j.processing) $('#m-p').textContent = 'البنك بصدد تأكيد الدفع. لا تدفع مرة ثانية وأبقِ هذه الصفحة مفتوحة.'; setTimeout(check, 3000); }
        else if (j.processing) $('#m-p').textContent = 'لم يردّ البنك بعد. لا تدفع مرة ثانية: سنؤكد حجزك فور وصول الدفع.';
        else show(b, 'non');
      }).catch(() => { if (++tries < 6) setTimeout(check, 3000); else { $('#m-title').textContent = 'تعذّر الاتصال'; $('#m-h').textContent = 'تعذّر التحقق من حجزك'; $('#m-p').textContent = 'تحقق من اتصالك بالإنترنت وأعد تحميل الصفحة. إذا كنت قد دفعت، فحجزك محفوظ.'; } });
    check();
  }
}
}
