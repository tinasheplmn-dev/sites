/* home.js: homepage-eigen beweging (v3).
   - bon-vergelijking in de hero ([data-hero-bon]): lus van printen en verschil
   - product-tour: welke stap in beeld staat bepaalt welke dia op het podium staat
   Alles fail-open: zonder JavaScript staan de bonnen vol en de eerste dia. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Bon-vergelijking in de hero ----------
     CSS regelt de gefaseerde opkomst (transition-delay per --n) zodra
     .speelt staat. Hier: starten zodra de hero zichtbaar is, elke 10,5 s
     opnieuw (even alles weg, dan opnieuw printen), pauze buiten beeld. */
  var bon = document.querySelector('[data-hero-bon]');
  if (bon) {
    if (kalm) { bon.classList.add('speelt'); }
    else {
      var timer = null, zichtbaar = false;
      function speel() {
        bon.classList.remove('speelt');
        void bon.offsetWidth;
        bon.classList.add('speelt');
      }
      function start() { if (timer) return; speel(); timer = setInterval(function () { if (!document.hidden) speel(); }, 10500); }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { es.forEach(function (e) { zichtbaar = e.isIntersecting; if (zichtbaar) start(); else stop(); }); }, { threshold: .25 }).observe(bon);
      } else { start(); }
    }
  }

  /* ---------- Product-tour ----------
     Desktop: accordeon; klik op een stap toont de bijbehorende dia, en
     zonder klik lopen de stappen vanzelf door zolang de sectie in beeld is.
     Mobiel (max 860 px): de stappen zijn een carrousel met scroll-snap; de
     stap in het midden bepaalt de dia, pijlen en punten scrollen. */
  var tour = document.querySelector('[data-tour]');
  if (tour) {
    var stappen = [].slice.call(tour.querySelectorAll('[data-tour-stap]'));
    var knoppen = [].slice.call(tour.querySelectorAll('[data-tour-knop]'));
    var dias = [].slice.call(tour.querySelectorAll('[data-tour-dia]'));
    var punten = [].slice.call(tour.querySelectorAll('[data-tour-punt]'));
    var baan = tour.querySelector('.tour-stappen');
    var mobiel = window.matchMedia('(max-width: 860px)');
    var huidig = -1, tempo = 6500, tourTimer = null, pauzeTot = 0, inBeeld = false;
    function zet(n) {
      if (n === huidig) return;
      huidig = n;
      stappen.forEach(function (s, i) {
        var aan = i === n;
        s.classList.toggle('aan', aan);
        s.classList.remove('loopt');
        if (aan && !mobiel.matches && !kalm) { void s.offsetWidth; s.classList.add('loopt'); }
      });
      knoppen.forEach(function (k, i) { k.setAttribute('aria-expanded', i === n ? 'true' : 'false'); });
      dias.forEach(function (d, i) { d.classList.toggle('aan', i === n); d.setAttribute('aria-hidden', i === n ? 'false' : 'true'); });
      punten.forEach(function (p, i) { p.classList.toggle('aan', i === n); });
    }
    function volgende(richting) { zet((huidig + (richting || 1) + stappen.length) % stappen.length); }
    /* desktop: klik + autoplay */
    knoppen.forEach(function (k, i) {
      k.addEventListener('click', function () { zet(i); pauzeTot = Date.now() + 15000; });
    });
    function tik() { if (document.hidden || !inBeeld || mobiel.matches || Date.now() < pauzeTot) return; volgende(1); }
    if (!kalm) tourTimer = setInterval(tik, tempo);
    tour.style.setProperty('--tour-tempo', tempo + 'ms');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { inBeeld = e.isIntersecting; }); }, { threshold: .35 }).observe(tour);
    } else { inBeeld = true; }
    /* mobiel: carrousel */
    function scrollNaar(n) {
      var s = stappen[n]; if (!s || !baan) return;
      baan.scrollTo({ left: s.offsetLeft - (baan.clientWidth - s.clientWidth) / 2, behavior: kalm ? 'auto' : 'smooth' });
    }
    var prev = tour.querySelector('[data-tour-prev]'), next = tour.querySelector('[data-tour-next]');
    if (prev) prev.addEventListener('click', function () { var n = (huidig - 1 + stappen.length) % stappen.length; zet(n); scrollNaar(n); });
    if (next) next.addEventListener('click', function () { var n = (huidig + 1) % stappen.length; zet(n); scrollNaar(n); });
    if (baan) {
      var raf = null;
      baan.addEventListener('scroll', function () {
        if (!mobiel.matches || raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          var midden = baan.scrollLeft + baan.clientWidth / 2, beste = 0, afstand = Infinity;
          stappen.forEach(function (s, i) { var c = s.offsetLeft + s.clientWidth / 2; var d = Math.abs(c - midden); if (d < afstand) { afstand = d; beste = i; } });
          zet(beste);
        });
      }, { passive: true });
    }
    /* toetsenbord: pijltjes op de stappenbaan */
    if (baan) {
      baan.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var n = (huidig + (e.key === 'ArrowRight' ? 1 : -1) + stappen.length) % stappen.length;
        zet(n); pauzeTot = Date.now() + 15000;
        if (mobiel.matches) scrollNaar(n); else if (knoppen[n]) knoppen[n].focus();
      });
    }
    zet(0);
  }

  /* ---------- Scanveld in de balk zodra de hero voorbij is ---------- */
  var balk = document.querySelector('[data-balk]');
  var hero = document.querySelector('[data-hero]');
  if (balk && hero && document.querySelector('[data-balk-scan]') && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { balk.classList.toggle('na-hero', !e.isIntersecting && e.boundingClientRect.top < 0); }); }, { threshold: 0 }).observe(hero);
  }

})();
