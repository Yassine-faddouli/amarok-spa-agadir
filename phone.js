/* Amarok — phone field: country + number, checked with libphonenumber (lpn.js) */
(function () {
  const C = [['MA', 'Maroc'], ['FR', 'France'], ['ES', 'Espagne'], ['BE', 'Belgique'], ['NL', 'Pays-Bas'], ['DE', 'Allemagne'], ['IT', 'Italie'], ['GB', 'Royaume-Uni'], ['CH', 'Suisse'], ['PT', 'Portugal'], ['IE', 'Irlande'], ['SE', 'Suède'], ['CA', 'Canada'], ['US', 'États-Unis'], ['DZ', 'Algérie'], ['TN', 'Tunisie'], ['SN', 'Sénégal'], ['CI', 'Côte d’Ivoire'], ['AE', 'Émirats arabes unis'], ['SA', 'Arabie saoudite'], ['QA', 'Qatar']];
  const flag = cc => cc.replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
  window.AmkPhone = function (inp) {
    if (!inp || !window.LPN) return null;
    const wrap = document.createElement('div'); wrap.className = 'tel';
    const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Indicatif du pays');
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
      hint.textContent = ok ? '✓ ' + p.formatInternational() : bad ? 'Numéro incorrect\u00a0: vérifiez les chiffres et le pays.' : '';
      return ok;
    }
    inp.addEventListener('input', () => check(false));
    inp.addEventListener('blur', () => { touched = true; check(true); });
    sel.addEventListener('change', () => check(true));
    if (inp.value) check(true);
    return { valid: () => check(true), e164: () => { const p = parse(); return p && p.isValid() ? p.number : ''; }, pretty: () => { const p = parse(); return p && p.isValid() ? p.formatInternational() : inp.value.trim(); }, focus: () => inp.focus() };
  };
})();
