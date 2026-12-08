/* Jos Beeres: site-eigen interacties bovenop motion.js.
   - zoekvak in de header
   - het zegel draait mee met --scroll (motion.js zet die), de flessenrij reageert op de muis (data-parallax)
   - openstatus van de winkel in Noordbroek
   - contactformulier */
(function () {
  'use strict';
  var prefix = document.body.dataset.prefix || '';

  /* ---- zoeken ---- */
  var zoekknop = document.querySelector('[data-zoekknop]'), zoekvak = document.querySelector('[data-zoekvak]');
  if (zoekknop && zoekvak) {
    zoekknop.addEventListener('click', function () {
      var open = zoekvak.classList.toggle('open');
      zoekknop.setAttribute('aria-expanded', String(open));
      if (open) setTimeout(function () { zoekvak.querySelector('input').focus(); }, 200);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { zoekvak.classList.remove('open'); zoekknop.setAttribute('aria-expanded', 'false'); } });
  }

  /* ---- openstatus winkel Noordbroek: ma t/m za 08.30-18.00, zo 10.00-17.00 ---- */
  var chip = document.querySelector('[data-openstatus]');
  if (chip) {
    var nu = new Date(); var dag = nu.getDay(); var min = nu.getHours() * 60 + nu.getMinutes();
    var open = dag === 0 ? [600, 1020] : [510, 1080];
    var tekst = chip.querySelector('span:last-child'), stip = chip.querySelector('.stip');
    var tijd = function (m) { return (Math.floor(m / 60)) + '.' + String(m % 60).padStart(2, '0'); };
    if (min >= open[0] && min < open[1]) tekst.textContent = 'Winkel Noordbroek nu open, tot ' + tijd(open[1]) + ' uur';
    else if (min < open[0]) tekst.textContent = 'Winkel Noordbroek opent vandaag om ' + tijd(open[0]) + ' uur';
    else { var morgen = (dag + 1) % 7; tekst.textContent = 'Winkel Noordbroek morgen open vanaf ' + tijd(morgen === 0 ? 600 : 510) + ' uur'; stip.classList.add('dicht'); }
  }

  /* ---- contactformulier ---- */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var bevestiging = document.querySelector('[data-bevestiging]');
    var zetFout = function (veld, tekst) {
      var wrap = veld.closest('.veld'); if (!wrap) return;
      wrap.classList.toggle('ongeldig', !!tekst);
      var f = wrap.querySelector('.fout'); if (!f) { f = document.createElement('div'); f.className = 'fout'; wrap.appendChild(f); }
      f.textContent = tekst || ''; f.hidden = !tekst;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true; var naam = form.elements.naam, mail = form.elements.email, bericht = form.elements.bericht;
      if (!naam.value.trim()) { zetFout(naam, 'Vul uw naam in.'); ok = false; } else zetFout(naam, '');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value.trim())) { zetFout(mail, 'Vul een geldig e-mailadres in.'); ok = false; } else zetFout(mail, '');
      if (!bericht.value.trim()) { zetFout(bericht, 'Beschrijf kort waar het over gaat.'); ok = false; } else zetFout(bericht, '');
      if (!ok) return;
      var knop = form.querySelector('button[type="submit"]'); var label = knop.textContent; knop.disabled = true; knop.textContent = 'Versturen...';
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      fetch(prefix + 'api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.fout || 'mislukt');
          form.hidden = true;
          if (bevestiging) { bevestiging.hidden = false; var nr = bevestiging.querySelector('[data-nummer]'); if (nr) nr.textContent = j.id; var vn = bevestiging.querySelector('[data-voornaam]'); if (vn) vn.textContent = naam.value.trim().split(' ')[0]; bevestiging.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        })
        .catch(function () { knop.disabled = false; knop.textContent = label; var f = form.querySelector('[data-formfout]'); if (f) f.hidden = false; });
    });
  }
})();
