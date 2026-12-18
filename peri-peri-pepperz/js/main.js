/* Peri Peri Pepperz: site-eigen laag bovenop motion.js.
   Live openstatus: elke dag 15.30-02.00, dinsdag gesloten (de nacht van
   dinsdag op woensdag begint dus pas woensdag 15.30). Over middernacht heen:
   tussen 00.00 en 02.00 telt de openingsdag van gisteren. Zonder JavaScript
   blijft de vaste tekst met de openingstijden staan (fail-open). */
(function () {
  'use strict';

  var EN = (document.documentElement.lang || 'nl').indexOf('en') === 0;
  var T = EN ? {
    openTot: 'Open now, until 2:00 at night',
    vanmiddag: 'Opening today at 15:30',
    dichtVandaag: 'Closed today, ',
    dichtNu: 'Closed now, ',
    weerOpen: ' open again at 15:30',
    morgen: 'tomorrow',
    dagen: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  } : {
    openTot: 'Nu geopend, tot 02.00 uur',
    vanmiddag: 'Vanmiddag geopend vanaf 15.30 uur',
    dichtVandaag: 'Vandaag gesloten, ',
    dichtNu: 'Nu gesloten, ',
    weerOpen: ' weer open om 15.30 uur',
    morgen: 'morgen',
    dagen: ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'],
  };

  function openDag(d) { return d !== 2; } /* dinsdag dicht */

  document.querySelectorAll('[data-open-status]').forEach(function (el) {
    var nu = new Date();
    var dag = nu.getDay();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var tekst, kleur;
    var nachtVanGisteren = uur < 2 && openDag((dag + 6) % 7);
    if (nachtVanGisteren || (openDag(dag) && uur >= 15.5)) {
      tekst = T.openTot; kleur = 'var(--groen)';
    } else if (openDag(dag) && uur >= 2 && uur < 15.5) {
      tekst = T.vanmiddag; kleur = 'var(--groen)';
    } else {
      var d = new Date(nu); d.setDate(d.getDate() + 1);
      while (!openDag(d.getDay())) d.setDate(d.getDate() + 1);
      var morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1);
      var wanneer = d.toDateString() === morgen.toDateString() ? T.morgen : T.dagen[d.getDay()];
      tekst = (dag === 2 && uur >= 2 ? T.dichtVandaag : T.dichtNu) + wanneer + T.weerOpen;
      kleur = 'var(--rood-status)';
    }
    el.innerHTML = '<span class="stip" aria-hidden="true" style="background:' + kleur + '"></span> ' + tekst;
  });
})();

/* Sticky kop-balk krijgt een schaduw zodra de pagina scrolt */
(function () {
  'use strict';
  var balk = document.querySelector('[data-balk]');
  if (!balk) return;
  function toets() { balk.classList.toggle('zweeft', window.scrollY > 8); }
  window.addEventListener('scroll', toets, { passive: true });
  toets();
})();

/* Het mobiele menu wordt door motion.js afgehandeld (open/dicht, aria-expanded,
   Escape), maar die bindt alleen de eerste [data-menuknop]. De sluitknop in het
   overlay stuurt daarom de eerste knop aan; verder niets dubbel aansluiten. */
(function () {
  'use strict';
  var knoppen = document.querySelectorAll('[data-menuknop]');
  for (var i = 1; i < knoppen.length; i++) {
    knoppen[i].addEventListener('click', function () { knoppen[0].click(); });
  }
})();

/* Footer-kolommen: open in de HTML (fail-open); op mobiel klappen ze dicht */
(function () {
  'use strict';
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('footer .voet-vouw').forEach(function (d) { d.open = false; });
  }
})();

/* Contactformulier: versturen naar de Mettafel-backend */
(function () {
  'use strict';
  var f = document.querySelector('[data-contactformulier]');
  if (!f) return;
  var EN = (document.documentElement.lang || 'nl').indexOf('en') === 0;
  f.addEventListener('submit', async function (e) {
    e.preventDefault();
    var fout = f.querySelector('[data-formulier-fout]');
    var klaar = f.querySelector('[data-formulier-klaar]');
    var knop = f.querySelector('button[type="submit"]');
    fout.hidden = true;
    if (!f.naam.value.trim() || !f.bericht.value.trim()) {
      fout.textContent = EN ? 'Please fill in your name and your message.' : 'Vul je naam en je bericht in, dan kunnen we iets voor je doen.';
      fout.hidden = false; return;
    }
    knop.disabled = true;
    try {
      var r = await fetch('/api/aanvraag', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim(),
          email: f.email.value.trim(), bericht: f.bericht.value.trim(),
        }),
      });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || '?');
      f.querySelectorAll('.veld, button[type="submit"]').forEach(function (el) { el.hidden = true; });
      klaar.hidden = false;
    } catch (err) {
      fout.textContent = (EN ? 'Sending failed (' : 'Versturen lukte niet (') + err.message + (EN ? '). Please try again or email Info@periperipepperz.nl.' : '). Probeer het opnieuw of mail Info@periperipepperz.nl.');
      fout.hidden = false; knop.disabled = false;
    }
  });
})();

/* Koppen op vaste regels ([data-kop-vast] met .kopregel-kinderen): meet elke
   regel met canvas en schaal de lettergrootte zodat de breedste regel in de
   kolom past, nooit groter dan de CSS-maat. Zonder JavaScript geldt de
   CSS-maat, die al op de breedte meeschaalt. */
(function () {
  'use strict';
  var koppen = [].slice.call(document.querySelectorAll('[data-kop-vast]'));
  if (!koppen.length) return;
  var ctx = document.createElement('canvas').getContext('2d');
  function zet() {
    koppen.forEach(function (k) {
      var regels = k.querySelectorAll('.kopregel');
      if (!regels.length) return;
      k.style.fontSize = '';
      var s = getComputedStyle(k);
      var maat = parseFloat(s.fontSize);
      var lsEm = (parseFloat(s.letterSpacing) || 0) / maat;
      ctx.font = s.fontStyle + ' ' + s.fontWeight + ' 100px ' + s.fontFamily;
      var breedste = 0;
      regels.forEach(function (r) {
        var tekst = r.textContent;
        if (s.textTransform === 'uppercase') tekst = tekst.toUpperCase();
        var w = ctx.measureText(tekst).width + tekst.length * lsEm * 100;
        if (w > breedste) breedste = w;
      });
      var ruimte = k.clientWidth;
      if (!breedste || !ruimte) return;
      var past = ruimte / (breedste / 100) * 0.985;
      if (past < maat) k.style.fontSize = past.toFixed(1) + 'px';
    });
  }
  var klaar = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  klaar.then(zet);
  zet();
  var wacht;
  window.addEventListener('resize', function () { clearTimeout(wacht); wacht = setTimeout(zet, 120); });
})();
