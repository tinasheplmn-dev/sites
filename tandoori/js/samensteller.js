/* Tandoori: de curry-samensteller op de bestelpagina.
   Drie stappen (basis, stijl, pittigheid) en één knop die de combinatie
   als gewoon gerecht aan het mandje toevoegt (via window.mandVoegToe uit
   bestellen.js). Fail-open: zonder JavaScript staat de volledige uitleg
   van de currygerechten gewoon in de kaart. */
(function () {
  'use strict';

  var wortel = document.getElementById('bestel-samensteller');
  if (!wortel) return;

  var EN = document.documentElement.lang === 'en';
  var PRIJZEN = { vegetarisch: 15.95, kip: 16.95, lam: 18.95, garnalen: 20.95 };
  var basis = 'kip', stijl = 'korma', pittig = 'mild';

  var prijsEl = wortel.querySelector('[data-sam-prijs]');
  var klaarEl = wortel.querySelector('[data-sam-klaar]');

  function euro(n) { return '€ ' + n.toFixed(2).replace('.', ','); }
  function toonPrijs() { prijsEl.textContent = euro(PRIJZEN[basis] || 0); }

  function bindGroep(attr, zet) {
    wortel.querySelectorAll('[' + attr + ']').forEach(function (b) {
      b.addEventListener('click', function () {
        zet(b.getAttribute(attr));
        b.parentElement.querySelectorAll('.slot').forEach(function (s) {
          s.setAttribute('aria-pressed', String(s === b));
        });
        toonPrijs();
        klaarEl.hidden = true;
      });
    });
  }
  bindGroep('data-sam-basis', function (v) { basis = v; });
  bindGroep('data-sam-stijl', function (v) { stijl = v; });
  bindGroep('data-sam-pit', function (v) { pittig = v; });

  wortel.querySelector('[data-sam-voeg]').addEventListener('click', function () {
    var id = 'c-' + stijl + '-' + basis + '-' + pittig;
    var gelukt = typeof window.mandVoegToe === 'function' && window.mandVoegToe(id);
    if (gelukt) {
      klaarEl.hidden = false;
      var k = this;
      k.classList.remove('puls'); void k.offsetWidth; k.classList.add('puls');
    } else {
      klaarEl.textContent = EN
        ? 'Adding failed. Please pick your curry from the list below, or call us on 073 689 56 60.'
        : 'Toevoegen lukte niet. Kies je curry dan hieronder uit de lijst, of bel ons op 073 689 56 60.';
      klaarEl.hidden = false;
    }
  });

  toonPrijs();
})();
