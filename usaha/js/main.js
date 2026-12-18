/* Usaha: site-eigen interactie bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var muis = window.matchMedia('(pointer: fine)').matches;
  /* Engelse homepage (en/index.html): live teksten in het Engels */
  var EN = document.documentElement.lang === 'en';

  /* ---------- H1-regels stempelen na elkaar in ---------- */
  document.querySelectorAll('.hero h1 .regel').forEach(function (r, i) { r.style.setProperty('--d', (0.25 + i * 0.16) + 's'); });

  /* ---------- Rondeklok: elke sectie [data-ronde] is een ronde van 3:00.
     De klok telt af terwijl je door die sectie scrolt; bij een nieuwe
     ronde tikt de bel. Alleen decor: zonder JS is er niets aan de hand. */
  var klok = document.querySelector('[data-rondeklok]');
  var rondes = [].slice.call(document.querySelectorAll('[data-ronde]'));
  var heroKaart = document.querySelector('[data-hero-klok]');
  if (klok && rondes.length) {
    var elRonde = klok.querySelector('[data-r]'), elTijd = klok.querySelector('[data-t]'), elNaam = klok.querySelector('[data-n]');
    var huidig = -1, bezig = false;
    var tijd = function (p) { var s = Math.max(0, Math.round(180 * (1 - p))); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
    var stand = function () {
      bezig = false;
      var vh = window.innerHeight, actief = -1, p = 0;
      rondes.forEach(function (sec, i) {
        var r = sec.getBoundingClientRect();
        if (r.top < vh * 0.5 && r.bottom > vh * 0.5) { actief = i; p = Math.min(1, Math.max(0, (vh * 0.5 - r.top) / r.height)); }
      });
      klok.classList.toggle('aan', actief > 0);
      if (actief < 0) return;
      if (actief !== huidig) {
        huidig = actief;
        elRonde.textContent = (EN ? 'Round ' : 'Ronde ') + (actief + 1);
        elNaam.textContent = rondes[actief].getAttribute('data-ronde');
        if (!kalm) { klok.classList.remove('ding'); void klok.offsetWidth; klok.classList.add('ding'); }
      }
      elTijd.textContent = tijd(p);
    };
    window.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(stand); } }, { passive: true });
    window.addEventListener('resize', stand, { passive: true });
    stand();
  }
  /* de klok in de hero loopt echt: een ronde van 3:00 die rustig aftelt */
  if (heroKaart && !kalm) {
    var t0 = Date.now(), elT = heroKaart.querySelector('[data-t]'), balkje = heroKaart.querySelector('.balkje');
    setInterval(function () {
      var s = 180 - Math.floor(((Date.now() - t0) / 1000) % 180);
      if (s === 180) s = 180;
      elT.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
      balkje.style.setProperty('--p', ((180 - s) / 180).toFixed(3));
    }, 1000);
  }

  /* ---------- Rooster: vandaag uitlichten ---------- */
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var vandaag = dagen[new Date().getDay()];
  document.querySelectorAll('[data-dag="' + vandaag + '"]').forEach(function (d) { d.classList.add('vandaag'); });

  /* ---------- Live chip: wanneer is de volgende les? ----------
     Zonder JavaScript staat er de vaste regel "Les op ma t/m do en za". */
  var chip = document.querySelector('[data-les-chip]');
  if (chip) {
    var les = { 1: [19 * 60, 20 * 60 + 15], 2: [19 * 60], 3: [19 * 60, 20 * 60 + 15], 4: [19 * 60], 6: [9 * 60 + 30] };
    var nu = new Date(), min = nu.getHours() * 60 + nu.getMinutes(), d = nu.getDay();
    var fmt = function (m) { return (EN ? ('0' + Math.floor(m / 60)).slice(-2) + ':' : Math.floor(m / 60) + '.') + ('0' + (m % 60)).slice(-2); };
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var tekst = '';
    var vandaagLes = (les[d] || []).filter(function (m) { return m > min - 5; });
    if (vandaagLes.length) tekst = EN ? (d === 6 ? 'This morning' : 'Tonight') + ': class at ' + fmt(vandaagLes[0]) : (d === 6 ? 'Vanochtend' : 'Vanavond') + ' les om ' + fmt(vandaagLes[0]) + ' uur';
    else {
      for (var i = 1; i < 8; i++) { var dd = (d + i) % 7; if (les[dd]) { tekst = EN ? (i === 1 ? 'Tomorrow' : DAYS[dd]) + ': class at ' + fmt(les[dd][0]) : (i === 1 ? 'Morgen' : dagen[dd].charAt(0).toUpperCase() + dagen[dd].slice(1)) + ' les om ' + fmt(les[dd][0]) + ' uur'; break; } }
    }
    if (tekst) chip.lastChild.textContent = ' ' + tekst;
  }

  /* ---------- Reel speelt alleen als hij in beeld is ---------- */
  var reel = document.querySelector('[data-reel]');
  if (reel && 'IntersectionObserver' in window && !kalm) {
    new IntersectionObserver(function (items) {
      items.forEach(function (it) { if (it.isIntersecting) { var p = reel.play(); if (p && p.catch) p.catch(function () {}); } else reel.pause(); });
    }, { threshold: 0.25 }).observe(reel);
  }

  /* ---------- Carrousel-pijlen ---------- */
  document.querySelectorAll('[data-pijlen]').forEach(function (rij) {
    var doel = document.getElementById(rij.dataset.pijlen);
    if (!doel) return;
    rij.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var stap = doel.firstElementChild ? doel.firstElementChild.getBoundingClientRect().width + 16 : 300;
        doel.scrollBy({ left: b.dataset.richting === 'terug' ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

})();
