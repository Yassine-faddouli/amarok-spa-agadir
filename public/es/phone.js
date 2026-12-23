/* Amarok — phone field: country + number, checked with libphonenumber (lpn.js) */
(function () {
  const C = [['MA', 'Marruecos'], ['FR', 'Francia'], ['ES', 'España'], ['BE', 'Bélgica'], ['NL', 'Países Bajos'], ['DE', 'Alemania'], ['IT', 'Italia'], ['GB', 'Reino Unido'], ['CH', 'Suiza'], ['PT', 'Portugal'], ['IE', 'Irlanda'], ['SE', 'Suecia'], ['CA', 'Canadá'], ['US', 'Estados Unidos'], ['DZ', 'Argelia'], ['TN', 'Túnez'], ['SN', 'Senegal'], ['CI', 'Costa de Marfil'], ['AE', 'Emiratos Árabes Unidos'], ['SA', 'Arabia Saudí'], ['QA', 'Catar']];
  const flag = cc => cc.replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
  window.AmkPhone = function (inp) {
    if (!inp || !window.LPN) return null;
    const wrap = document.createElement('div'); wrap.className = 'tel';
    const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Prefijo del país');
    sel.innerHTML = C.map(([cc, n]) => `<option value="${cc}" title="${n}">${flag(cc)} +${LPN.code(cc)}</option>`).join('');
    const hint = document.createElement('p'); hint.className = 'tel-h'; hint.setAttribute('aria-live', 'polite');
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(sel); wrap.appendChild(inp); wrap.after(hint);
    inp.placeholder = '06 12 34 56 78';
    let touched = false;
    const parse = () => { const v = inp.value.trim(); if (!v) return null; return LPN.parse(v.replace(/^00/, '+'), sel.value); };
    function check(show) {
      const p = parse(), v = inp.value.trim();
      if (p && p.country && p.country !== sel.value && [...sel.options].some(o => o.value === p.country)) sel.value = p.country;
      const ok = !!(p && p.isValid());
      wrap.classList.toggle('ok', ok); 
      const bad = !ok && v && (show || touched);
      wrap.classList.toggle('bad', !!bad); inp.classList.toggle('err', !!bad);
      hint.className = 'tel-h' + (ok ? ' ok' : bad ? ' bad' : '');
      hint.textContent = ok ? '✓ ' + p.formatInternational() : bad ? 'Número incorrecto: compruebe las cifras y el país.' : '';
      return ok;
    }
    inp.addEventListener('input', () => check(false));
    inp.addEventListener('blur', () => { touched = true; check(true); });
    sel.addEventListener('change', () => check(true));
    if (inp.value) check(true);
    return { valid: () => check(true), e164: () => { const p = parse(); return p && p.isValid() ? p.number : ''; }, pretty: () => { const p = parse(); return p && p.isValid() ? p.formatInternational() : inp.value.trim(); }, focus: () => inp.focus() };
  };
})();
