/* Bestel-plus, powered by Mettafel: zes uitbreidingen op het bestelsysteem.
   1. keuzeblad voor gerechten met opties (saus, bakwijze, smaken)
   2. "Complete your meal": aanbevelingen in het mandje
   3. visuele tijd-kiezer met drukte-indicator (synchroniseert de verborgen <select>)
   4. bon + live bestelstatus na het plaatsen, agenda-bestand, route, pil-balkje bij terugkomst
   5. dieetfilters onder de zoekbalk
   6. stempelkaart in het mandje
   Hergebruik bij een ander restaurant: alleen CONFIG (en bij een andere bestelpagina ADAPTER)
   hieronder aanpassen. De module leunt op window.Bestellen (js/bestellen.js) en de events
   bestel:mand, bestel:tijden, bestel:geplaatst, bestel:gefilterd.
   Fail-open: zonder JavaScript of zonder window.Bestellen gebeurt hier niets en werkt
   het bestellen zoals altijd. */
(function () {
  'use strict';

  /* =====================================================================
     CONFIG: dit is het enige deel dat per restaurant verschilt
     ===================================================================== */
  var CONFIG = {
    zaak: {
      naam: 'Anatolia Restaurant',
      adres: '251-253 Mare Street',
      plaats: 'London E8 3NS',
      telefoon: '020 8986 2223',
      domein: 'anatoliarestaurant.london',
    },
    iconen: 'assets/iconen.svg',
    /* symbolen die de module gebruikt maar deze sprite onder een andere naam heeft */
    ikoonVan: { 'i-logo': 'i-lale', 'i-tas-klok': 'i-tas' },
    opslag: { tracker: 'anatolia-tracker', stempels: 'anatolia-stempels' },

    /* 1. opties: de kaart zelf heeft geen keuzegroepen in js/kaart-data.js. Alleen waar de
       omschrijving echt een keuze openlaat, vraagt het keuzeblad erom, met de dranken en
       desserts die op deze kaart staan. "alleen" houdt de groep bij die gerechten. */
    opties: [
      { sleutel: 'frisdrank2', naam: { en: 'Soft drinks' }, meer: true, aantal: 2, alleen: ['set-menu-1', 'set-menu-2'],
        patroon: /two soft drinks/i, waarden: ['Coke', 'Diet Coke', 'Pepsi', 'Fanta', 'Sprite', '7 Up'] },
      { sleutel: 'dessert', naam: { en: 'Dessert' }, alleen: ['set-menu-2'],
        patroon: /\bdessert\b/i, waarden: ['Baklava', 'Sutlac'] },
      { sleutel: 'fles', naam: { en: 'Which soft drink?' }, alleen: ['soft-drink-1-5l'],
        patroon: /bottle to share/i, waarden: ['Coke', 'Diet Coke', 'Pepsi', 'Fanta', 'Sprite', '7 Up'] },
    ],
    optieOpmerking: true,

    /* 2. complete your meal: zodra er een hoofdgerecht in het mandje zit
       (ayran staat al als eigen tip in de lade, die laten we hier weg) */
    compleet: {
      hoofdCategorieen: ['cat-kebabs', 'cat-kebab-with-sauce', 'cat-set-menu', 'cat-turkish-pizzeria',
        'cat-vegetarian-dishes', 'cat-stews', 'cat-fish', 'cat-burgers'],
      max: 3,
      groepen: [
        { sleutel: 'meze', ids: ['hummus', 'cacik'], bij: { 'cat-fish': 'cacik' }, reden: { en: 'For the bread that comes with it' } },
        { sleutel: 'dessert', categorie: 'cat-desserts', reden: { en: 'Something sweet for afterwards' } },
        { sleutel: 'drank', ids: ['orange-juice', 'mineral-water'], reden: { en: 'Freshly squeezed' } },
      ],
    },

    /* 3. tijden: de openingslogica zelf staat in main.js (ZAAK.uren) en bestellen.js (30 min bereidtijd) */
    tijden: {
      dagen: 3,                                       /* zoveel open dagen als dagchip (lange dagen, veel slots) */
      piek: [['12:30', '13:30'], ['19:00', '21:00']], /* drukker in deze vensters */
      volPerDag: [1, 2],                              /* min en max aantal volle slots per dag (deterministisch) */
      klaarIn: { rustig: 30, normaal: 35, druk: 45 },
      /* open tot middernacht, vr-za tot 03:00: na middernacht telt de avond ervoor */
      open: function (nu) {
        var uren = window.ZAAK && window.ZAAK.uren;
        if (!uren) return false;
        var t = nu.getHours() + nu.getMinutes() / 60;
        var u = uren(nu.getDay()), gister = uren((nu.getDay() + 6) % 7);
        return (!!u && t >= u.van && t < u.tot) || (!!gister && t + 24 < gister.tot);
      },
    },

    /* 4. bestelstatus: in demo schuift de tracker versneld door (ms na plaatsen) */
    tracker: { demo: true, demoStappen: [0, 5000, 12000], klaarVoor: 5, keukenVoor: 30, agendaDuur: 15 },

    /* 5. dieetfilters: "soort" combineert met OF, "dieet" met EN */
    dieet: [
      { sleutel: 'veg', groep: 'soort', ikoon: 'i-blad', label: { en: 'Vegetarian' }, badge: '.tag-veg',
        categorieen: ['cat-vegetarian-dishes'],
        noot: { en: 'Dishes marked Veg on our menu. Allergies? Mention them in your note, or give us a ring.' } },
      { sleutel: 'lam', groep: 'soort', ikoon: 'i-spies', label: { en: 'Lamb' }, woorden: /\blamb|\bkofte\b/i },
      { sleutel: 'kip', groep: 'soort', ikoon: 'i-ocak', label: { en: 'Chicken' }, woorden: /chicken/i },
      { sleutel: 'vis', groep: 'soort', ikoon: 'i-vis', label: { en: 'Fish' }, categorieen: ['cat-fish'], woorden: /calamari|cod roe|salmon|sea bass/i },
      { sleutel: 'delen', groep: 'soort', ikoon: 'i-groep', label: { en: 'To share' }, categorieen: ['cat-set-menu'], woorden: /serves two/i },
    ],

    /* 6. stempelkaart */
    stempels: { aantal: 8, ikoon: 'i-lale' },

    tekst: {
      en: {
        sluit: 'Close', voegToe: 'Add', opmerking: 'Note', nietVerplicht: '(optional)',
        opmerkingVoorbeeld: 'For example: no ice', kiesPrecies: function (n) { return 'Pick ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' of ' + max + ' picked'; },
        compleet: 'Complete your meal', toevoegen: function (n, p) { return 'Add ' + n + ', ' + p; },
        vandaag: 'Today', morgen: 'Tomorrow', zsm: 'As soon as possible', zsmKort: '± 30 min',
        dag: 'Day', tijd: 'Time',
        drukte: { rustig: 'quiet', normaal: 'normal', druk: 'busy', vol: 'full' },
        keukenNu: function (d, m) { return 'Kitchen ' + d + ' right now · ready in ± ' + m + ' min'; },
        keukenDicht: 'Kitchen closed right now · pick a time and it will be ready for you',
        gekozen: function (t, d) { return 'Selected: ' + t + ' · ' + d; },
        slotLabel: function (t, d) { return t + ', ' + d; },
        stappen: ['Received', 'On the charcoal', 'Ready for collection'],
        stappenBezorg: ['Received', 'On the charcoal', 'On its way'],
        statusKort: ['received', 'on the charcoal', 'ready for collection'],
        statusKortBezorg: ['received', 'on the charcoal', 'on its way'],
        statusNu: function (s) { return 'Status: ' + s; },
        bon: 'Collection receipt', bonBezorg: 'Delivery receipt', bestelnummer: 'Order number',
        afhalen: 'Collection', afhalenBezorg: 'Delivery', totaal: 'Total',
        betalen: 'Pay at the counter when you collect.', betalenBezorg: 'Pay on delivery, when your food arrives.',
        agenda: 'Add to calendar', route: 'Directions', icsBestand: 'order',
        icsTitel: 'Collect your order at Anatolia', icsTitelBezorg: 'Anatolia delivery',
        pil: function (id, s, t) { return 'Order ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'View status', jouwBestelling: 'Your order',
        dieetLabel: 'Filter the menu', treffers: function (n) { return n === 1 ? '1 dish' : n + ' dishes'; },
        leeg: 'No dishes match all of these filters.', wis: 'Clear filters', gv: 'gluten-free possible', gvKort: 'GF',
        stempelKop: 'Collect stamps: a free baklava after 8 orders',
        stempelTag: 'Demo offer', stempelStand: function (n, m) { return n + ' of ' + m + ' collected'; },
        stempelErbij: 'You earned a stamp',
        tijdKort: function (t) { return t; },
      },
    },
  };

  /* ADAPTER: waar de module haar haakjes vindt op deze one-pager (bestellen.js met lade) */
  var ADAPTER = {
    regel: '.gerecht',                     /* één gerecht op de kaart, met data-item="<id>" */
    regelNaam: 'h4',                       /* naam van het gerecht (eerste tekstnode) */
    oms: 'h4 + p',                         /* omschrijving, voor CONFIG.opties */
    zoek: '[data-kaart-zoek]',
    dieetNa: '.kaart-balk',                /* dieetchips direct onder de (sticky) zoekbalk */
    leegIn: '.kaart',                      /* "geen treffers" bovenaan de kaart */
    catPrefix: null,                       /* categorie-id's zijn gelijk aan die in kaart-data.js */
    mandStap: '[data-stap="mand"]',        /* stap 1 in de lade */
    compleetNa: '[data-tip]',
    stempelVoor: '.lade-voet',
    naarAfronden: '[data-naar-gegevens]',
    tijdSelect: '[data-tijd]',
    tijdLabel: '[data-tijd-label]',
    tijdAnker: function (select) { return select.closest('label') || select; },
    zsm: 'asap',                           /* waarde van "zo snel mogelijk" in de select */
    klaarStap: '[data-stap="klaar"]',
    klaarVoor: '[data-account-klaar]',
    mandje: '.lade',                       /* scrolt na het plaatsen naar boven */
    scrollPagina: false,
    pilIn: '#menu .wrap',
  };
  /* ===================================================================== */

  var EN = /^en/i.test(document.documentElement.lang || '');
  var taal = EN ? 'en' : 'nl';
  var T = CONFIG.tekst[taal] || CONFIG.tekst.en || CONFIG.tekst.nl;
  var KALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var A = ADAPTER;

  /* filter en dagen moeten al bestaan als bestellen.js ze opvraagt */
  var API = window.BestelPlus = { dagen: CONFIG.tijden.dagen, filter: null, config: CONFIG };

  function $(sel, binnen) { return sel ? (binnen || document).querySelector(sel) : null; }
  function ikoon(id, extra) {
    var echt = (CONFIG.ikoonVan && CONFIG.ikoonVan[id]) || id;
    return '<svg class="ikoon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="' + CONFIG.iconen + '#' + echt + '"/></svg>';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lees(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function schrijf(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* geen opslag */ } }
  function hoofdletter(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function twee(n) { return String(n).padStart(2, '0'); }
  function hhmm(d) { return twee(d.getHours()) + ':' + twee(d.getMinutes()); }
  function minuten(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function isZsm(v) { return v === 'zsm' || v === A.zsm; }
  /* klein, stabiel getal uit een tekst (FNV-1a), zodat de drukte in een demo niet verspringt */
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
  /* tekst per wijze: bij bezorgen de variant "<sleutel>Bezorg" als die bestaat */
  function tw(t, k) { return (t && t.wijze === 'bezorgen' && T[k + 'Bezorg']) || T[k]; }

  function start() {
    var B = window.Bestellen;
    if (!B) return;
    var euro = B.euro;

    /* gerecht-id -> categorie, en de getoonde naam uit de kaart */
    var catVan = {};
    B.kaart.forEach(function (c) { c.items.forEach(function (i) { catVan[i.id] = c.id; }); });
    function regelVan(id) { return document.querySelector(A.regel + '[data-item="' + id + '"]'); }
    function naamVan(id) {
      var r = regelVan(id);
      var h = r && r.querySelector(A.regelNaam);
      return h && h.childNodes[0] ? h.childNodes[0].textContent.trim() : (B.items[id] ? B.items[id].naam : id);
    }

    /* =================================================================
       1. keuzeblad voor gerechten met opties
       ================================================================= */
    function groepenVan(regel) {
      var oms = regel.querySelector(A.oms);
      var tekst = oms ? oms.textContent : '';
      /* groepen met vaste waarden mogen ook op de naam matchen (gerechten zonder omschrijving) */
      var alles = tekst + ' ' + (regel.getAttribute('data-zoektekst') || '');
      var lijst = [];
      CONFIG.opties.forEach(function (g) {
        if (g.alleen && g.alleen.indexOf(regel.getAttribute('data-item')) === -1) return;
        var m = (g.waarden ? alles : tekst).match(g.patroon);
        if (!m) return;
        var ruw = g.waarden ? '' : (g.meer ? m[2] : m[1]);
        var waarden = g.waarden ? g.waarden.slice() : ruw.split(/\s*,\s*|\s+(?:of|or|and)\s+/).map(function (w) { return w.trim().replace(/\.$/, ''); }).filter(Boolean);
        if (waarden.length < 2) return;
        lijst.push({ g: g, waarden: waarden, aantal: g.meer ? Math.min(+(g.aantal || m[1]) || 1, waarden.length) : 1 });
      });
      return lijst;
    }
    API.heeftOpties = function (regel) { return groepenVan(regel).length > 0; };

    var blad = document.createElement('dialog');
    blad.className = 'bp-blad';
    blad.setAttribute('aria-labelledby', 'bp-blad-titel');
    document.body.appendChild(blad);
    var bladKlaar = null, bladTerug = null;

    API.kies = function (regel, klaar, knop) {
      var id = regel.getAttribute('data-item');
      var item = B.items[id];
      var groepen = groepenVan(regel);
      bladKlaar = klaar; bladTerug = knop;
      var html = '<form method="dialog" class="bp-blad-form" novalidate>' +
        '<div class="bp-blad-binnen">' +
        '<div class="bp-blad-kop"><div><h2 id="bp-blad-titel">' + esc(naamVan(id)) + '</h2><p class="bp-blad-prijs">' + euro(item.prijs) + '</p></div>' +
        '<button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>';
      groepen.forEach(function (gr, gi) {
        var type = gr.aantal > 1 ? 'checkbox' : 'radio';
        var std = 0;
        if (gr.g.standaard) gr.waarden.forEach(function (w, i) { if (gr.g.standaard.test(w)) std = i; });
        html += '<fieldset class="bp-groep" data-aantal="' + gr.aantal + '"><legend>' + esc(gr.g.naam[taal] || gr.g.naam.en || gr.g.naam.nl) +
          (gr.aantal > 1 ? ' <span class="bp-hint" data-bp-hint>' + T.kiesPrecies(gr.aantal) + '</span>' : '') + '</legend><div class="bp-keuzes">';
        gr.waarden.forEach(function (w, wi) {
          var aan = type === 'radio' ? wi === std : wi < gr.aantal;
          html += '<label class="bp-keuze"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(hoofdletter(w)) + '"' + (aan ? ' checked' : '') + '><span>' + esc(hoofdletter(w)) + '</span></label>';
        });
        html += '</div></fieldset>';
      });
      if (CONFIG.optieOpmerking) {
        html += '<label class="bp-opm"><span>' + T.opmerking + ' <span class="bp-optioneel">' + T.nietVerplicht + '</span></span>' +
          '<input name="bp-opm" maxlength="80" autocomplete="off" placeholder="' + esc(T.opmerkingVoorbeeld) + '"></label>';
      }
      html += '<button class="knop knop-vol bp-blad-voeg" type="submit">' + ikoon('i-plus') + ' ' + T.voegToe + ' · ' + euro(item.prijs) + '</button>' +
        '</div></form>';
      blad.innerHTML = html;
      if (blad.showModal) blad.showModal(); else blad.setAttribute('open', '');
      var eerste = blad.querySelector('input:checked') || blad.querySelector('input');
      if (eerste) eerste.focus();
    };

    function sluitBlad() {
      if (blad.close) blad.close(); else blad.removeAttribute('open');
    }
    blad.addEventListener('close', function () {
      if (bladTerug) bladTerug.focus();
      bladTerug = null;
    });
    blad.addEventListener('click', function (e) {
      if (e.target.closest('[data-bp-sluit]') || e.target === blad) sluitBlad();
    });
    blad.addEventListener('change', function (e) {
      /* "kies 2": houd precies het gevraagde aantal aan, de oudste keuze valt af */
      var set = e.target.closest('fieldset');
      if (!set || e.target.type !== 'checkbox') return;
      var max = +set.getAttribute('data-aantal');
      var aan = [].slice.call(set.querySelectorAll('input:checked'));
      if (aan.length > max) {
        var oud = aan.filter(function (i) { return i !== e.target; })[0];
        if (oud) oud.checked = false;
      }
      var hint = set.querySelector('[data-bp-hint]');
      if (hint) hint.textContent = T.kiesNog(set.querySelectorAll('input:checked').length, max);
    });
    blad.addEventListener('submit', function (e) {
      e.preventDefault();
      var keuzes = [], ok = true;
      blad.querySelectorAll('fieldset').forEach(function (set) {
        var max = +set.getAttribute('data-aantal');
        var aan = [].slice.call(set.querySelectorAll('input:checked')).map(function (i) { return i.value; });
        if (max > 1 && aan.length !== max) { ok = false; var h = set.querySelector('[data-bp-hint]'); if (h) { h.textContent = T.kiesPrecies(max); h.classList.add('fout'); } }
        keuzes.push(aan.join(' + '));
      });
      if (!ok) return;
      var tekst = keuzes.filter(Boolean).join(', ');
      var opm = blad.querySelector('[name="bp-opm"]');
      if (opm && opm.value.trim()) tekst += ' · ' + opm.value.trim().replace(/[|]/g, '/');
      var klaar = bladKlaar;
      sluitBlad();
      if (klaar) klaar(tekst);
    });

    /* =================================================================
       2. maak het compleet
       ================================================================= */
    var stapKiezen = $(A.mandStap);
    var compleetNa = $(A.compleetNa);
    var compleet = document.createElement('div');
    compleet.className = 'bp-compleet';
    compleet.hidden = true;
    if (compleetNa) compleetNa.parentNode.insertBefore(compleet, compleetNa.nextSibling);

    function idsIn(cat) {
      var c = B.kaart.filter(function (k) { return [].concat(cat).indexOf(k.id) !== -1; });
      return c.length ? c[0].items.map(function (i) { return i.id; }) : [];
    }
    function toonCompleet() {
      var mand = B.mand();
      var inMand = {};
      Object.keys(mand).forEach(function (k) { inMand[B.basis(k)] = true; });
      var cats = Object.keys(inMand).map(function (id) { return catVan[id]; });
      var hoofd = cats.filter(function (c) { return CONFIG.compleet.hoofdCategorieen.indexOf(c) !== -1; })[0];
      var tips = [];
      if (hoofd) {
        CONFIG.compleet.groepen.forEach(function (g) {
          var kandidaten = g.ids ? g.ids.filter(function (id) { return B.items[id]; }) : idsIn(g.categorie);
          if (!kandidaten.length) return;
          if (kandidaten.some(function (id) { return inMand[id]; })) return;
          var keuze = (g.bij && g.bij[hoofd] && B.items[g.bij[hoofd]]) ? g.bij[hoofd] : kandidaten[0];
          tips.push({ id: keuze, reden: g.reden ? (g.reden[taal] || g.reden.en || g.reden.nl) : '' });
        });
      }
      tips = tips.slice(0, CONFIG.compleet.max);
      compleet.hidden = !tips.length;
      if (!tips.length) { compleet.innerHTML = ''; return; }
      compleet.innerHTML = '<p class="bp-compleet-kop">' + ikoon('i-bestek') + ' ' + T.compleet + '</p><div class="bp-tips">' +
        tips.map(function (t) {
          var n = naamVan(t.id), p = euro(B.items[t.id].prijs);
          return '<button type="button" class="bp-tip" data-bp-tip="' + t.id + '" aria-label="' + esc(T.toevoegen(n, p)) + '">' +
            '<span class="bp-tip-tekst"><span class="bp-tip-naam">' + esc(n) + '</span>' + (t.reden ? '<span class="bp-tip-reden">' + esc(t.reden) + '</span>' : '') + '</span>' +
            '<span class="bp-tip-prijs">' + p + '</span><span class="bp-tip-plus" aria-hidden="true">' + ikoon('i-plus') + '</span></button>';
        }).join('') + '</div>';
    }
    compleet.addEventListener('click', function (e) {
      var k = e.target.closest('[data-bp-tip]');
      if (!k) return;
      B.voeg(k.getAttribute('data-bp-tip'), 1);
      var volgende = compleet.querySelector('[data-bp-tip]');
      var verder = $(A.naarAfronden);
      if (volgende || verder) (volgende || verder).focus();
    });
    document.addEventListener('bestel:mand', toonCompleet);

    /* =================================================================
       3. afhaaltijd-kiezer met drukte
       ================================================================= */
    var select = $(A.tijdSelect);
    var kiezer = document.createElement('div');
    kiezer.className = 'bp-tijd';
    if (select) {
      var label = $(A.tijdLabel);
      if (label) { label.id = label.id || 'bp-tijd-label'; kiezer.setAttribute('role', 'group'); kiezer.setAttribute('aria-labelledby', label.id); }
      var anker = A.tijdAnker ? A.tijdAnker(select) : select;
      anker.parentNode.insertBefore(kiezer, anker.nextSibling);
      select.hidden = true;
    }
    var gekozenDag = null;

    function druktePeil(dag, tijd) {
      var h = hash(dag + ' ' + tijd);
      var m = minuten(tijd);
      var piek = CONFIG.tijden.piek.some(function (p) { return m >= minuten(p[0]) && m <= minuten(p[1]); }) ? 0.38 : 0;
      return h * 0.62 + piek;
    }
    function niveau(score) { return score >= 0.72 ? 'druk' : score >= 0.42 ? 'normaal' : 'rustig'; }

    function dagLabel(iso) {
      var d = new Date(iso + 'T12:00:00');
      var nu = new Date(); nu.setHours(12, 0, 0, 0);
      var verschil = Math.round((d - nu) / 86400000);
      if (verschil === 0) return T.vandaag;
      if (verschil === 1) return T.morgen;
      return hoofdletter(d.toLocaleDateString(EN ? 'en-GB' : 'nl-NL', { weekday: 'short', day: 'numeric' }).replace('.', ''));
    }

    function bouwKiezer() {
      if (!select) return;
      var opties = [].slice.call(select.options);
      var dagen = [];
      var perDag = {};
      opties.forEach(function (o) {
        var dag = o.getAttribute('data-dag');
        if (!dag) return;
        if (!perDag[dag]) { perDag[dag] = []; dagen.push(dag); }
        perDag[dag].push(o);
      });
      /* geen tijden (dicht): toon de melding van bestellen.js, die staat in de verborgen select */
      if (!dagen.length) {
        kiezer.innerHTML = '<p class="bp-keuken">' + ikoon('i-klok') + esc(opties[0] ? opties[0].textContent : T.keukenDicht) + '</p>';
        return;
      }
      /* drukte per slot, en per dag 1 a 2 volle slots (alleen in de piek) */
      dagen.forEach(function (dag) {
        var slots = perDag[dag].filter(function (o) { return !isZsm(o.value); });
        slots.forEach(function (o) { o._score = druktePeil(dag, o.getAttribute('data-tijd')); o._niveau = niveau(o._score); o.disabled = false; });
        var r = CONFIG.tijden.volPerDag;
        var aantalVol = Math.min(slots.length - 1, r[0] + Math.floor(hash(dag) * (r[1] - r[0] + 1)));
        slots.slice().sort(function (a, b) { return b._score - a._score; }).slice(0, Math.max(0, aantalVol)).forEach(function (o) {
          if (o._score >= 0.72) { o._niveau = 'vol'; o.disabled = true; }
        });
      });
      if (!select.value || select.selectedOptions[0].disabled) {
        var vrij = opties.filter(function (o) { return !o.disabled; })[0];
        if (vrij) select.value = vrij.value;
      }
      var huidig = select.selectedOptions[0];
      if (!gekozenDag || !perDag[gekozenDag]) gekozenDag = huidig ? huidig.getAttribute('data-dag') : dagen[0];

      /* live keukenregel */
      var nu = new Date();
      var keuken;
      if (CONFIG.tijden.open(nu)) {
        var kwartier = twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15);
        var nv = niveau(druktePeil(iso(nu), kwartier));
        keuken = '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>' + T.keukenNu(T.drukte[nv], CONFIG.tijden.klaarIn[nv]);
      } else {
        keuken = ikoon('i-klok') + T.keukenDicht;
      }

      var html = '<p class="bp-keuken">' + keuken + '</p>';
      html += '<div class="bp-dagen" role="group" aria-label="' + T.dag + '">' + dagen.map(function (dag) {
        return '<button type="button" class="slot bp-dag" data-bp-dag="' + dag + '" aria-pressed="' + (dag === gekozenDag) + '">' + esc(dagLabel(dag)) + '</button>';
      }).join('') + '</div>';
      html += '<div class="bp-slots" role="group" aria-label="' + T.tijd + '">' + (perDag[gekozenDag] || []).map(function (o) {
        var gekozen = o.value === select.value;
        if (isZsm(o.value)) {
          return '<button type="button" class="slot bp-slot bp-zsm" data-bp-slot="' + esc(o.value) + '" aria-pressed="' + gekozen + '">' + ikoon('i-vlam') + ' ' + T.zsm + ' <span class="bp-zsm-tijd">' + T.zsmKort + '</span></button>';
        }
        var t = o.getAttribute('data-tijd');
        var nv = o._niveau;
        return '<button type="button" class="slot bp-slot' + (nv === 'vol' ? ' bp-vol' : '') + '" data-bp-slot="' + esc(o.value) + '" aria-pressed="' + gekozen + '"' +
          (nv === 'vol' ? ' disabled' : '') + ' aria-label="' + esc(T.slotLabel(T.tijdKort(t), T.drukte[nv])) + '">' +
          '<span class="bp-slot-tijd">' + T.tijdKort(t) + '</span>' +
          (nv === 'vol' ? '<span class="bp-slot-vol" aria-hidden="true">' + T.drukte.vol + '</span>' : '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>') + '</button>';
      }).join('') + '</div>';
      html += '<p class="bp-legenda" aria-hidden="true">' + ['rustig', 'normaal', 'druk'].map(function (nv) {
        return '<span><span class="bp-stip ' + nv + '"></span>' + T.drukte[nv] + '</span>';
      }).join('') + '<span><span class="bp-slot-vol">' + T.drukte.vol + '</span></span></p>';
      var sel = select.selectedOptions[0];
      html += '<p class="bp-gekozen" aria-live="polite">' + (sel ? esc(T.gekozen(sel.textContent, sel._niveau ? T.drukte[sel._niveau] : T.zsmKort)) : '') + '</p>';
      kiezer.innerHTML = html;
    }
    function iso(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); }

    kiezer.addEventListener('click', function (e) {
      var dag = e.target.closest('[data-bp-dag]');
      if (dag) {
        gekozenDag = dag.getAttribute('data-bp-dag');
        /* kies meteen het eerste vrije slot van die dag */
        var eerste = [].slice.call(select.options).filter(function (o) { return o.getAttribute('data-dag') === gekozenDag && !o.disabled; })[0];
        if (eerste) { select.value = eerste.value; select.dispatchEvent(new Event('change', { bubbles: true })); }
        bouwKiezer();
        var terug = kiezer.querySelector('[data-bp-dag="' + gekozenDag + '"]');
        if (terug) terug.focus();
        return;
      }
      var slot = e.target.closest('[data-bp-slot]');
      if (slot && !slot.disabled) {
        select.value = slot.getAttribute('data-bp-slot');
        select.dispatchEvent(new Event('change', { bubbles: true }));
        var waarde = select.value;
        bouwKiezer();
        var focus = [].slice.call(kiezer.querySelectorAll('[data-bp-slot]')).filter(function (b) { return b.getAttribute('data-bp-slot') === waarde; })[0];
        if (focus) focus.focus();
      }
    });
    document.addEventListener('bestel:tijden', function () { gekozenDag = null; bouwKiezer(); });

    /* =================================================================
       4. bon, bestelstatus, agenda, route, pil-balkje
       ================================================================= */
    var routeUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(CONFIG.zaak.adres + ', ' + CONFIG.zaak.plaats);

    function afhaalMoment(d) {
      if (d.moment) return new Date(d.moment);
      if (isZsm(d.tijdWaarde) || !d.tijd) return new Date(Date.now() + CONFIG.tijden.klaarIn.rustig * 60000);
      return new Date(d.dag + 'T' + d.tijd + ':00');
    }
    function stapVan(t, demoAltijd) {
      var nu = Date.now(), m = new Date(t.moment).getTime();
      var model = nu >= m - CONFIG.tracker.klaarVoor * 60000 ? 2 : nu >= m - CONFIG.tracker.keukenVoor * 60000 ? 1 : 0;
      /* de versnelde demo telt alleen mee als de afhaaltijd binnen het uur ligt;
         anders zou een bestelling voor morgen nu al "klaar" heten */
      var demo = (demoAltijd || (m - nu) <= 60 * 60000) ? (t.demoStap || 0) : 0;
      return Math.max(model, demo);
    }
    function momentTekst(t, klein) {
      var m = new Date(t.moment);
      var dag = dagLabel(iso(m));
      if (klein && !EN) dag = dag.charAt(0).toLowerCase() + dag.slice(1);
      return (dag === T.vandaag ? '' : dag + ' ') + T.tijdKort(hhmm(m));
    }
    function icsHref(t) {
      var m = new Date(t.moment);
      var eind = new Date(m.getTime() + CONFIG.tracker.agendaDuur * 60000);
      function stamp(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
      var regels = t.regels.map(function (r) { return r.aantal + 'x ' + r.naam + (r.opties ? ' (' + r.opties + ')' : ''); }).join('\\n');
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//' + CONFIG.zaak.naam + '//' + taal.toUpperCase(), 'BEGIN:VEVENT',
        'UID:' + t.id + '@' + CONFIG.zaak.domein,
        'DTSTART:' + stamp(m), 'DTEND:' + stamp(eind),
        'SUMMARY:' + tw(t, 'icsTitel') + ' (' + t.id + ')',
        'DESCRIPTION:' + regels.replace(/,/g, '\\,') + '\\n' + T.totaal + ' ' + euro(t.totaal).replace(/,/g, '\\,'),
        'LOCATION:' + (t.wijze === 'bezorgen' ? '' : (CONFIG.zaak.adres + ', ' + CONFIG.zaak.plaats).replace(/,/g, '\\,')),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    }

    function trackerHtml(t) {
      var s = stapVan(t);
      var iconen = ['i-vink', 'i-vlam', t.wijze === 'bezorgen' ? 'i-scooter' : 'i-tas'];
      return '<div class="bp-tracker" data-bp-tracker data-stap="' + s + '">' +
        '<div class="bp-balk" aria-hidden="true"><span class="bp-balk-vul"></span></div>' +
        '<ol class="bp-stappen">' + tw(t, 'stappen').map(function (naam, i) {
          return '<li class="bp-stap' + (i <= s ? ' gedaan' : '') + '"' + (i === s ? ' aria-current="step"' : '') + '><span class="bp-stap-bord">' + ikoon(iconen[i]) + '</span><span class="bp-stap-naam">' + naam + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="bp-status-nu" aria-live="polite">' + T.statusNu(tw(t, 'statusKort')[s]) + '</p></div>';
    }
    function bonHtml(t) {
      return '<div class="bp-bon-wrap"><div class="bp-bon">' +
        '<div class="bp-bon-kop">' + ikoon('i-logo') + '<span class="bp-bon-naam">' + esc(CONFIG.zaak.naam) + '</span><span class="bp-bon-adres">' + esc(CONFIG.zaak.adres) + ' · ' + esc(CONFIG.zaak.plaats) + '</span></div>' +
        '<p class="bp-bon-soort">' + tw(t, 'bon') + '</p>' +
        '<ul class="bp-bon-regels">' + t.regels.map(function (r) {
          return '<li><span class="bp-bon-n">' + r.aantal + '×</span><span class="bp-bon-wat">' + esc(r.toon || r.naam) + (r.opties ? '<span class="bp-bon-opt">' + esc(r.opties) + '</span>' : '') + '</span><span class="bp-bon-p">' + euro(r.prijs * r.aantal) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="bp-bon-totaal"><span>' + T.totaal + '</span><span>' + euro(t.totaal) + '</span></p>' +
        '<dl class="bp-bon-meta"><div><dt>' + T.bestelnummer + '</dt><dd>' + esc(t.id) + '</dd></div><div><dt>' + tw(t, 'afhalen') + '</dt><dd>' + esc(momentTekst(t)) + '</dd></div></dl>' +
        '<p class="bp-bon-voet">' + tw(t, 'betalen') + '</p>' +
        '</div></div>';
    }
    function actiesHtml(t) {
      var route = t.wijze === 'bezorgen' ? '' : '<a class="knop knop-lijn" href="' + routeUrl + '" target="_blank" rel="noopener">' + ikoon('i-pin') + ' ' + T.route + '</a>';
      return '<div class="bp-acties' + (route ? '' : ' bp-acties-een') + '">' +
        '<a class="knop knop-lijn" href="' + icsHref(t) + '" download="' + CONFIG.zaak.domein.split('.')[0] + '-' + T.icsBestand + '.ics">' + ikoon('i-kalender') + ' ' + T.agenda + '</a>' +
        route + '</div>';
    }
    function werkTrackerBij(el, t, demoAltijd) {
      var s = stapVan(t, demoAltijd);
      var tr = el.querySelector('[data-bp-tracker]');
      if (!tr || +tr.getAttribute('data-stap') === s) return;
      tr.setAttribute('data-stap', s);
      tr.querySelectorAll('.bp-stap').forEach(function (li, i) {
        li.classList.toggle('gedaan', i <= s);
        if (i === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      tr.querySelector('.bp-status-nu').textContent = T.statusNu(tw(t, 'statusKort')[s]);
    }

    var stapKlaar = $(A.klaarStap);
    var klaarPlek = document.createElement('div');
    klaarPlek.className = 'bp-klaar';
    if (stapKlaar) {
      var account = $(A.klaarVoor, stapKlaar);
      stapKlaar.insertBefore(klaarPlek, account || null);
    }
    var demoTimers = [];

    document.addEventListener('bestel:geplaatst', function (e) {
      var d = e.detail;
      var t = {
        id: d.id, totaal: d.totaal, wijze: d.wijze || 'afhalen', moment: afhaalMoment(d).toISOString(), geplaatst: new Date().toISOString(), demoStap: 0,
        regels: d.regels.map(function (r) { return { naam: r.naam, toon: naamVan(r.id), aantal: r.aantal, prijs: r.prijs, opties: r.opties || '' }; }),
      };
      schrijf(CONFIG.opslag.tracker, t);
      klaarPlek.innerHTML = trackerHtml(t) + bonHtml(t) + actiesHtml(t) + '<div data-bp-stempel-klaar></div>';
      demoTimers.forEach(clearTimeout); demoTimers = [];
      if (CONFIG.tracker.demo) {
        CONFIG.tracker.demoStappen.forEach(function (ms, i) {
          demoTimers.push(setTimeout(function () {
            var nu = lees(CONFIG.opslag.tracker);
            if (!nu || nu.id !== t.id) return;
            nu.demoStap = Math.max(nu.demoStap || 0, i);
            schrijf(CONFIG.opslag.tracker, nu);
            werkTrackerBij(klaarPlek, nu, true);
          }, ms));
        });
      }
      /* stempel erbij, zichtbaar ingestempeld */
      var st = lees(CONFIG.opslag.stempels) || { n: 0 };
      st.n = (st.n || 0) + 1;
      schrijf(CONFIG.opslag.stempels, st);
      var plek = klaarPlek.querySelector('[data-bp-stempel-klaar]');
      plek.innerHTML = stempelHtml(st.n, true);
      toonStempels();
      toonPil();
      var mandje = $(A.mandje);
      if (mandje) {
        mandje.scrollTop = 0;
        /* onder de sticky header uitlijnen; op desktop staat het sticky mandje meestal al in beeld */
        if (A.scrollPagina) {
          var top = mandje.getBoundingClientRect().top;
          if (top < 90 || top > window.innerHeight * 0.6) window.scrollTo({ top: top + window.scrollY - 110, behavior: KALM ? 'auto' : 'smooth' });
        }
      }
    });

    /* pil-balkje bij terugkomst, tot de afhaaltijd voorbij is */
    var dialoog = document.createElement('dialog');
    dialoog.className = 'bp-dialoog';
    dialoog.setAttribute('aria-labelledby', 'bp-dialoog-titel');
    document.body.appendChild(dialoog);
    var dialoogTimer = null;
    dialoog.addEventListener('click', function (e) {
      if (e.target.closest('[data-bp-sluit]') || e.target === dialoog) dialoog.close();
    });
    dialoog.addEventListener('close', function () { clearInterval(dialoogTimer); var p = document.querySelector('[data-bp-pil-open]'); if (p) p.focus(); });

    function toonPil() {
      var t = lees(CONFIG.opslag.tracker);
      var oud = document.querySelector('.bp-pil');
      if (oud) oud.remove();
      if (!t || !t.moment || Date.now() > new Date(t.moment).getTime()) return;
      var doel = $(A.pilIn) || document.querySelector('main');
      if (!doel) return;
      var pil = document.createElement('div');
      pil.className = 'bp-pil';
      pil.setAttribute('role', 'status');
      pil.innerHTML = '<span class="bp-pil-ikoon">' + ikoon('i-tas-klok') + '</span><span class="bp-pil-tekst">' + esc(T.pil(t.id, tw(t, 'statusKort')[stapVan(t)], momentTekst(t, true))) + '</span>' +
        '<button type="button" class="bp-pil-knop" data-bp-pil-open>' + T.pilKnop + ikoon('i-pijl') + '</button>';
      doel.insertBefore(pil, doel.firstChild);
      pil.querySelector('[data-bp-pil-open]').addEventListener('click', function () {
        var nu = lees(CONFIG.opslag.tracker) || t;
        dialoog.innerHTML = '<div class="bp-dialoog-binnen">' +
          '<div class="bp-blad-kop"><h2 id="bp-dialoog-titel">' + T.jouwBestelling + '</h2><button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>' +
          trackerHtml(nu) + bonHtml(nu) + actiesHtml(nu) + '</div>';
        dialoog.showModal ? dialoog.showModal() : dialoog.setAttribute('open', '');
        var sluit = dialoog.querySelector('[data-bp-sluit]');
        if (sluit) sluit.focus();
        clearInterval(dialoogTimer);
        dialoogTimer = setInterval(function () { werkTrackerBij(dialoog, lees(CONFIG.opslag.tracker) || nu); }, 20000);
      });
    }
    toonPil();

    /* =================================================================
       5. dieetfilters
       ================================================================= */
    var balk = $(A.dieetNa);
    var actief = {};
    var dieetEl = document.createElement('div');
    dieetEl.className = 'bp-dieet';
    dieetEl.setAttribute('role', 'group');
    dieetEl.setAttribute('aria-label', T.dieetLabel);
    dieetEl.innerHTML = CONFIG.dieet.map(function (f) {
      return '<button type="button" class="bp-dieet-chip" data-bp-dieet="' + f.sleutel + '" aria-pressed="false">' + (f.ikoon ? ikoon(f.ikoon) : '') + ikoon('i-vink', 'bp-vink') + (f.label[taal] || f.label.en || f.label.nl) + '</button>';
    }).join('') + '<span class="bp-treffers" aria-live="polite" data-bp-treffers></span>';
    var leegEl = document.createElement('div');
    leegEl.className = 'bp-leeg';
    leegEl.hidden = true;
    leegEl.innerHTML = '<p>' + T.leeg + '</p><button type="button" class="knop knop-lijn" data-bp-wis>' + T.wis + '</button>';
    var nootEl = document.createElement('p');
    nootEl.className = 'bp-dieet-noot';
    nootEl.hidden = true;
    if (balk) {
      balk.parentNode.insertBefore(dieetEl, balk.nextSibling);
      dieetEl.parentNode.insertBefore(nootEl, dieetEl.nextSibling);
      var leegIn = $(A.leegIn);
      if (leegIn) leegIn.insertBefore(leegEl, leegIn.firstChild);
      else nootEl.parentNode.insertBefore(leegEl, nootEl.nextSibling);
    }
    /* badges op de kaart voor filters met markeer: true */
    CONFIG.dieet.forEach(function (f) {
      if (!f.markeer || !f.ids) return;
      f.ids.forEach(function (id) {
        var r = regelVan(id);
        var h = r && r.querySelector(A.regelNaam);
        if (h && !h.querySelector('.badge')) h.insertAdjacentHTML('beforeend', '<span class="badge gv" title="' + T.gv + '">' + T.gvKort + '</span>');
      });
    });

    function past(f, r, cat) {
      var id = r.getAttribute('data-item');
      var catId = (cat.id || '').replace(A.catPrefix || /^$/, '');
      return (f.categorieen && f.categorieen.indexOf(catId) !== -1) ||
        (f.ids && f.ids.indexOf(id) !== -1) ||
        (f.badge && r.querySelector(f.badge)) ||
        (f.woorden && f.woorden.test(r.getAttribute('data-zoektekst') || ''));
    }
    function pasFilterToe() {
      var aan = CONFIG.dieet.filter(function (f) { return actief[f.sleutel]; });
      var soort = aan.filter(function (f) { return f.groep === 'soort'; });
      var dieet = aan.filter(function (f) { return f.groep !== 'soort'; });
      API.filter = aan.length ? function (r, cat) {
        return (!soort.length || soort.some(function (f) { return past(f, r, cat); })) &&
          dieet.every(function (f) { return past(f, r, cat); });
      } : null;
      var n = B.filter();
      var teller = dieetEl.querySelector('[data-bp-treffers]');
      teller.textContent = aan.length ? T.treffers(n) : '';
      leegEl.hidden = !aan.length || n > 0;
      var noten = aan.filter(function (f) { return f.noot; }).map(function (f) { return f.noot[taal] || f.noot.en || f.noot.nl; });
      nootEl.hidden = !noten.length || n === 0;
      nootEl.textContent = noten.join(' ');
    }
    dieetEl.addEventListener('click', function (e) {
      var c = e.target.closest('[data-bp-dieet]');
      if (!c) return;
      var k = c.getAttribute('data-bp-dieet');
      actief[k] = !actief[k];
      c.setAttribute('aria-pressed', String(!!actief[k]));
      pasFilterToe();
    });
    leegEl.addEventListener('click', function (e) {
      if (!e.target.closest('[data-bp-wis]')) return;
      actief = {};
      dieetEl.querySelectorAll('[data-bp-dieet]').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      var zoek = $(A.zoek);
      if (zoek) zoek.value = '';
      pasFilterToe();
      var eerste = dieetEl.querySelector('[data-bp-dieet]');
      if (eerste) eerste.focus();
    });
    document.addEventListener('bestel:gefilterd', function (e) {
      if (!API.filter) return;
      dieetEl.querySelector('[data-bp-treffers]').textContent = T.treffers(e.detail.treffers);
      leegEl.hidden = e.detail.treffers > 0;
    });

    /* =================================================================
       6. stempelkaart
       ================================================================= */
    function stempelHtml(n, vers) {
      var max = CONFIG.stempels.aantal;
      var gevuld = n <= 0 ? 0 : ((n - 1) % max) + 1;
      var vakjes = '';
      for (var i = 1; i <= max; i++) {
        var aan = i <= gevuld;
        vakjes += '<li class="bp-vak' + (aan ? ' aan' : '') + (vers && i === gevuld ? ' vers' : '') + '">' + (aan ? ikoon(CONFIG.stempels.ikoon) : '<span>' + i + '</span>') + '</li>';
      }
      return '<div class="bp-stempelkaart"><div class="bp-stempel-kop"><p>' + T.stempelKop + '</p><span class="bp-stempel-tag">' + T.stempelTag + '</span></div>' +
        '<ol class="bp-vakjes" style="grid-template-columns: repeat(' + max + ', minmax(0, 1fr))" aria-label="' + esc(T.stempelStand(gevuld, max)) + '">' + vakjes + '</ol>' +
        '<p class="bp-stempel-stand"' + (vers ? ' aria-live="polite"' : '') + '>' + (vers ? T.stempelErbij + ' · ' : '') + T.stempelStand(gevuld, max) + '</p></div>';
    }
    var stempelPlek = document.createElement('div');
    stempelPlek.className = 'bp-stempel-plek';
    if (stapKiezen) stapKiezen.insertBefore(stempelPlek, $(A.stempelVoor, stapKiezen) || null);
    function toonStempels() {
      var st = lees(CONFIG.opslag.stempels) || { n: 0 };
      stempelPlek.innerHTML = stempelHtml(st.n || 0, false);
    }
    toonStempels();

    toonCompleet();
  }

  if (window.Bestellen) start();
  else document.addEventListener('bestel:klaar', start, { once: true });
})();
