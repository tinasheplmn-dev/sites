(async () => {
  const ref = new URLSearchParams(location.search).get('ref');
  const kop = document.querySelector('[data-kop]'), tekst = document.querySelector('[data-tekst]');
  let p = null;
  for (let i = 0; i < 6 && !p; i++) {
    try { const r = await fetch('/api/shop?status=' + encodeURIComponent(ref)); p = await r.json(); } catch (e) {}
    if (p && p.status === 'open') { p = null; await new Promise(r => setTimeout(r, 1500)); }
  }
  document.querySelector('[data-laden]').hidden = true; document.querySelector('[data-uit]').hidden = false;
  if (!p || p.fout) { kop.textContent = 'Hm.'; tekst.textContent = 'We konden je betaling niet vinden. Heb je betaald, dan staat hij zo in je overzicht. Anders: probeer het nog eens.'; return; }
  if (p.status === 'paid') { kop.textContent = 'Betaald.'; tekst.textContent = (p.kind === 'guest_booking' ? 'Je staat ingeschreven voor de les. ' : `${p.description} staat op je account. `) + 'Log in met je e-mailadres om je rooster te zien; je krijgt een code in je mail.'; }
  else if (p.status === 'open' || p.status === 'pending') { kop.textContent = 'Bijna.'; tekst.textContent = 'Je betaling wordt nog verwerkt. Dat duurt meestal een paar seconden; vernieuw deze pagina zo.'; }
  else { kop.textContent = 'Niet gelukt.'; tekst.textContent = 'De betaling is niet afgerond. Er is niets afgeschreven. Probeer het nog eens in de shop.'; }
})();
