/* Zadero: site-eigen gedrag bovenop motion.js.
   Rooster (vandaag, voorbij, filters), volgende les in de hero, abonnementskiezer,
   chatwidget, Mijn proefles in het menu, de Carré-film. Alles fail-open. */
(function () {
  'use strict';
  var Z = window.ZADERO;
  var en = document.documentElement.lang === 'en';
  var nu = new Date();
  var vandaag = nu.getDay();
  var nuMin = nu.getHours() * 60 + nu.getMinutes();
  function min(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function euro(n) { return '€ ' + n.toFixed(2).replace('.', en ? '.' : ','); }

  /* ---------- rooster ---------- */
  document.querySelectorAll('[data-dag]').forEach(function (dag) {
    if (+dag.dataset.dag !== vandaag) return;
    dag.classList.add('vandaag');
    var label = dag.querySelector('[data-vandaag]');
    if (label) label.hidden = false;
    dag.querySelectorAll('[data-blok]').forEach(function (b) {
      var begin = min(b.dataset.begin), eind = min(b.dataset.eind);
      if (nuMin >= eind) b.classList.add('voorbij');
      else if (nuMin >= begin) b.insertAdjacentHTML('beforeend', '<span class="nu">' + (en ? 'Now on' : 'Nu bezig') + '</span>');
    });
  });
  var week = document.querySelector('[data-week]');
  if (week && window.matchMedia('(max-width: 860px)').matches) {
    var vd = week.querySelector('.vandaag');
    if (vd) week.scrollLeft = vd.getBoundingClientRect().left - week.getBoundingClientRect().left - 20;
  }
  var filters = document.querySelectorAll('[data-filter]');
  filters.forEach(function (knop) {
    knop.addEventListener('click', function () {
      var f = knop.dataset.filter;
      filters.forEach(function (k) { k.setAttribute('aria-pressed', String(k === knop)); });
      document.querySelectorAll('[data-dag]').forEach(function (dag) {
        var zichtbaar = 0;
        dag.querySelectorAll('[data-blok]').forEach(function (b) {
          var toon = f === 'alle' || b.dataset.soort === f;
          b.hidden = !toon;
          if (toon) zichtbaar++;
        });
        var leeg = dag.querySelector('[data-filterleeg]');
        var heeftBlokken = dag.querySelector('[data-blok]');
        if (heeftBlokken && !zichtbaar && !leeg) {
          dag.insertAdjacentHTML('beforeend', '<p class="dag-leeg" data-filterleeg>Geen les in deze selectie.</p>');
        } else if (leeg && zichtbaar) leeg.remove();
      });
    });
  });

  /* ---------- volgende les in de hero ---------- */
  var chip = document.querySelector('[data-volgende]');
  if (chip && Z) {
    var gevonden = null;
    for (var i = 0; i < 8 && !gevonden; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      if (Z.feestdagen.indexOf(iso(d)) > -1) continue;
      var lessen = Z.rooster.filter(function (r) { return r[0] === d.getDay(); }).sort(function (a, b) { return min(a[1]) - min(b[1]); });
      for (var j = 0; j < lessen.length; j++) {
        if (i === 0 && min(lessen[j][1]) <= nuMin) continue;
        gevonden = { r: lessen[j], dag: i, datum: d }; break;
      }
    }
    if (gevonden) {
      var dagen = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
      var wanneer = gevonden.dag === 0 ? (en ? 'today' : 'vandaag') : gevonden.dag === 1 ? (en ? 'tomorrow' : 'morgen') : (en ? 'on ' : '') + dagen[gevonden.datum.getDay()];
      chip.querySelector('[data-volgende-tekst]').textContent = (en ? 'Next class: ' : 'Volgende les: ') + Z.lesnaam[gevonden.r[3]] + ', ' + wanneer + ' ' + gevonden.r[1].replace(':', '.');
      chip.setAttribute('href', chip.getAttribute('href').replace('rooster.html', 'proefles.html?les=' + gevonden.r[3]));
      chip.hidden = false;
    }
  }

  /* ---------- abonnementskiezer ---------- */
  document.querySelectorAll('[data-kiezer]').forEach(function (kiezer) {
    var uit = kiezer.querySelector('[data-kiezer-uit]');
    var sectie = kiezer.parentElement;
    var knoppen = kiezer.querySelectorAll('[data-x]');
    function kies(x) {
      var p = Z.prijzen.volwassen.filter(function (q) { return q.x === x; })[0];
      if (!p) return;
      var perLes = p.p / (x * 52 / 12);
      knoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(+k.dataset.x === x)); });
      uit.innerHTML = p.naam + ': <b>' + euro(p.p) + '</b> ' + (en ? 'a month, about ' : 'per maand, ongeveer ') + euro(perLes) + (en ? ' per class (single class € 15)' : ' per les (losse les € 15)');
      sectie.querySelectorAll('[data-pakketten="volwassen"] [data-pakket]').forEach(function (k) { k.classList.toggle('past', +k.dataset.pakket === x); });
    }
    knoppen.forEach(function (k) { k.addEventListener('click', function () { kies(+k.dataset.x); }); });
    if (Z) kies(2);
  });

  /* ---------- chatwidget ---------- */
  var chat = document.querySelector('[data-chat]');
  if (chat) {
    var knop = chat.querySelector('[data-chatknop]');
    var kaart = chat.querySelector('.chat-kaart');
    function zet(open) {
      kaart.hidden = !open;
      chat.classList.toggle('open', open);
      knop.setAttribute('aria-expanded', String(open));
      knop.setAttribute('aria-label', open ? (en ? 'Close chat' : 'Chat sluiten') : (en ? 'Open chat' : 'Chat openen'));
    }
    knop.addEventListener('click', function () { zet(kaart.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kaart.hidden) { zet(false); knop.focus(); } });
    document.addEventListener('click', function (e) { if (!kaart.hidden && !chat.contains(e.target)) zet(false); });
  }

  /* ---------- menu sluiten ---------- */
  var sluit = document.querySelector('[data-menusluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () { menuknop.click(); menuknop.focus(); });

  /* ---------- Mijn proefles ---------- */
  try {
    var opgeslagen = JSON.parse(localStorage.getItem('zadero-proefles') || 'null');
    if (opgeslagen && new Date(opgeslagen.start) > nu) {
      document.querySelectorAll('[data-mijn]').forEach(function (a) { a.hidden = false; });
    }
  } catch (e) { /* geen opslag: dan geen menu-item */ }

  /* ---------- Carré-film: speelt alleen in beeld ---------- */
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var films = document.querySelectorAll('[data-film]');
  if (films.length && !kalm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.35 });
    films.forEach(function (v) { io.observe(v); });
  }
})();
