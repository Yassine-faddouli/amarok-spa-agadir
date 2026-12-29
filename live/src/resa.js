/* Amarok Spa: puts the code step in front of "Réserver via WhatsApp" */
(() => {
  const O = window.AmkOtp, f = document.getElementById('resa'); if (!f) return; O.spa = true; let last = null;

  /* The phone may close this page while the client reads the code in WhatsApp. What he typed is kept in this tab (two hours at most) and put back,
     and the code window opens again by itself. app.js, loaded after this file, already knows how to fill the form ("garde"). */
  const K = 'amk-form', W = 'amk-open', $ = i => document.getElementById(i), st = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } return null; };
  const slug = () => { const o = $('r-soin').selectedOptions[0]; return o && o.dataset.s || ''; }, val = i => ($(i) || {}).value || '', url = new URL(location.href);
  let sent = false; const keep = () => { if (sent || !(val('r-name') || val('r-tel') || val('r-date') || val('r-msg'))) return; const c = f.querySelector('.tel select'), d = f.querySelector('input[name=rdur]:checked'), t = f.querySelector('input[name=tit]:checked');
    st(K, { at: Date.now(), soin: $('r-soin').value, s: slug(), di: d ? +d.value : 0, name: val('r-name'), tel: val('r-tel'), cc: c ? c.value : '', note: val('r-msg'), date: val('r-date'), time: val('r-time'), persons: val('r-nb'), tit: t ? t.value : '' }); };
  // a gift voucher has no day or hour: its own page asks for whom it is
  $('r-soin').addEventListener('change', () => { if (slug() !== 'bon-cadeau') return; $('r-soin').selectedIndex = 0; const l = document.documentElement.lang.slice(0, 2); location.href = (l === 'fr' ? '' : '/' + l) + '/nos-bons-cadeaux/'; });
  const old = st(K), nav = (performance.getEntriesByType('navigation')[0] || {}).type, back = nav === 'reload' || nav === 'back_forward' || document.wasDiscarded;
  if (old && Date.now() - old.at < 72e5) {
    const here = url.searchParams.get('s'), whole = back || !here || here === old.s, u = new URL(url), item = (window.CATALOG || {})[old.s];
    if (whole && old.s) u.searchParams.set('s', old.s); u.searchParams.set('garde', '1');
    st('amk-prefill', { name: old.name, tel: old.tel, note: old.note, ...(whole ? { date: old.date, time: old.time, persons: old.persons, dur: item && item.opts[old.di] ? item.opts[old.di].dur : '' } : {}) });
    history.replaceState(history.state, '', u);
    addEventListener('DOMContentLoaded', () => {
      history.replaceState(history.state, '', url); const c = f.querySelector('.tel select'), t = [...f.querySelectorAll('input[name=tit]')].find(x => x.value === old.tit);
      if (whole && !old.s && old.soin) { $('r-soin').value = old.soin; $('r-soin').dispatchEvent(new Event('change')); } if (c && old.cc) c.value = old.cc; if (t) t.checked = true; if (old.tel) $('r-tel').dispatchEvent(new Event('input'));
      const o = st(W); st(W, null); if (!back || !o || Date.now() - o < 0 || Date.now() - o > 6e5) return;
      let n = 0; const go = setInterval(() => { const b = f.querySelector('[data-ch=whatsapp]'); if (++n > 40) return clearInterval(go); if (O.on && !b.disabled && val('r-date') && val('r-time') && f.querySelector('#r-cal .on')) { clearInterval(go); b.click(); } }, 250);
    });
  }
  let tm; const soon = () => { clearTimeout(tm); tm = setTimeout(keep, 250); };
  ['input', 'change', 'click'].forEach(e => f.addEventListener(e, soon)); addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  O.ready.then(on => { if (!on) return; const w = document.getElementById('r-tel').closest('.f'); w && w.insertAdjacentHTML('beforeend', O.hint()); });
  const real = window.fetch.bind(window), say = m => new Response(JSON.stringify({ error: m }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (u, o) => {
    if (!O.on || u !== '/api/booking' || !o || !o.body) return real(u, o);
    let b; try { b = JSON.parse(o.body); } catch (e) { return real(u, o); } if (b.action !== 'create' || b.channel !== 'whatsapp') return real(u, o);
    const h = document.querySelector('#resa .tel-h.ok'), r = await (st(W, Date.now()), O.ask(b.tel, h ? h.textContent.replace('✓', '').trim() : b.tel)); last = null; st(W, null);
    if (!r) return say(O.t('must'));
    if (r.edit) { setTimeout(() => { const i = document.getElementById('r-tel'); i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); }, 60); return say(O.t('must')); }
    if (r.vt) b.vt = r.vt;
    const res = await real(u, { ...o, body: JSON.stringify(b), signal: AbortSignal.timeout(15000) });
    if (res.ok) { sent = true; st(K, null); }
    if (res.ok && !r.off) last = { ok: !!r.vt, b, ref: (await res.clone().json().catch(() => ({}))).ref || '' };
    return res;
  };
  // replaces the direct jump to WhatsApp by the "Demande envoyée" screen
  window.__amkSent = (msg, form, openWA) => {
    if (!last) return openWA(msg, form); const L = last, d = O.box(' end'), T = O.t, e = document.createElement('b'); last = null; const c = (window.CATALOG || {})[L.b.item && L.b.item.id], z = c && c.opts.find(o => o.dur === L.b.item.dur); e.textContent = z ? c.name + ' · ' + (z.lbl || z.dur) : ($('r-soin').selectedOptions[0] || {}).text || L.b.item && L.b.item.name || ''; // the length he chose, not the whole price list
    const lg = document.documentElement.lang.slice(0, 2), when = L.b.date ? new Date(L.b.date + 'T12:00').toLocaleDateString({ fr: 'fr-FR', en: 'en-GB', ar: 'ar-MA' }[lg] || lg, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/\b1 (?=[a-zéû])/, lg === 'fr' ? '1er ' : '1 ') + (lg === 'ar' ? '، ' : ', ') + (lg === 'fr' ? L.b.time.replace(':', 'h') : L.b.time) : '';
    d.innerHTML = `<div class="tp" style="justify-content:flex-end"><button type="button" class="cx" data-x aria-label="${T('x')}">${O.I.x}</button></div><div class="big">${O.I.ok}</div><h2>${T('done')}</h2>${O.badge(L.ok)}<b class="rf" dir="ltr">${L.ref.replace(/[^\w-]/g, '')}</b><p class="s"></p><p>${T(L.ok ? 'dv' : 'dn')}</p>${L.ok ? `<a class="bt w" target="_blank" rel="noopener">${O.I.chat}${T('wa')}</a>` : ''}`;
    d.querySelector('.s').append(e, document.createElement('br'), when); const a = d.querySelector('a.w'); if (a) a.href = 'https://wa.me/212661668427?text=' + encodeURIComponent(msg);
    // once sent, closing gives a clean form, so the same booking is not sent twice
    const x = () => { d.close(); d.remove(); location.replace(location.pathname); }; d.oncancel = v => { v.preventDefault(); x(); }; d.querySelector('[data-x]').onclick = x;
  };
})();
