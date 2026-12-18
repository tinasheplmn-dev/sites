/* Il Brigantino: site-eigen laag bovenop motion.js.
   Het signatuur-effect: de warme lichtgloed in de hero die de muis volgt.
   Zonder muis (telefoon) zwerft de gloed langzaam over het beeld.
   Fail-open: valt dit script weg, dan staat er gewoon een hero met foto,
   want de gloedlaag heeft een vaste beginpositie in de CSS. */
/* Live openstatus: wo t/m zo 17.00-22.00, tweetalig. Zonder JavaScript
   blijft de vaste tekst met de openingstijden staan. */
(function () {
  'use strict';
  var els = document.querySelectorAll('[data-open-status]');
  if (!els.length) return;
  var EN = document.documentElement.lang === 'en';
  var nu = new Date();
  var dag = nu.getDay();
  var open = dag === 0 || dag >= 3;   /* zo, wo, do, vr, za */
  var uur = nu.getHours() + nu.getMinutes() / 60;
  var tekst, kleur;
  if (open && uur >= 17 && uur < 22) {
    tekst = EN ? 'Open now, until 22.00' : 'Nu geopend, tot 22.00 uur'; kleur = '#7fc98a';
  } else if (open && uur < 17) {
    tekst = EN ? 'Open tonight from 17.00' : 'Vanavond geopend vanaf 17.00 uur'; kleur = '#7fc98a';
  } else {
    var DAGEN = EN ? ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
                   : ['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
    var d = new Date(nu); d.setDate(d.getDate() + 1);
    while (!(d.getDay() === 0 || d.getDay() >= 3)) d.setDate(d.getDate() + 1);
    var morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1);
    var wanneer = d.toDateString() === morgen.toDateString() ? (EN ? 'tomorrow' : 'morgen') : DAGEN[d.getDay()];
    tekst = EN ? 'Closed today, open again ' + wanneer : 'Vandaag gesloten, ' + wanneer + ' weer open';
    kleur = '#e08a80';
  }
  var html = '<span class="stip" aria-hidden="true" style="background:' + kleur + '"></span> ' + tekst;
  els.forEach(function (el) { el.innerHTML = html; });
})();

(function () {
  'use strict';

  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var muis = window.matchMedia('(pointer: fine)').matches;
  var hero = document.querySelector('[data-gloed]');
  if (!hero || kalm) return;

  var dx = 62, dy = 55;      /* doel, in procenten */
  var x = dx, y = dy, raf = null;

  function loop() {
    x += (dx - x) * 0.07;
    y += (dy - y) * 0.07;
    hero.style.setProperty('--gloed-x', x.toFixed(2) + '%');
    hero.style.setProperty('--gloed-y', y.toFixed(2) + '%');
    if (Math.abs(dx - x) > 0.05 || Math.abs(dy - y) > 0.05) raf = requestAnimationFrame(loop);
    else raf = null;
  }
  function tik() { if (!raf) raf = requestAnimationFrame(loop); }

  if (muis) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      dx = ((e.clientX - r.left) / r.width) * 100;
      dy = ((e.clientY - r.top) / r.height) * 100;
      tik();
    });
    hero.addEventListener('pointerleave', function () { dx = 62; dy = 55; tik(); });
  } else {
    /* zonder muis: de gloed zwerft rustig, als kaarslicht */
    var t = 0;
    setInterval(function () {
      t += 0.016;
      dx = 50 + 26 * Math.sin(t * 0.6);
      dy = 48 + 14 * Math.cos(t * 0.45);
      tik();
    }, 40);
  }
})();

/* Footer-kolommen: open in de HTML (fail-open); op mobiel klappen ze dicht */
(function () {
  'use strict';
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('footer .voet-vouw').forEach(function (d) { d.open = false; });
  }
})();
