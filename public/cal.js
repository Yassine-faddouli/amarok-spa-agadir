/* Amarok — availability calendar: month grid (past / full days disabled) + free time slots */
(function () {
  const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const cache = {};
  async function fetchDays(dur, persons) {
    const k = dur + '|' + persons;
    if (cache[k] && Date.now() - cache[k].t < 60000) return cache[k].d;
    const r = await fetch('/api/slots?dur=' + encodeURIComponent(dur) + '&persons=' + persons, { cache: 'no-store' });
    if (!r.ok) throw new Error('slots');
    const j = await r.json(); cache[k] = { t: Date.now(), d: j.days }; return j.days;
  }
  const lbl = iso => { const d = new Date(iso + 'T12:00'); let s = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/\b1 (?=[a-zéû])/, '1er '); return s.charAt(0).toUpperCase() + s.slice(1); };

  window.AmkCal = function (root, o) {
    const dIn = o.dateInput, tIn = o.timeInput;
    let days = {}, view = null, loading = false, lost = false;
    root.classList.add('cal');
    root.innerHTML = `<div class="cal-m"><div class="cal-h"><button type="button" class="cal-p" aria-label="Mois précédent">‹</button><b class="cal-t"></b><button type="button" class="cal-n" aria-label="Mois suivant">›</button></div>
      <div class="cal-w"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div><div class="cal-g"></div></div>
      <div class="cal-s"><p class="cal-sl">Choisissez d’abord un jour.</p><div class="cal-c"></div></div>`;
    const g = root.querySelector('.cal-g'), title = root.querySelector('.cal-t'), sl = root.querySelector('.cal-sl'), chips = root.querySelector('.cal-c');
    const keys = () => Object.keys(days).sort();
    function drawMonth() {
      const k = keys(); if (!k.length) { g.innerHTML = '<p class="cal-e">Chargement…</p>'; return; }
      if (!view) { const first = dIn.value && days[dIn.value] ? dIn.value : (k.find(x => days[x].length) || k[0]); view = first.slice(0, 7); }
      const [y, m] = view.split('-').map(Number);
      title.textContent = MONTHS[m - 1] + ' ' + y;
      const start = new Date(y, m - 1, 1), lead = (start.getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
      let h = ''; for (let i = 0; i < lead; i++) h += '<span></span>';
      for (let d = 1; d <= n; d++) {
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, s = days[iso];
        const ok = s && s.length, full = s && !s.length;
        h += `<button type="button" data-d="${iso}" class="${ok ? 'ok' : ''}${full ? ' full' : ''}${iso === dIn.value ? ' on' : ''}" ${iso === dIn.value ? 'aria-pressed="true"' : ''} ${ok ? '' : 'disabled'} aria-label="${lbl(iso)}${ok ? '' : full ? ' – complet' : ' – indisponible'}">${d}</button>`;
      }
      g.innerHTML = h;
      root.querySelector('.cal-p').disabled = view <= k[0].slice(0, 7);
      root.querySelector('.cal-n').disabled = view >= k[k.length - 1].slice(0, 7);
    }
    function drawSlots() {
      const s = days[dIn.value];
      if (!dIn.value || !s) { sl.textContent = 'Choisissez d’abord un jour.'; chips.innerHTML = ''; return; }
      if (!s.length) { sl.textContent = 'Plus de créneau libre ce jour-là.'; chips.innerHTML = ''; return; }
      sl.textContent = lost && !tIn.value ? 'L’heure choisie n’est plus possible. Choisissez une autre heure :' : lbl(dIn.value) + ' · heures disponibles';
      chips.innerHTML = s.map(t => `<button type="button" data-t="${t}" class="${t === tIn.value ? 'on' : ''}"${t === tIn.value ? ' aria-pressed="true"' : ''}>${t.replace(':', 'h')}</button>`).join('');
    }
    function changed() { root.classList.toggle('err', false); o.onChange && o.onChange(dIn.value, tIn.value); }
    g.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; dIn.value = b.dataset.d; tIn.value = ''; drawMonth(); drawSlots(); changed(); g.querySelector('.on')?.focus({ preventScroll: true }); const c = chips.querySelector('button'); if (c && matchMedia('(max-width:640px)').matches) root.querySelector('.cal-s').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    chips.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return; tIn.value = b.dataset.t; const y = chips.scrollTop; drawSlots(); chips.scrollTop = y; changed(); chips.querySelector('.on')?.focus({ preventScroll: true }); });
    root.querySelector('.cal-p').onclick = () => { const [y, m] = view.split('-').map(Number); const d = new Date(y, m - 2, 1); view = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; drawMonth(); };
    root.querySelector('.cal-n').onclick = () => { const [y, m] = view.split('-').map(Number); const d = new Date(y, m, 1); view = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; drawMonth(); };
    async function refresh(force) {
      if (loading) return; loading = true; root.classList.add('busy');
      try {
        if (force) for (const k in cache) delete cache[k];
        days = await fetchDays(o.getDur(), o.getPersons());
        if (dIn.value && !(days[dIn.value] || []).length) { dIn.value = ''; tIn.value = ''; }
        lost = !!(tIn.value && !(days[dIn.value] || []).includes(tIn.value)); if (lost) tIn.value = '';
        root.classList.remove('off');
      } catch (e) { g.innerHTML = '<p class="cal-e">Impossible de charger les disponibilités. <button type="button" class="cal-r">Réessayer</button></p>'; root.classList.add('off'); chips.innerHTML = ''; sl.textContent = ''; view = null; loading = false; root.classList.remove('busy'); g.querySelector('button').onclick = () => refresh(true); return; }
      loading = false; root.classList.remove('busy'); drawMonth(); drawSlots(); changed();
    }
    refresh();
    return { refresh, flag() { root.classList.add('err'); root.scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
  };
})();
