/* Bestel-plus, powered by Mettafel: zes uitbreidingen op het afhaal-bestelsysteem.
   1. keuzeblad voor gerechten met opties (saus, bakwijze, smaken)
   2. "Maak het compleet": aanbevelingen in het mandje
   3. visuele afhaaltijd-kiezer met drukte-indicator (synchroniseert de verborgen <select>)
   4. bon + live bestelstatus na het plaatsen, agenda-bestand, route, pil-balkje bij terugkomst
   5. dieetfilters naast de zoekbalk
   6. stempelkaart in het mandje
   Hergebruik bij een ander restaurant: alleen CONFIG hieronder aanpassen. De module leunt op
   window.Bestellen (js/bestellen.js) en de events bestel:mand, bestel:tijden, bestel:geplaatst.
   Fail-open: zonder JavaScript wordt hier niets getoond en blijft de kaart gewoon leesbaar. */
(function () {
  'use strict';

  /* =====================================================================
     CONFIG: dit is het enige deel dat per restaurant verschilt
     ===================================================================== */
  var CONFIG = {
    zaak: {
      naam: 'Sang Lee',
      adres: 'Orthenstraat 57',
      plaats: "5211 SW 's-Hertogenbosch",
      telefoon: '073 690 18 10',
      domein: 'sanglee.nl',
    },
    iconen: 'assets/iconen.svg',
    /* iconen die deze sprite niet heeft, wijzen naar een bestaand symbool */
    ikoonAlias: { 'i-logo': 'i-wok', 'i-bestek': 'i-bord', 'i-blad': 'i-bord', 'i-tas-klok': 'i-tas' },
    opslag: { tracker: 'sanglee-tracker', stempels: 'sanglee-stempels' },
    /* adapter voor de opmaak van deze bestelpagina; het nummer (.b-nr) blijft in de naam staan */
    dom: { naam: '.naam', naamZonder: '.prijs', balk: '.bestel-balk .wrap', lint: '.bestel-chips', meldingen: '.bestel-menu', pil: '[data-hero]', luifel: false },

    /* 1. opties: de rijstwissel en de tofu staan in de categorienotitie van de kaart
       ("Liever chaw fan of chaw min? +€2,75. Liever mihoen? +€3,95."); de prijzen komen uit die tekst.
       Rijsttafels rekenen per bak en vallen daarom buiten het patroon ("per bak"). */
    opties: [
      { sleutel: 'rijst', naam: { nl: 'Rijst erbij', en: 'Rice' }, bron: 'categorie',
        uitgezonderd: ['paksoy-7', 'kousenband-11', 'tjaptjoy-7'],
        patroon: /chaw fan (?:of|or) chaw min[^+]*\+\s*€\s*(\d+[.,]\d\d)(?!\s*per)[^+]*?mihoen\?\s*\+\s*€\s*(\d+[.,]\d\d)(?!\s*per)/i,
        keuzes: [
          { label: { nl: 'witte rijst', en: 'white rice' } },
          { label: { nl: 'chaw fan', en: 'chaw fan' }, prijs: 1 },
          { label: { nl: 'chaw min', en: 'chaw min' }, prijs: 1 },
          { label: { nl: 'mihoen', en: 'mihoen' }, prijs: 2 },
        ] },
      { sleutel: 'tofu', naam: { nl: 'Extra', en: 'Extra' }, bron: 'categorie', toeslag: true,
        uitgezonderd: ['paksoy-7', 'kousenband-11', 'tjaptjoy-7'],
        patroon: /(gebakken tofu erbij|fried tofu)[^€]*?\(\+\s*€\s*(\d+[.,]\d\d)\)/i },
    ],
    optieOpmerking: true,

    /* 2. maak het compleet: zodra er een hoofdgerecht in het mandje zit */
    compleet: {
      hoofdCategorieen: ['geroosterd', 'chawfan', 'chawmin', 'mihoen', 'paksoy', 'kousenband', 'tjaptjoy', 'kipfilet', 'varkenshaas', 'garnalen', 'runderhaas', 'ei', 'vegetarisch'],
      max: 3,
      groepen: [
        { sleutel: 'snack', ids: ['snacks-0', 'snacks-2'], reden: { nl: 'Erbij voor de tafel', en: 'On the side' } },
        { sleutel: 'sate', ids: ['sate-0', 'sate-1'], reden: { nl: 'Saté erbij', en: 'Add some satay' } },
        { sleutel: 'soep', ids: ['soep-2', 'soep-0'], reden: { nl: 'Soep vooraf', en: 'Soup to start' } },
      ],
    },

    /* 3. tijden: de openingslogica zelf staat in bestellen.js (di t/m zo 12.00-20.00, maandag dicht,
       laatste moment 19.45; afhalen ± 20 min, bezorgen ± 45 min) */
    tijden: {
      dagen: 4,
      dicht: [1],
      piek: ['17:00', '18:45'],
      volPerDag: [1, 2],
      klaarIn: { rustig: 15, normaal: 20, druk: 30 },
      bezorgExtra: 25,
      keukenOpen: ['12:00', '20:00'],
    },

    /* 4. bestelstatus: in demo schuift de tracker versneld door (ms na plaatsen) */
    tracker: { demo: true, demoStappen: [0, 5000, 12000], klaarVoor: 3, onderwegVoor: 20, keukenVoor: 15, agendaDuur: 15 },

    /* 5. filters: "soort" combineert met OF */
    dieet: [
      { sleutel: 'vegetarisch', groep: 'soort', ikoon: 'i-bord', label: { nl: 'Vegetarisch', en: 'Vegetarian' },
        /* de vegetarische categorie en de gerechten die op de kaart "Vegetarisch" heten */
        categorieen: ['vegetarisch'], woorden: /vegetari/i,
        noot: { nl: 'Vegetarisch volgens onze kaart. Allergie of dieetwens? Zet het in je opmerking.',
                en: 'Vegetarian as marked on our menu. Allergy or dietary wish? Mention it in your note.' } },
      { sleutel: 'kip', groep: 'soort', label: { nl: 'Kip', en: 'Chicken' },
        categorieen: ['kipfilet'], woorden: /\b(kip|kipfilet|ajam|chicken)/i },
      { sleutel: 'garnalen', groep: 'soort', label: { nl: 'Garnalen', en: 'Prawns' },
        categorieen: ['garnalen'], woorden: /(garnal|prawn|shrimp)/i },
      { sleutel: 'geroosterd', groep: 'soort', ikoon: 'i-vlam', label: { nl: 'Geroosterd vlees', en: 'Roasted meats' },
        categorieen: ['geroosterd'] },
    ],

    /* 6. stempelkaart */
    stempels: { aantal: 10, ikoon: 'i-wok' },

    tekst: {
      nl: {
        sluit: 'Sluiten', voegToe: 'Voeg toe', opmerking: 'Opmerking', nietVerplicht: '(niet verplicht)',
        opmerkingVoorbeeld: 'Bijvoorbeeld: zonder ui', kiesPrecies: function (n) { return 'Kies er ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' van ' + max + ' gekozen'; }, zonderExtra: 'Zonder extra',
        compleet: 'Maak het compleet', toevoegen: function (n, p) { return n + ' toevoegen, ' + p; },
        vandaag: 'Vandaag', morgen: 'Morgen', zsm: 'Zo snel mogelijk', zsmKort: '± 20 min',
        drukte: { rustig: 'rustig', normaal: 'normaal', druk: 'druk', vol: 'vol' },
        keukenNu: function (d, m) { return 'Keuken nu ' + d + ' · klaar in ± ' + m + ' min'; },
        keukenDicht: 'Keuken nu dicht · je bestelling staat klaar op de tijd die je kiest',
        gekozen: function (t, d) { return 'Gekozen: ' + t + ' · ' + d; },
        slotLabel: function (t, d) { return t + ', ' + d; },
        stappen: ['Ontvangen', 'In de keuken', 'Klaar om af te halen'],
        statusKort: ['ontvangen', 'in de keuken', 'klaar om af te halen'],
        statusNu: function (s) { return 'Status: ' + s; },
        bon: 'Afhaalbon', bestelnummer: 'Bestelnummer', afhalen: 'Afhalen', totaal: 'Totaal',
        betalen: 'Betalen bij het afhalen, met pin of contant.',
        agenda: 'Zet in je agenda', route: 'Route', icsTitel: 'Afhalen bij Sang Lee',
        pil: function (id, s, t) { return 'Bestelling ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'Bekijk status', jouwBestelling: 'Je bestelling',
        dieetLabel: 'Filter op soort', treffers: function (n) { return n === 1 ? '1 nummer' : n + ' nummers'; },
        leeg: 'Geen gerechten die bij al deze filters passen.', wis: 'Wis filters', gv: 'glutenvrij mogelijk',
        stempelKop: "Spaar mee: bij 10 bestellingen een portie mini loempia's cadeau",
        stempelTag: 'Demo-aanbod', stempelStand: function (n, m) { return n + ' van ' + m + ' gespaard'; },
        stempelErbij: 'Er is een stempel bij gekomen',
        tijdKort: function (t) { return t.replace(':', '.'); },
        bezorg: {
          zsmKort: '± 45 min',
          keukenNu: function (d, m) { return 'Keuken nu ' + d + ' · bij je in ± ' + m + ' min'; },
          keukenDicht: 'Keuken nu dicht · we bezorgen op de tijd die je kiest',
          stappen: ['Ontvangen', 'In de keuken', 'Onderweg naar je toe'],
          statusKort: ['ontvangen', 'in de keuken', 'onderweg'],
          bon: 'Bezorgbon', afhalen: 'Bezorgen', icsTitel: 'Bezorging van Sang Lee',
          betalen: 'Betalen aan de deur, met pin of contant.',
        },
      },
      en: {
        sluit: 'Close', voegToe: 'Add', opmerking: 'Note', nietVerplicht: '(optional)',
        opmerkingVoorbeeld: 'For example: no onion', kiesPrecies: function (n) { return 'Pick ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' of ' + max + ' picked'; }, zonderExtra: 'No extra',
        compleet: 'Complete your meal', toevoegen: function (n, p) { return 'Add ' + n + ', ' + p; },
        vandaag: 'Today', morgen: 'Tomorrow', zsm: 'As soon as possible', zsmKort: '± 20 min',
        drukte: { rustig: 'quiet', normaal: 'normal', druk: 'busy', vol: 'full' },
        keukenNu: function (d, m) { return 'Kitchen ' + d + ' right now · ready in ± ' + m + ' min'; },
        keukenDicht: 'Kitchen closed right now · your order will be ready at the time you pick',
        gekozen: function (t, d) { return 'Selected: ' + t + ' · ' + d; },
        slotLabel: function (t, d) { return t + ', ' + d; },
        stappen: ['Received', 'In the kitchen', 'Ready for pickup'],
        statusKort: ['received', 'in the kitchen', 'ready for pickup'],
        statusNu: function (s) { return 'Status: ' + s; },
        bon: 'Pickup receipt', bestelnummer: 'Order number', afhalen: 'Pickup', totaal: 'Total',
        betalen: 'Pay on pickup, by card or in cash.',
        agenda: 'Add to calendar', route: 'Directions', icsTitel: 'Pick up at Sang Lee',
        pil: function (id, s, t) { return 'Order ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'View status', jouwBestelling: 'Your order',
        dieetLabel: 'Filter by type', treffers: function (n) { return n === 1 ? '1 number' : n + ' numbers'; },
        leeg: 'No dishes match all of these filters.', wis: 'Clear filters', gv: 'gluten-free possible',
        stempelKop: 'Collect stamps: a free portion of mini spring rolls after 10 orders',
        stempelTag: 'Demo offer', stempelStand: function (n, m) { return n + ' of ' + m + ' collected'; },
        stempelErbij: 'You earned a stamp',
        tijdKort: function (t) { return t; },
        bezorg: {
          zsmKort: '± 45 min',
          keukenNu: function (d, m) { return 'Kitchen ' + d + ' right now · with you in ± ' + m + ' min'; },
          keukenDicht: 'Kitchen closed right now · we deliver at the time you pick',
          stappen: ['Received', 'In the kitchen', 'On its way'],
          statusKort: ['received', 'in the kitchen', 'on its way'],
          bon: 'Delivery receipt', afhalen: 'Delivery', icsTitel: 'Delivery from Sang Lee',
          betalen: 'Pay at the door, by card or in cash.',
        },
      },
    },
  };
  /* ===================================================================== */

  /* en, en-GB, en-US: Engels als de pagina dat zegt en er Engelse teksten zijn; anders Nederlands */
  var EN = /^en/i.test(document.documentElement.lang || '') && !!CONFIG.tekst.en;
  var T = EN ? CONFIG.tekst.en : CONFIG.tekst.nl;
  var taal = EN ? 'en' : 'nl';
  function tl(o) { return o ? (o[taal] || o.nl || o.en || '') : ''; }
  var DOM = CONFIG.dom || {};
  var KALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* filter en dagen moeten al bestaan als bestellen.js ze opvraagt */
  var API = window.BestelPlus = { dagen: CONFIG.tijden.dagen, filter: null, config: CONFIG };

  function ikoon(id, extra) {
    id = (CONFIG.ikoonAlias && CONFIG.ikoonAlias[id]) || id;
    return '<svg class="ikoon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="' + CONFIG.iconen + '#' + id + '"/></svg>';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lees(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function schrijf(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* geen opslag */ } }
  function hoofdletter(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function twee(n) { return String(n).padStart(2, '0'); }
  function hhmm(d) { return twee(d.getHours()) + ':' + twee(d.getMinutes()); }
  function minuten(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  /* klein, stabiel getal uit een tekst (FNV-1a), zodat de drukte in een demo niet verspringt */
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

  function start() {
    var B = window.Bestellen;
    if (!B) return;
    var euro = B.euro;

    /* gerecht-id -> categorie, en de getoonde (vertaalde) naam uit de kaart */
    var catVan = {};
    function catId(c) { return c.id || c.key; }
    B.kaart.forEach(function (c) { c.items.forEach(function (i) { catVan[i.id] = catId(c); }); });
    var naamSel = DOM.naam || 'h3';
    var naamZonder = DOM.naamZonder || '.prijs, .badge, .tag';
    /* getoonde (vertaalde) naam: de tekst van het naamveld zonder prijs en labels */
    function naamVan(id) {
      var h = document.querySelector('.bestel-regel[data-item="' + id + '"] ' + naamSel);
      var t = h ? [].map.call(h.childNodes, function (n) { return n.nodeType === 1 && n.matches(naamZonder) ? '' : n.textContent; }).join(' ').replace(/\s+/g, ' ').trim() : '';
      return t || (B.items[id] ? B.items[id].naam : id);
    }
    /* afhalen of bezorgen: teksten uit T.bezorg gaan voor als de bestelling bezorgd wordt */
    function wijzeNu() { return B.wijze ? B.wijze() : 'afhalen'; }
    function TW(w, k) { return w === 'bezorgen' && T.bezorg && T.bezorg[k] !== undefined ? T.bezorg[k] : T[k]; }
    function extraMin(w) { return w === 'bezorgen' ? (CONFIG.tijden.bezorgExtra || 0) : 0; }
    var luifel = DOM.luifel ? '<div class="luifel klein" aria-hidden="true"></div>' : '';

    /* =================================================================
       1. keuzeblad voor gerechten met opties
       ================================================================= */
    /* bron per groep: de omschrijving (standaard), de naam, of allebei */
    function groepenVan(regel) {
      var oms = regel.querySelector('.oms');
      var omsTekst = oms ? oms.textContent : '';
      var id = regel.getAttribute('data-item');
      var naamTekst = naamVan(id);
      var cat = regel.closest('details, .menu-categorie');
      var catNoot = cat && cat.querySelector(DOM.catNoot || '.categorie-noot');
      var catTekst = catNoot ? catNoot.textContent : '';
      var lijst = [];
      CONFIG.opties.forEach(function (g) {
        if (g.uitgezonderd && g.uitgezonderd.indexOf(id) !== -1) return;
        var tekst = g.bron === 'naam' ? naamTekst : g.bron === 'alles' ? naamTekst + '. ' + omsTekst : g.bron === 'categorie' ? catTekst : omsTekst;
        var m = tekst.match(g.patroon);
        if (!m) return;
        /* vaste keuzes met een meerprijs uit de tekst, bijv. "Liever chaw fan? +€2,75" (prijs: nummer van de vanggroep) */
        if (g.keuzes) {
          lijst.push({ g: g, waarden: g.keuzes.map(function (k) { return tl(k.label); }),
            prijzen: g.keuzes.map(function (k) { return k.prijs ? parseFloat(String(m[k.prijs]).replace(',', '.')) || 0 : 0; }), aantal: 1 });
          return;
        }
        /* toeslag: één extra met een meerprijs, bijv. "Extra stuk ossenhaas +€7" -> zonder / met */
        if (g.toeslag) {
          var bedrag = parseFloat(String(m[2]).replace(',', '.'));
          if (!(bedrag > 0)) return;
          var wat = m[1].trim();
          lijst.push({ g: g, waarden: [T.zonderExtra, wat.charAt(0).toLowerCase() + wat.slice(1)], prijzen: [0, bedrag], aantal: 1 });
          return;
        }
        var ruw = g.meer ? m[2] : m[1];
        var waarden = ruw.split(/\s*,\s*|\s+(?:of|or)\s+/).map(function (w) { return w.trim().replace(/\.$/, ''); }).filter(Boolean);
        if (waarden.length < 2) return;
        lijst.push({ g: g, waarden: waarden, aantal: g.meer ? Math.min(+m[1] || 1, waarden.length) : 1 });
      });
      return lijst;
    }
    function bladExtra() {
      return [].slice.call(blad.querySelectorAll('input:checked')).reduce(function (som, i) { return som + (parseFloat(i.getAttribute('data-prijs')) || 0); }, 0);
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
        luifel +
        '<div class="bp-blad-binnen">' +
        '<div class="bp-blad-kop"><div><h2 id="bp-blad-titel">' + esc(naamVan(id)) + '</h2><p class="bp-blad-prijs">' + euro(item.prijs) + '</p></div>' +
        '<button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>';
      groepen.forEach(function (gr, gi) {
        var type = gr.aantal > 1 ? 'checkbox' : 'radio';
        var std = 0;
        if (gr.g.standaard) gr.waarden.forEach(function (w, i) { if (gr.g.standaard.test(w)) std = i; });
        html += '<fieldset class="bp-groep" data-aantal="' + gr.aantal + '"><legend>' + esc(tl(gr.g.naam)) +
          (gr.aantal > 1 ? ' <span class="bp-hint" data-bp-hint>' + T.kiesPrecies(gr.aantal) + '</span>' : '') + '</legend><div class="bp-keuzes">';
        gr.waarden.forEach(function (w, wi) {
          var aan = type === 'radio' ? wi === std : wi < gr.aantal;
          var prijs = gr.prijzen ? gr.prijzen[wi] : 0;
          html += '<label class="bp-keuze"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(w) + '"' + (prijs ? ' data-prijs="' + prijs + '"' : '') + (gr.prijzen && !prijs ? ' data-geen' : '') + (aan ? ' checked' : '') + '><span>' + esc(hoofdletter(w)) +
            (prijs ? ' <span class="bp-toeslag">+ ' + euro(prijs) + '</span>' : '') + '</span></label>';
        });
        html += '</div></fieldset>';
      });
      if (CONFIG.optieOpmerking) {
        html += '<label class="bp-opm"><span>' + T.opmerking + ' <span class="bp-optioneel">' + T.nietVerplicht + '</span></span>' +
          '<input name="bp-opm" maxlength="80" autocomplete="off" placeholder="' + esc(T.opmerkingVoorbeeld) + '"></label>';
      }
      html += '<button class="knop knop-vol bp-blad-voeg" type="submit">' + ikoon('i-plus') + ' ' + T.voegToe + ' · <span data-bp-blad-prijs>' + euro(item.prijs) + '</span></button>' +
        '</div></form>';
      blad.innerHTML = html;
      blad._groepen = groepen;
      blad._item = item;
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
      /* knopprijs inclusief toeslag */
      var knopPrijs = blad.querySelector('[data-bp-blad-prijs]');
      var item = blad._item;
      if (knopPrijs && item) knopPrijs.textContent = euro(item.prijs + bladExtra());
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
        var aan = [].slice.call(set.querySelectorAll('input:checked:not([data-geen])')).map(function (i) { return i.value; });
        if (max > 1 && aan.length !== max) { ok = false; var h = set.querySelector('[data-bp-hint]'); if (h) { h.textContent = T.kiesPrecies(max); h.classList.add('fout'); } }
        keuzes.push(aan.join(' + '));
      });
      if (!ok) return;
      var tekst = keuzes.filter(Boolean).join(', ');
      var opm = blad.querySelector('[name="bp-opm"]');
      if (opm && opm.value.trim()) tekst += ' · ' + opm.value.trim().replace(/[|]/g, '/');
      var extra = Math.round(bladExtra() * 100) / 100;
      var klaar = bladKlaar;
      sluitBlad();
      if (klaar) klaar(tekst, extra);
    });

    /* =================================================================
       2. maak het compleet
       ================================================================= */
    var stapKiezen = document.getElementById('mandje-stap-kiezen');
    var totaalWrap = document.querySelector('[data-mandje-totaal]');
    var compleet = document.createElement('div');
    compleet.className = 'bp-compleet';
    compleet.hidden = true;
    if (totaalWrap) totaalWrap.parentNode.insertBefore(compleet, totaalWrap.nextSibling);

    function idsIn(cat) {
      var c = B.kaart.filter(function (k) { return [].concat(cat).indexOf(catId(k)) !== -1; });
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
          tips.push({ id: keuze, reden: tl(g.reden) });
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
      (volgende || document.querySelector('[data-naar-afronden]')).focus();
    });
    document.addEventListener('bestel:mand', toonCompleet);

    /* =================================================================
       3. afhaaltijd-kiezer met drukte
       ================================================================= */
    var select = document.getElementById('afhaaltijd');
    var kiezer = document.createElement('div');
    kiezer.className = 'bp-tijd';
    if (select) {
      var label = document.querySelector('[data-tijd-label]');
      if (label) { label.id = label.id || 'bp-tijd-label'; kiezer.setAttribute('role', 'group'); kiezer.setAttribute('aria-labelledby', label.id); }
      select.parentNode.insertBefore(kiezer, select.nextSibling);
      select.hidden = true;
    }
    var gekozenDag = null;

    function druktePeil(dag, tijd) {
      var h = hash(dag + ' ' + tijd);
      var m = minuten(tijd);
      var piek = m >= minuten(CONFIG.tijden.piek[0]) && m <= minuten(CONFIG.tijden.piek[1]) ? 0.38 : 0;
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
      /* drukte per slot, en per dag 1 a 2 volle slots (alleen in de piek) */
      dagen.forEach(function (dag) {
        var slots = perDag[dag].filter(function (o) { return o.value !== 'zsm'; });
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
      var nuMin = nu.getHours() * 60 + nu.getMinutes();
      var ko = (CONFIG.tijden.keukenOpenPerDag && CONFIG.tijden.keukenOpenPerDag[nu.getDay()]) || CONFIG.tijden.keukenOpen;
      var open = (CONFIG.tijden.dicht || []).indexOf(nu.getDay()) === -1 && nuMin >= minuten(ko[0]) && nuMin < minuten(ko[1]);
      var keuken;
      if (open) {
        var kwartier = twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15);
        var nv = niveau(druktePeil(iso(nu), kwartier));
        keuken = '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>' + TW(wijzeNu(), 'keukenNu')(T.drukte[nv], CONFIG.tijden.klaarIn[nv] + extraMin(wijzeNu()));
      } else {
        keuken = ikoon('i-klok') + TW(wijzeNu(), 'keukenDicht');
      }

      var html = '<p class="bp-keuken">' + keuken + '</p>';
      html += '<div class="bp-dagen" role="group" aria-label="' + (EN ? 'Day' : 'Dag') + '">' + dagen.map(function (dag) {
        return '<button type="button" class="slot bp-dag" data-bp-dag="' + dag + '" aria-pressed="' + (dag === gekozenDag) + '">' + esc(dagLabel(dag)) + '</button>';
      }).join('') + '</div>';
      html += '<div class="bp-slots" role="group" aria-label="' + (EN ? 'Time' : 'Tijd') + '">' + (perDag[gekozenDag] || []).map(function (o) {
        var gekozen = o.value === select.value;
        if (o.value === 'zsm') {
          return '<button type="button" class="slot bp-slot bp-zsm" data-bp-slot="zsm" aria-pressed="' + gekozen + '">' + ikoon('i-vlam') + ' ' + T.zsm + ' <span class="bp-zsm-tijd">' + TW(wijzeNu(), 'zsmKort') + '</span></button>';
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
      html += '<p class="bp-gekozen" aria-live="polite">' + (sel ? esc(T.gekozen(sel.textContent, sel._niveau ? T.drukte[sel._niveau] : TW(wijzeNu(), 'zsmKort'))) : '') + '</p>';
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
      if (d.tijdWaarde === 'zsm' || !d.tijd) return new Date(Date.now() + (CONFIG.tijden.klaarIn.rustig + extraMin(d.wijze)) * 60000);
      return new Date(d.dag + 'T' + d.tijd + ':00');
    }
    function stapVan(t, demoAltijd) {
      var nu = Date.now(), m = new Date(t.moment).getTime();
      var klaarVoor = t.wijze === 'bezorgen' && CONFIG.tracker.onderwegVoor ? CONFIG.tracker.onderwegVoor : CONFIG.tracker.klaarVoor;
      var model = nu >= m - klaarVoor * 60000 ? 2 : nu >= m - (CONFIG.tracker.keukenVoor + extraMin(t.wijze)) * 60000 ? 1 : 0;
      /* de versnelde demo telt alleen mee als de afhaaltijd binnen het uur ligt;
         anders zou een bestelling voor morgen nu al "klaar" heten */
      var demo = (demoAltijd || (m - nu) <= 60 * 60000) ? (t.demoStap || 0) : 0;
      return Math.max(model, demo);
    }
    function momentTekst(t, klein) {
      var m = new Date(t.moment);
      var dag = dagLabel(iso(m));
      if (klein && (!EN || dag === T.vandaag || dag === T.morgen)) dag = dag.charAt(0).toLowerCase() + dag.slice(1);
      return dag + ' ' + T.tijdKort(hhmm(m));
    }
    function icsHref(t) {
      var m = new Date(t.moment);
      var eind = new Date(m.getTime() + CONFIG.tracker.agendaDuur * 60000);
      function stamp(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
      var regels = t.regels.map(function (r) { return r.aantal + 'x ' + r.naam + (r.opties ? ' (' + r.opties + ')' : ''); }).join('\\n');
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//' + CONFIG.zaak.naam + '//NL', 'BEGIN:VEVENT',
        'UID:' + t.id + '@' + CONFIG.zaak.domein,
        'DTSTART:' + stamp(m), 'DTEND:' + stamp(eind),
        'SUMMARY:' + TW(t.wijze, 'icsTitel') + ' (' + t.id + ')',
        'DESCRIPTION:' + regels.replace(/,/g, '\\,') + '\\n' + T.totaal + ' ' + euro(t.totaal).replace(/,/g, '\\,'),
        'LOCATION:' + (t.wijze === 'bezorgen' && t.adres ? t.adres : CONFIG.zaak.adres + ', ' + CONFIG.zaak.plaats).replace(/,/g, '\\,'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    }

    function trackerHtml(t) {
      var s = stapVan(t);
      var iconen = ['i-vink', 'i-vlam', 'i-tas'];
      return '<div class="bp-tracker" data-bp-tracker data-stap="' + s + '">' +
        '<div class="bp-balk" aria-hidden="true"><span class="bp-balk-vul"></span></div>' +
        '<ol class="bp-stappen">' + TW(t.wijze, 'stappen').map(function (naam, i) {
          return '<li class="bp-stap' + (i <= s ? ' gedaan' : '') + '"' + (i === s ? ' aria-current="step"' : '') + '><span class="bp-stap-bord">' + ikoon(iconen[i]) + '</span><span class="bp-stap-naam">' + naam + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="bp-status-nu" aria-live="polite">' + T.statusNu(TW(t.wijze, 'statusKort')[s]) + '</p></div>';
    }
    function bonHtml(t) {
      return '<div class="bp-bon-wrap"><div class="bp-bon">' +
        '<div class="bp-bon-kop">' + ikoon('i-logo') + '<span class="bp-bon-naam">' + esc(CONFIG.zaak.naam) + '</span><span class="bp-bon-adres">' + esc(CONFIG.zaak.adres) + ' · ' + esc(CONFIG.zaak.plaats) + '</span></div>' +
        '<p class="bp-bon-soort">' + TW(t.wijze, 'bon') + '</p>' +
        '<ul class="bp-bon-regels">' + t.regels.map(function (r) {
          return '<li><span class="bp-bon-n">' + r.aantal + '×</span><span class="bp-bon-wat">' + esc(r.toon || r.naam) + (r.opties ? '<span class="bp-bon-opt">' + esc(r.opties) + '</span>' : '') + '</span><span class="bp-bon-p">' + euro(r.prijs * r.aantal) + '</span></li>';
        }).join('') + '</ul>' +
        (t.korting ? '<p class="bp-bon-korting"><span>' + T.korting + '</span><span>− ' + euro(t.korting) + '</span></p>' : '') +
        '<p class="bp-bon-totaal"><span>' + T.totaal + '</span><span>' + euro(t.totaal) + '</span></p>' +
        '<dl class="bp-bon-meta"><div><dt>' + T.bestelnummer + '</dt><dd>' + esc(t.id) + '</dd></div><div><dt>' + TW(t.wijze, 'afhalen') + '</dt><dd>' + esc(momentTekst(t)) + '</dd></div></dl>' +
        (t.wijze === 'bezorgen' && t.adres ? '<p class="bp-bon-adres-gast">' + ikoon('i-pin') + esc(t.adres) + '</p>' : '') +
        '<p class="bp-bon-voet">' + TW(t.wijze, 'betalen') + '</p>' +
        '</div></div>';
    }
    function actiesHtml(t) {
      var bezorg = t.wijze === 'bezorgen';
      return '<div class="bp-acties' + (bezorg ? ' enkel' : '') + '">' +
        '<a class="knop knop-lijn" href="' + icsHref(t) + '" download="' + CONFIG.zaak.domein.split('.')[0] + (bezorg ? '-bezorging' : '-afhalen') + '.ics">' + ikoon('i-kalender') + ' ' + T.agenda + '</a>' +
        (bezorg ? '' : '<a class="knop knop-lijn" href="' + routeUrl + '" target="_blank" rel="noopener">' + ikoon('i-pin') + ' ' + T.route + '</a>') + '</div>';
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
      tr.querySelector('.bp-status-nu').textContent = T.statusNu(TW(t.wijze, 'statusKort')[s]);
    }

    var stapKlaar = document.getElementById('mandje-stap-klaar');
    var klaarPlek = document.createElement('div');
    klaarPlek.className = 'bp-klaar';
    if (stapKlaar) {
      var account = stapKlaar.querySelector('[data-account-plek-klaar]');
      stapKlaar.insertBefore(klaarPlek, account || null);
    }
    var demoTimers = [];

    document.addEventListener('bestel:geplaatst', function (e) {
      var d = e.detail;
      var t = {
        id: d.id, totaal: d.totaal, korting: d.korting || 0, wijze: d.wijze || 'afhalen', adres: d.wijze === 'bezorgen' ? [d.adres, d.postcode].filter(Boolean).join(', ') : '', moment: afhaalMoment(d).toISOString(), geplaatst: new Date().toISOString(), demoStap: 0,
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
      var mandje = document.getElementById('mandje');
      if (mandje) {
        mandje.scrollTop = 0;
        /* onder de sticky header uitlijnen; op desktop staat het sticky mandje meestal al in beeld */
        var top = mandje.getBoundingClientRect().top;
        if (top < 90 || top > window.innerHeight * 0.6) window.scrollTo({ top: top + window.scrollY - 110, behavior: KALM ? 'auto' : 'smooth' });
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
      var doel = (DOM.pil && document.querySelector(DOM.pil)) || document.querySelector('.pagina-kop .wrap') || document.querySelector('main');
      if (!doel) return;
      var pil = document.createElement('div');
      pil.className = 'bp-pil';
      pil.setAttribute('role', 'status');
      pil.innerHTML = '<span class="bp-pil-ikoon">' + ikoon('i-tas-klok') + '</span><span class="bp-pil-tekst">' + esc(T.pil(t.id, TW(t.wijze, 'statusKort')[stapVan(t)], momentTekst(t, true))) + '</span>' +
        '<button type="button" class="bp-pil-knop" data-bp-pil-open>' + T.pilKnop + ikoon('i-pijl') + '</button>';
      doel.insertBefore(pil, doel.firstChild);
      pil.querySelector('[data-bp-pil-open]').addEventListener('click', function () {
        dialoog.innerHTML = luifel + '<div class="bp-dialoog-binnen">' +
          '<div class="bp-blad-kop"><h2 id="bp-dialoog-titel">' + T.jouwBestelling + '</h2><button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>' +
          trackerHtml(t) + bonHtml(t) + actiesHtml(t) + '</div>';
        dialoog.showModal ? dialoog.showModal() : dialoog.setAttribute('open', '');
        var sluit = dialoog.querySelector('[data-bp-sluit]');
        if (sluit) sluit.focus();
        clearInterval(dialoogTimer);
        dialoogTimer = setInterval(function () { werkTrackerBij(dialoog, lees(CONFIG.opslag.tracker) || t); }, 20000);
      });
    }
    toonPil();

    /* =================================================================
       5. dieetfilters
       ================================================================= */
    var balk = document.querySelector(DOM.balk || '.bestel-balk');
    var actief = {};
    var dieetEl = document.createElement('div');
    dieetEl.className = 'bp-dieet';
    dieetEl.setAttribute('role', 'group');
    dieetEl.setAttribute('aria-label', T.dieetLabel);
    dieetEl.innerHTML = CONFIG.dieet.map(function (f) {
      return '<button type="button" class="chip bp-dieet-chip" data-bp-dieet="' + f.sleutel + '" aria-pressed="false">' + (f.ikoon ? ikoon(f.ikoon) : '') + ikoon('i-vink', 'bp-vink') + '<span>' + tl(f.label) + '</span></button>';
    }).join('') + '<span class="bp-treffers" aria-live="polite" data-bp-treffers></span>';
    var leegEl = document.createElement('div');
    leegEl.className = 'bp-leeg';
    leegEl.hidden = true;
    leegEl.innerHTML = '<p>' + T.leeg + '</p><button type="button" class="knop knop-lijn" data-bp-wis>' + T.wis + '</button>';
    var nootEl = document.createElement('p');
    nootEl.className = 'bp-dieet-noot';
    nootEl.hidden = true;
    if (balk) {
      var dieetNa = DOM.dieetNa && balk.querySelector(DOM.dieetNa);
      if (dieetNa) dieetNa.parentNode.insertBefore(dieetEl, dieetNa.nextSibling); else balk.appendChild(dieetEl);
      /* noot en lege staat: standaard onder de categoriechips, of bovenaan een eigen plek (DOM.meldingen) */
      var meldPlek = DOM.meldingen && document.querySelector(DOM.meldingen);
      if (meldPlek) {
        meldPlek.insertBefore(leegEl, meldPlek.firstChild);
        meldPlek.insertBefore(nootEl, leegEl);
      } else {
        var lint = document.querySelector(DOM.lint || '.chip-lint');
        var na = lint || balk;
        na.parentNode.insertBefore(nootEl, na.nextSibling);
        nootEl.parentNode.insertBefore(leegEl, nootEl.nextSibling);
      }
    }
    /* GV-badges op de afhaalkaart, zoals op de restaurantkaart */
    CONFIG.dieet.forEach(function (f) {
      if (!f.markeer || !f.ids) return;
      f.ids.forEach(function (id) {
        var h = document.querySelector('.bestel-regel[data-item="' + id + '"] ' + naamSel);
        if (h && !h.querySelector('.badge')) h.insertAdjacentHTML('beforeend', '<span class="badge gv" title="' + T.gv + '">GV</span>');
      });
    });

    function past(f, r, cat) {
      var id = r.getAttribute('data-item');
      var catId = (cat.id || '').replace(/^bestel-/, '');
      return (f.categorieen && f.categorieen.indexOf(catId) !== -1) ||
        (f.ids && f.ids.indexOf(id) !== -1) ||
        (f.badge && r.querySelector(f.badge)) ||
        (f.woorden && f.woorden.test(r.getAttribute('data-zoektekst') || '')) ||
        /* eigenschap uit de kaartdata (bijv. veg: true, pittig: 1), alleen als de zaak die zelf aangeeft */
        (f.veld && B.items[id] && !!B.items[id][f.veld]);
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
      var noten = aan.filter(function (f) { return f.noot; }).map(function (f) { return tl(f.noot); });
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
      var zoek = document.querySelector('[data-bestel-zoek]');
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
        '<ol class="bp-vakjes" style="--bp-vakjes:' + max + '" aria-label="' + esc(T.stempelStand(gevuld, max)) + '">' + vakjes + '</ol>' +
        '<p class="bp-stempel-stand"' + (vers ? ' aria-live="polite"' : '') + '>' + (vers ? T.stempelErbij + ' · ' : '') + T.stempelStand(gevuld, max) + '</p></div>';
    }
    var stempelPlek = document.createElement('div');
    stempelPlek.className = 'bp-stempel-plek';
    if (stapKiezen) stapKiezen.appendChild(stempelPlek);
    function toonStempels() {
      var st = lees(CONFIG.opslag.stempels) || { n: 0 };
      stempelPlek.innerHTML = stempelHtml(st.n || 0, false);
    }
    toonStempels();

    toonCompleet();

    /* ?add=<id> (bijv. vanaf de homepage) zette het gerecht al zonder keuze in het mandje;
       heeft het opties, vraag ze dan alsnog en vervang de regel door die met de keuze */
    var add = DOM.addParam ? new URLSearchParams(location.search).get(DOM.addParam) : null;
    var addRegel = add && document.querySelector('.bestel-regel[data-item="' + add + '"]');
    if (addRegel && B.mand()[add] && API.heeftOpties(addRegel)) {
      setTimeout(function () {
        API.kies(addRegel, function (opties) {
          if (!opties) return;
          B.voeg(add, -1);
          B.voeg(B.sleutelMet(add, opties), 1);
        }, addRegel.querySelector('[data-plus]'));
      }, 350);
    }
  }

  if (window.Bestellen) start();
  else document.addEventListener('bestel:klaar', start, { once: true });
})();
