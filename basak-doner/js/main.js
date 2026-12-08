/* Bossche Başak Döner: site-eigen laag bovenop motion.js.
   1. Live openstatus-chip. Openingstijden: elke dag 10.00-20.00, vrijdag
      tot 21.00 (bron: huidige site; eigenaar bevestigt, zie README).
      Fail-open: zonder JavaScript blijft de vaste openingstijdenregel staan.
   2. Mobiel menu (aria-expanded, focus terug op de knop bij sluiten).
   3. Koppen op één regel: meet na het laden van de fonts of de regel echt
      past en schaalt anders terug (vangt tekstvergroting van toestellen op).
   De korenaar-voortgang onder de header draait volledig op --scroll
   uit motion.js en heeft hier geen eigen code nodig. */
(function () {
  'use strict';

  /* ---------- openstatus ---------- */
  function sluitUur(dag) { return dag === 5 ? 21 : 20; }   /* vr tot 21.00 */
  document.querySelectorAll('[data-open-status]').forEach(function (el) {
    var nu = new Date();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var dicht = sluitUur(nu.getDay());
    var tekst, open;
    if (uur >= 10 && uur < dicht) {
      tekst = 'Nu geopend, tot ' + dicht + '.00 uur'; open = true;
    } else if (uur < 10) {
      tekst = 'Vandaag geopend vanaf 10.00 uur'; open = true;
    } else {
      tekst = 'Voor vandaag gesloten, morgen vanaf 10.00 uur'; open = false;
    }
    var stip = el.querySelector('.stip');
    var label = el.querySelector('[data-open-tekst]');
    if (label) label.textContent = tekst;
    if (stip) stip.classList.toggle('dicht', !open);
  });

  /* ---------- mobiel menu ---------- */
  var knop = document.querySelector('[data-menu-knop]');
  var menu = document.getElementById('mobiel-menu');
  if (knop && menu) {
    var sluitKnop = menu.querySelector('[data-menu-sluit]');
    function zet(openen) {
      menu.classList.toggle('open', openen);
      knop.setAttribute('aria-expanded', String(openen));
      document.body.style.overflow = openen ? 'hidden' : '';
      if (openen) { (sluitKnop || menu).focus(); } else { knop.focus(); }
    }
    knop.addEventListener('click', function () { zet(!menu.classList.contains('open')); });
    if (sluitKnop) sluitKnop.addEventListener('click', function () { zet(false); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) zet(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) zet(false);
    });
  }

  /* ---------- koppen op één regel ----------
     De lettergrootte van .kop-een en .kop-regels schaalt in CSS met de
     containerbreedte (--kop-em). Toestellen die tekst vergroten (Android
     "tekstgrootte", Safari "grotere tekst") zetten die som buitenspel en
     laten de regel buiten beeld lopen. Daarom meten we hier na het laden
     van de fonts of elke regel echt past, en schalen anders de kop terug.
     Zonder JavaScript blijft de CSS-berekening gewoon staan. */
  var koppen = [].slice.call(document.querySelectorAll('.kop-een, .kop-regels'));
  function pasKoppen() {
    koppen.forEach(function (kop) {
      kop.style.removeProperty('font-size');
      var regels = kop.classList.contains('kop-regels')
        ? [].slice.call(kop.querySelectorAll('.regel')) : [kop];
      var factor = 1;
      regels.forEach(function (r) {
        if (r.scrollWidth > r.clientWidth + 1) factor = Math.min(factor, r.clientWidth / r.scrollWidth);
      });
      if (factor < 1) {
        kop.style.fontSize = (parseFloat(getComputedStyle(kop).fontSize) * factor * 0.98).toFixed(2) + 'px';
      }
    });
  }
  if (koppen.length) {
    var pasPlan = 0;
    var vraagPas = function () {
      if (pasPlan) return;
      pasPlan = requestAnimationFrame(function () { pasPlan = 0; pasKoppen(); });
    };
    pasKoppen();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pasKoppen);
    window.addEventListener('resize', vraagPas, { passive: true });
    window.addEventListener('orientationchange', vraagPas);
    window.addEventListener('pageshow', vraagPas);
  }
})();
