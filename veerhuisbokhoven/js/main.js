/* Het Veerhuis Bokhoven: menu, openstatus, Guestplan, chatwidget, menukaart, zaalkiezer en rekenhulpen.
   Alles fail-open: zonder JavaScript is alle inhoud zichtbaar en werkt elke knop als gewone link. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var en = document.documentElement.lang === 'en';

  /* ---------- Mobiel menu ---------- */
  var menu = $('#mobiel-menu'), knop = $('[data-menuknop]');
  function zetMenu(open) {
    if (!menu || !knop) return;
    menu.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    knop.setAttribute('aria-expanded', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  if (knop) knop.addEventListener('click', function () { zetMenu(true); });
  $$('[data-menusluit]').forEach(function (b) { b.addEventListener('click', function () { zetMenu(false); }); });
  if (menu) $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { zetMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { zetMenu(false); zetWidget(false); } });

  /* ---------- Openstatus (Amsterdamse tijd) ----------
     0 = zondag. [open, dicht, keuken dicht] in minuten. Ma en di gesloten. */
  var ROOSTER = { 0: [690, 1260, 1200], 3: [690, 1260, 1200], 4: [690, 1260, 1200], 5: [690, 1320, 1260], 6: [690, 1320, 1260] };
  var DAG = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function nuInAmsterdam() {
    try {
      var d = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', hour12: false }).formatToParts(new Date());
      var g = {}; d.forEach(function (p) { g[p.type] = p.value; });
      var dagen = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { dag: dagen[g.weekday], min: (+g.hour % 24) * 60 + (+g.minute), datum: (+g.day) + '-' + (+g.month) };
    } catch (e) { var n = new Date(); return { dag: n.getDay(), min: n.getHours() * 60 + n.getMinutes(), datum: n.getDate() + '-' + (n.getMonth() + 1) }; }
  }
  function tijd(m) { return Math.floor(m / 60) + '.' + String(m % 60).padStart(2, '0'); }
  function rooster(dag, datum) {
    var r = ROOSTER[dag]; if (!r) return null;
    r = r.slice();
    if (datum === '24-12' || datum === '31-12') { r[1] = 960; r[2] = 960; }     /* kerstavond en oudjaar vanaf 16.00 dicht */
    return r;
  }
  function status() {
    var nu = nuInAmsterdam(), r = rooster(nu.dag, nu.datum);
    if (r && nu.min >= r[0] && nu.min < r[1]) {
      if (nu.min < r[2]) return { open: true, tekst: en ? 'Open now, kitchen until ' + tijd(r[2]) : 'Nu open, keuken tot ' + tijd(r[2]) + ' uur', kort: en ? 'Open now until ' + tijd(r[1]) : 'Nu open tot ' + tijd(r[1]) + ' uur' };
      return { open: true, tekst: en ? 'Open for drinks until ' + tijd(r[1]) : 'Nu open voor een drankje tot ' + tijd(r[1]) + ' uur', kort: en ? 'Open until ' + tijd(r[1]) : 'Open tot ' + tijd(r[1]) + ' uur' };
    }
    if (r && nu.min < r[0]) return { open: false, tekst: en ? 'Opens today at ' + tijd(r[0]) : 'Vandaag open vanaf ' + tijd(r[0]) + ' uur', kort: en ? 'Opens today at ' + tijd(r[0]) : 'Vandaag open vanaf ' + tijd(r[0]) };
    for (var i = 1; i <= 7; i++) {
      var d = (nu.dag + i) % 7;
      if (ROOSTER[d]) {
        var wanneer = i === 1 ? (en ? 'tomorrow' : 'morgen') : (en ? 'on ' : '') + DAG[d];
        return { open: false, tekst: en ? 'Closed now, open ' + wanneer + ' from ' + tijd(ROOSTER[d][0]) : 'Nu gesloten, ' + wanneer + ' open vanaf ' + tijd(ROOSTER[d][0]) + ' uur', kort: en ? 'Open ' + wanneer + ' from ' + tijd(ROOSTER[d][0]) : wanneer.charAt(0).toUpperCase() + wanneer.slice(1) + ' open vanaf ' + tijd(ROOSTER[d][0]) };
      }
    }
  }
  var s = status();
  if (s) {
    $$('[data-openstatus-tekst]').forEach(function (el) { el.textContent = s.tekst; });
    $$('[data-openstatus-kort]').forEach(function (el) { el.textContent = s.kort; });
    $$('[data-openstatus-stip]').forEach(function (el) { el.classList.toggle('dicht', !s.open); });
  }
  var vandaag = nuInAmsterdam().dag;
  $$('[data-tijden] [data-dag="' + vandaag + '"]').forEach(function (el) { el.classList.add('vandaag'); });

  /* ---------- Guestplan: het bestaande reserveersysteem ----------
     Elke reserveerknop is een echte link (naar reserveren.html). Is de widget van Guestplan
     geladen, dan opent hij die. Het eigen zwevende knopje van Guestplan verbergen we,
     want de site heeft al een reserveerknop in de kop, de actiebalk en de chatwidget. */
  function guestplan() {
    var g = window._gstpln;
    if (g && typeof g.openBookingWidget === 'function') {
      var host = document.getElementById('gstpln-widget-host');
      if (host) host.setAttribute('data-vh-open', '');
      g.openBookingWidget();
      return true;
    }
    return false;
  }
  var verbergFab = function () {
    var host = document.getElementById('gstpln-widget-host');
    if (!host || !host.shadowRoot) return false;
    if (!host.shadowRoot.querySelector('[data-vh]')) {
      var st = document.createElement('style');
      st.setAttribute('data-vh', '');
      st.textContent = '.gp-widget--fab{display:none!important}:host(:not([data-vh-open])) .gp-widget--body{display:none!important}';
      host.shadowRoot.appendChild(st);
    }
    return true;
  };
  if (!verbergFab() && 'MutationObserver' in window) {
    var mo = new MutationObserver(function () { if (verbergFab()) mo.disconnect(); });
    mo.observe(document.body, { childList: true });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-reserveer]');
    if (!r) return;
    if (guestplan()) { e.preventDefault(); zetWidget(false); zetMenu(false); return; }
    /* Zonder Guestplan: op de reserveerpagina zelf de knop laten werken als mail, elders naar de reserveerpagina */
    if (r.hasAttribute('data-reserveer-direct')) return;
  });

  /* ---------- Chatwidget ---------- */
  var widget = $('[data-widget]'), open = $('[data-widget-open]');
  function zetWidget(aan) {
    if (!widget || !open) return;
    widget.classList.toggle('open', aan);
    open.setAttribute('aria-expanded', String(aan));
    if (!aan) toonStart();
  }
  function toonStart() {
    var st = $('[data-widget-start]'), an = $('[data-widget-antwoorden]');
    if (st) st.hidden = false; if (an) an.hidden = true;
  }
  if (open) open.addEventListener('click', function () { zetWidget(!widget.classList.contains('open')); });
  $$('[data-widget-sluit]').forEach(function (b) { b.addEventListener('click', function () { zetWidget(false); open.focus(); }); });
  var vragenKnop = $('[data-widget-vragen]');
  if (vragenKnop) vragenKnop.addEventListener('click', function () {
    $('[data-widget-start]').hidden = true; $('[data-widget-antwoorden]').hidden = false;
    var eerste = $('[data-widget-antwoorden] summary'); if (eerste) eerste.focus();
  });
  var terug = $('[data-widget-terug]');
  if (terug) terug.addEventListener('click', function () { toonStart(); if (vragenKnop) vragenKnop.focus(); });

  /* ---------- Actiebalk (vangnet naast motion.js) ---------- */
  var balk = $('[data-mobielcta]');
  if (balk && !$('[data-hero]')) {
    var toon = function () { balk.classList.toggle('zichtbaar', window.scrollY > window.innerHeight * 0.6); };
    window.addEventListener('scroll', toon, { passive: true }); toon();
  }

  /* ---------- Carrouselpijlen ---------- */
  $$('[data-carrousel-volgende], [data-carrousel-vorige]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = $('[data-carrousel]', b.closest('section')); if (!rij) return;
      var kaart = rij.firstElementChild; var stap = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b.hasAttribute('data-carrousel-volgende') ? stap : -stap, behavior: 'smooth' });
    });
  });

  /* ---------- Menukaart: dichtklappen, zoeken, filter ---------- */
  var cats = $$('.kaart-cat');
  if (cats.length) {
    /* eerste categorie van elke groep open, de rest dicht */
    $$('.kaart-groep').forEach(function (g) { $$('.kaart-cat', g).forEach(function (c, i) { c.open = i === 0; }); });
    var openHash = function () {
      var id = location.hash.slice(1); if (!id) return;
      var doel = document.getElementById(id); if (!doel) return;
      if (doel.classList.contains('kaart-cat')) doel.open = true;
      if (doel.classList.contains('kaart-groep')) { var c = $('.kaart-cat', doel); if (c) c.open = true; }
    };
    openHash(); window.addEventListener('hashchange', openHash);
    var zoek = $('[data-kaart-zoek]'), filter = 'alles', geen = $('[data-geen]');
    var pas = function () {
      var q = (zoek && zoek.value || '').trim().toLowerCase(), actief = q || filter !== 'alles', totaal = 0;
      cats.forEach(function (c) {
        var n = 0;
        $$('.kaart-item', c).forEach(function (it) {
          var ok = (!q || it.dataset.zoek.indexOf(q) > -1) && (filter !== 'vega' || it.hasAttribute('data-vega'));
          it.hidden = !ok; if (ok) n++;
        });
        c.hidden = n === 0;
        if (actief) c.open = n > 0;
        totaal += n;
      });
      $$('.kaart-groep').forEach(function (g) { g.hidden = !$$('.kaart-cat', g).some(function (c) { return !c.hidden; }); });
      if (geen) geen.hidden = totaal > 0;
      if (!actief) $$('.kaart-groep').forEach(function (g) { $$('.kaart-cat', g).forEach(function (c, i) { c.open = i === 0; }); });
    };
    if (zoek) zoek.addEventListener('input', pas);
    $$('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.dataset.filter;
        $$('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        pas();
      });
    });
    /* kaartnav: actieve groep markeren */
    var navLinks = $$('.kaartnav a[href^="#"]');
    if ('IntersectionObserver' in window && navLinks.length) {
      var io = new IntersectionObserver(function (items) {
        items.forEach(function (it) {
          if (it.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('actief', a.getAttribute('href') === '#' + it.target.id); });
        });
      }, { rootMargin: '-30% 0px -60% 0px' });
      $$('.kaart-groep').forEach(function (g) { io.observe(g); });
    }
  }

  /* ---------- Zaalkiezer ---------- */
  var kiezer = $('[data-zaalkiezer]');
  if (kiezer) {
    var gasten = $('[data-gasten]'), gastenUit = $('[data-gasten-uit]'), advies = $('[data-advies]'), soort = 'feest';
    var NAAM = { tuinkamer: 'Tuinkamer', grotezaal: 'Grote zaal', serre: 'Serre', cafe: 'Café' };
    var VOORKEUR = {
      feest: ['tuinkamer', 'grotezaal', 'serre', 'cafe'],
      diner: ['serre', 'tuinkamer', 'grotezaal', 'cafe'],
      borrel: ['serre', 'cafe', 'tuinkamer', 'grotezaal'],
      vergadering: ['tuinkamer', 'grotezaal', 'serre', 'cafe'],
      afscheid: ['grotezaal', 'tuinkamer', 'serre', 'cafe'],
    };
    var WAAROM = {
      tuinkamer: { feest: 'Grote glazen pui en uitzicht op de tuin. Bij mooi weer kun je de tuin erbij gebruiken.', vergadering: 'Met digitale presentatieschermen, boxen en een microfoon.', afscheid: 'Rustig, met uitzicht op de tuin.', diner: 'Knus aan lange tafels, met uitzicht op de tuin.', borrel: 'Met de tuin erbij bij mooi weer.' },
      grotezaal: { feest: 'Hier zijn al veel feesten en jubilea gevierd.', afscheid: 'Volop ruimte voor een waardig afscheid.', vergadering: 'Ruimte voor een grote groep.', diner: 'Ruimte voor een groot diner.', borrel: 'Ruimte voor een grote borrel.' },
      serre: { borrel: 'Zeer geschikt voor een borrel of receptie, met uitzicht op de Maas.', diner: 'Lunch of diner met uitzicht op de Maas.', feest: 'Licht en ruim, met uitzicht op de Maas.', vergadering: 'Licht en ruim.', afscheid: 'Licht, met uitzicht op de Maas.' },
      cafe: { borrel: 'Ouderwetse gezelligheid, met de opkamer voor een besloten borrel.', feest: 'Gezellig voor een klein gezelschap.', diner: 'Gezellig voor een klein gezelschap.', vergadering: 'Voor een klein gezelschap.', afscheid: 'Voor een klein gezelschap.' },
    };
    var zalen = $$('[data-zaal]', kiezer.closest('.kiezer'));
    var werk = function () {
      var n = +gasten.value; gastenUit.textContent = n;
      var past = VOORKEUR[soort].filter(function (id) { var z = zalen.filter(function (x) { return x.dataset.zaal === id; })[0]; return z && n <= +z.dataset.max; });
      zalen.forEach(function (z) { var ok = past.indexOf(z.dataset.zaal) > -1; z.classList.toggle('past', ok); z.classList.toggle('past-niet', !ok); });
      var b = advies.querySelector('b'), p = advies.querySelector('p');
      if (past.length) {
        b.textContent = 'Ons advies: ' + NAAM[past[0]];
        p.textContent = WAAROM[past[0]][soort] + (past.length > 1 ? ' Past ook: ' + past.slice(1).map(function (id) { return NAAM[id]; }).join(', ') + '.' : '');
      } else {
        b.textContent = 'Tuinkamer en Grote zaal samen';
        p.textContent = 'De Tuinkamer en de Grote zaal kunnen worden verbonden voor een groter gezelschap. We kijken graag samen naar de opstelling.';
        zalen.forEach(function (z) { var ok = z.dataset.zaal === 'tuinkamer' || z.dataset.zaal === 'grotezaal'; z.classList.toggle('past', ok); z.classList.toggle('past-niet', !ok); });
      }
    };
    gasten.addEventListener('input', werk);
    $$('[data-soort]', kiezer).forEach(function (b) {
      b.addEventListener('click', function () {
        soort = b.dataset.soort;
        $$('[data-soort]', kiezer).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        werk();
      });
    });
    werk();
  }

  /* ---------- Zaalhuurvoordeel ---------- */
  var voordeel = $('[data-voordeel]');
  if (voordeel) {
    var best = $('[data-besteding]'), bestUit = $('[data-besteding-uit]'), uit = $('[data-voordeel-uit]');
    var fmt = function (n) { return '€ ' + n.toLocaleString('nl-NL'); };
    var reken = function () {
      var b = +best.value; bestUit.textContent = fmt(b);
      var pct = b >= 3000 ? 100 : b >= 2000 ? 50 : b >= 1000 ? 25 : 0;
      var volgende = b >= 3000 ? null : b >= 2000 ? [3000, 100] : b >= 1000 ? [2000, 50] : [1000, 25];
      uit.innerHTML = (pct === 100 ? 'De zaalhuur is helemaal op ons' : pct + '% korting op de zaalhuur') + '<small>' + (volgende ? 'Nog ' + fmt(volgende[0] - b) + ' tot ' + volgende[1] + '% korting.' : 'Het maximale voordeel.') + '</small>';
      $$('[data-trede]').forEach(function (t) { t.classList.toggle('aan', +t.dataset.trede === pct); });
    };
    best.addEventListener('input', reken); reken();
  }

  /* ---------- Groepsmenu-rekenhulp ---------- */
  var mr = $('[data-menureken]');
  if (mr) {
    var keuze = $('[data-menu-keuze]'), pers = $('[data-menu-personen]'), persUit = $('[data-menu-personen-uit]'), mUit = $('[data-menu-uit]');
    var rekenMenu = function () {
      var n = +pers.value, prijs = +keuze.value; persUit.textContent = n;
      mUit.innerHTML = '€ ' + (n * prijs).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '<small>' + n + ' × € ' + prijs.toLocaleString('nl-NL', { minimumFractionDigits: 2 }) + '. Indicatie voor het eten, exclusief drankjes.</small>';
    };
    keuze.addEventListener('change', rekenMenu); pers.addEventListener('input', rekenMenu); rekenMenu();
    /* de aanvraagknop op een menukaart neemt het gekozen aantal mee */
    $$('[data-menu-mail]').forEach(function (a) {
      a.addEventListener('click', function () {
        var naam = a.closest('.groepsmenu').querySelector('h3').textContent.trim();
        a.href = 'mailto:info@hetveerhuisbokhoven.nl?subject=' + encodeURIComponent('Groepsmenu: ' + naam) + '&body=' + encodeURIComponent('Hallo Veerhuis,\n\nWij willen graag komen eten met ' + pers.value + ' personen en kiezen het ' + naam + '.\n\nDatum:\nTijd:\nAllergieën of dieetwensen:\n\nGroet,\n');
      });
    });
  }

  /* ---------- Vragenformulier: opent je eigen mail ---------- */
  var form = $('[data-mailformulier]');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var naam = form.naam.value.trim(), bericht = form.bericht.value.trim(), fout = $('[data-fout]', form);
    if (!naam || !bericht) { fout.hidden = false; (naam ? form.bericht : form.naam).focus(); return; }
    fout.hidden = true;
    location.href = 'mailto:info@hetveerhuisbokhoven.nl?subject=' + encodeURIComponent(form.onderwerp.value + ' (via de website)') + '&body=' + encodeURIComponent(bericht + '\n\nGroet,\n' + naam);
  });
})();
