/* Hakiki Döner: site-eigen laag bovenop motion.js. Powered by Mettafel.
   1. Live openstatus (ma t/m do en za 10-20, vr 10-21, zo 12-20)
   2. Stempellijn onder de sticky header (scroll-voortgang)
   3. Sluitknop mobiel menu + actiebalk-ruimte in de footer
   4. Vandaag uitlichten in de openingstijden-tabel
   5. Pijlknoppen voor de review-carrousel op mobiel
   Alles fail-open: zonder JavaScript staat er een complete site. */
(function () {
  'use strict';

  /* ---------- 1. live openstatus ---------- */
  var els = document.querySelectorAll('[data-open-status]');
  if (els.length) {
    var nu = new Date();
    var dag = nu.getDay(); /* 0 = zondag */
    var uur = nu.getHours() + nu.getMinutes() / 60;
    function tijden(d) {
      if (d === 0) return { van: 12, tot: 20, totTekst: '20.00' };
      if (d === 5) return { van: 10, tot: 21, totTekst: '21.00' };
      return { van: 10, tot: 20, totTekst: '20.00' };
    }
    var t = tijden(dag);
    var tekst, dicht = false;
    if (uur >= t.van && uur < t.tot) {
      tekst = 'Nu geopend, tot ' + t.totTekst + ' uur';
    } else if (uur < t.van) {
      tekst = 'Vandaag open vanaf ' + (t.van === 12 ? '12.00' : '10.00') + ' uur';
    } else {
      var morgen = tijden((dag + 1) % 7);
      tekst = 'Nu gesloten, morgen weer open vanaf ' + (morgen.van === 12 ? '12.00' : '10.00') + ' uur';
      dicht = true;
    }
    els.forEach(function (el) {
      var stip = el.querySelector('.stip');
      if (stip) stip.classList.toggle('dicht', dicht);
      /* alleen de tekst na de stip vervangen */
      var knoop = el.lastChild;
      while (knoop && knoop.nodeType !== 3) knoop = knoop.previousSibling;
      if (knoop) knoop.textContent = ' ' + tekst;
      else el.appendChild(document.createTextNode(' ' + tekst));
    });
  }

  /* ---------- 2. stempellijn onder de header ---------- */
  var kop = document.querySelector('.kop');
  var lijn = document.querySelector('.stempellijn');
  if (kop && lijn) {
    var zet = function () {
      lijn.style.setProperty('--kop-hoogte', kop.getBoundingClientRect().bottom + 'px');
      lijn.style.top = 'var(--kop-hoogte)';
    };
    window.addEventListener('scroll', zet, { passive: true });
    window.addEventListener('resize', zet);
    zet();
  }

  /* ---------- 3. sluitknop mobiel menu + footer-ruimte ---------- */
  var sluit = document.querySelector('[data-menu-sluit]');
  var knop = document.querySelector('[data-menuknop]');
  var menu = document.querySelector('[data-menu]');
  if (sluit && knop && menu) {
    sluit.addEventListener('click', function () {
      knop.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      document.body.classList.remove('menu-open');
      document.body.style.overflow = '';
    });
  }
  if (document.querySelector('[data-mobielcta]')) document.body.classList.add('heeft-actiebalk');

  /* ---------- 4. vandaag in de tijdentabel ---------- */
  var tabel = document.querySelector('[data-tijden-tabel]');
  if (tabel) {
    var d = new Date().getDay();
    var sleutel = (d >= 1 && d <= 4) ? '1' : String(d);
    var rij = tabel.querySelector('[data-dag="' + sleutel + '"]');
    if (rij) rij.classList.add('vandaag');
  }

  /* ---------- 5. carrousel-pijlen (mobiel) ---------- */
  document.querySelectorAll('[data-carrousel-pijlen]').forEach(function (wrap) {
    var doel = document.getElementById(wrap.getAttribute('data-carrousel-pijlen'));
    if (!doel) return;
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-richting]');
      if (!b) return;
      doel.scrollBy({ left: Number(b.dataset.richting) * doel.clientWidth * .8, behavior: 'smooth' });
    });
  });

  /* ---------- jaartal ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
