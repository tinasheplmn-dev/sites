/* Hizmet Döner: header, mobiel menu, live openstatus, actiebalk. Fail-open overal. */
(function () {
  'use strict';

  /* header-schaduw */
  var hoofd = document.querySelector('.hoofd');
  var zetVast = function () { if (hoofd) hoofd.classList.toggle('vast', window.scrollY > 24); };
  window.addEventListener('scroll', zetVast, { passive: true });
  zetVast();

  /* mobiel menu */
  var knop = document.querySelector('.menu-knop');
  var menu = document.getElementById('mobiel-menu');
  if (knop && menu) {
    var zet = function (open) {
      menu.classList.toggle('open', open);
      knop.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    knop.addEventListener('click', function () { zet(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') || e.target.closest('.sluit')) zet(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zet(false); });
  }

  /* live openstatus: ma t/m za 07.00-20.00, zondag gesloten */
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function status() {
    var nu = new Date();
    var dag = nu.getDay();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    if (dag !== 0 && uur >= 7 && uur < 20) return { open: true, tekst: 'Nu geopend, tot 20.00 uur' };
    if (dag !== 0 && uur < 7) return { open: false, tekst: 'Vandaag geopend vanaf 07.00 uur' };
    /* dicht: zoek de volgende open dag */
    var d = new Date(nu);
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0);
    var morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1);
    var wanneer = d.toDateString() === morgen.toDateString() ? 'morgen' : DAGEN[d.getDay()];
    return { open: false, tekst: (dag === 0 ? 'Vandaag gesloten, ' : 'Nu gesloten, ') + wanneer + ' weer open om 07.00 uur' };
  }
  document.querySelectorAll('[data-openstatus]').forEach(function (el) {
    var s = status();
    var stip = el.querySelector('.stip');
    var tekst = el.querySelector('[data-openstatus-tekst]');
    if (stip) stip.classList.toggle('dicht', !s.open);
    if (tekst) tekst.textContent = s.tekst;
  });
  /* openingstijden-tabel: vandaag markeren */
  document.querySelectorAll('[data-tijden] li').forEach(function (li, i) {
    /* volgorde in de HTML: ma(1) t/m zo(0) */
    var dag = (i + 1) % 7;
    if (dag === new Date().getDay()) li.classList.add('nu');
  });

  /* mobiele actiebalk: tonen zodra de hero uit beeld is, weg bij de footer */
  var balk = document.querySelector('.actiebalk');
  var hero = document.querySelector('.hero, .paginakop');
  var voet = document.querySelector('footer.voet');
  if (balk) {
    var toon = function () {
      var naHero = !hero || hero.getBoundingClientRect().bottom < 0;
      var bijVoet = voet && voet.getBoundingClientRect().top < window.innerHeight - 40;
      balk.classList.toggle('zichtbaar', naHero && !bijVoet);
    };
    window.addEventListener('scroll', toon, { passive: true });
    window.addEventListener('resize', toon);
    toon();
  }

  /* reviews-carrousel pijlen (mobiel) */
  var rij = document.querySelector('[data-review-rij]');
  document.querySelectorAll('[data-review-pijl]').forEach(function (p) {
    p.addEventListener('click', function () {
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 320;
      rij.scrollBy({ left: p.dataset.reviewPijl === 'terug' ? -stap : stap, behavior: 'smooth' });
    });
  });
})();
