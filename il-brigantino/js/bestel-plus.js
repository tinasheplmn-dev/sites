/* Bestel-plus, powered by Mettafel: zes uitbreidingen op het bestelsysteem.
   1. keuzeblad voor gerechten met opties (saus, bakwijze, smaken, pittigheid), met meerprijs
   2. "Maak het compleet": aanbevelingen in het mandje
   3. visuele tijdkiezer met drukte-indicator (synchroniseert de verborgen <select>)
   4. bon + live bestelstatus na het plaatsen, agenda-bestand, route, pil-balkje bij terugkomst
   5. dieetfilters naast de zoekbalk
   6. stempelkaart in het mandje
   Hergebruik bij een ander restaurant: alleen CONFIG hieronder aanpassen (inclusief het
   dom-blok met selectors voor de bestelpagina van die site). De module leunt op
   window.Bestellen (js/bestellen.js) en de events bestel:mand, bestel:tijden, bestel:gefilterd
   en bestel:geplaatst. Fail-open: zonder window.Bestellen of zonder JavaScript doet deze
   module niets en blijft de gewone bestelflow werken. */
(function () {
  'use strict';

  /* =====================================================================
     CONFIG: dit is het enige deel dat per restaurant verschilt
     ===================================================================== */
  var CONFIG = {
    zaak: {
      naam: 'Il Brigantino',
      adres: 'Hinthamerstraat 122',
      plaats: "5211 MT 's-Hertogenbosch",
      telefoon: '073 613 2657',
      domein: 'pizza-brigantino.nl',
    },
    iconen: 'assets/iconen.svg',
    /* module-iconen die in deze sprite een andere naam hebben */
    ikoonMap: { 'i-logo': 'i-schip', 'i-tas-klok': 'i-klok', 'i-bezorg': 'i-scooter' },
    opslag: { tracker: 'brigantino-tracker', stempels: 'brigantino-stempels' },

    /* adapter: waar de module op de bestelpagina van deze site inhaakt */
    dom: {
      naam: '.naam',                    /* gerechtnaam binnen .bestel-regel (eerste tekstknoop) */
      oms: '.oms',
      pil: '[data-hero]',               /* statuspil bovenaan de pagina */
      balk: '.bestel-balk .wrap',       /* dieetchips naast zoeken en categorieën */
      nootIn: '.bestel-menu',           /* dieetnoot en lege staat boven de kaart */
      chipKlasse: 'bp-chip',
    },

    /* 1. opties. Vaste keuzes (keuzes) gelden voor gerechten waarvan naam of omschrijving
       op het patroon past; de kaart zelf noemt geen keuzes in de omschrijvingen.
       Een meerprijs kan per keuze met { nl, en, extra }. */
    opties: [
      { sleutel: 'bakwijze', naam: { nl: 'Bakwijze', en: 'Cooked' }, categorieen: ['carne'],
        patroon: /ossenhaas|entrecote|entrecôte|tenderloin/i,
        keuzes: [{ nl: 'rare', en: 'rare' }, { nl: 'medium', en: 'medium' }, { nl: 'well done', en: 'well done' }], standaard: /^medium$/i },
    ],
    optieOpmerking: true,

    /* 2. maak het compleet: zodra er een hoofdgerecht in het mandje zit */
    compleet: {
      hoofdCategorieen: ['pasta-al-forno', 'pasta', 'pasta-fresca', 'risotto', 'carne', 'pesce', 'pizza'],
      max: 2,
      groepen: [
        { sleutel: 'vooraf', categorie: ['antipasto-freddo', 'antipasto-caldo'], ids: ['antipasto-caldo-0', 'antipasto-freddo-0'],
          bij: { pizza: 'antipasto-freddo-0' },
          reden: { nl: 'Om te delen, vooraf', en: 'To share, before the main' } },
        { sleutel: 'dolce', categorie: 'dolce', ids: ['dolce-5', 'dolce-7', 'dolce-0'],
          reden: { nl: 'Huisgemaakt, voor na het eten', en: 'Homemade, for afterwards' } },
      ],
    },

    /* 3. tijden: de openingslogica zelf staat in bestellen.js (wo t/m zo, 17.00-21.45, 25 min) */
    tijden: {
      dagen: 4,                      /* zoveel open dagen als dagchip */
      openDagen: [0, 3, 4, 5, 6],    /* wo t/m zo */
      piek: ['18:00', '19:30'],      /* drukker tussen deze tijden */
      volPerDag: [1, 2],             /* min en max aantal volle slots per dag (deterministisch) */
      klaarIn: { rustig: 25, normaal: 30, druk: 40 },
      bezorgExtra: 20,               /* bezorgen: ± 45 min bij een rustige keuken, zoals bestellen.js zegt */
      keukenOpen: ['17:00', '22:00'],
    },

    /* 4. bestelstatus: in demo schuift de tracker versneld door (ms na plaatsen) */
    tracker: { demo: true, demoStappen: [0, 5000, 12000], klaarVoor: 5, keukenVoor: 25, agendaDuur: 15 },

    /* 5. filters: "soort" combineert met OF, "dieet" met EN. De kaart markeert geen
       diëten; de filters lezen alleen de ingrediënten uit naam en omschrijving. */
    dieet: [
      { sleutel: 'zonder', groep: 'soort', label: { nl: 'Zonder vlees of vis', en: 'No meat or fish' },
        woorden: /./, nietIds: ['antipasto-freddo-4', 'pizza-14'],
        niet: /vlees|rund|carpaccio|vitello|tonnato|gamberoni|kalf|ham\b|hamsaus|spek|salami|mortadella|parmaham|ossenhaas|entrecote|gehakt|ossobuco|vis|zalm|tonijn|gamba|garnal|mossel|venusschelp|langoustine|kreeft|zeevrucht|kabeljauw|tong|dorade|sardine|ansjovis|scampi|beef|veal|bacon|tenderloin|entrecôte|minced|fish|salmon|tuna|prawn|shrimp|mussel|clam|lobster|seafood|cod\b|sole\b|sea bream|anchov/i,
        noot: { nl: 'Op basis van de ingrediënten op de kaart. Eet je strikt vegetarisch, zet het in je opmerking of bel ons even.',
                en: 'Based on the ingredients on the menu. If you eat strictly vegetarian, mention it in your note or give us a call.' } },
      { sleutel: 'vis', groep: 'soort', label: { nl: 'Vis en zeevruchten', en: 'Fish and seafood' },
        categorieen: ['pesce'], woorden: /\b(vis|zalm|tonijn|tonnato|gamba|garnal|mossel|venusschelp|langoustine|kreeft|zeevrucht|kabeljauw|tongfilet|dorade|sardine|ansjovis|scampi|fish|salmon|tuna|prawn|shrimp|mussel|clam|langoustine|lobster|seafood|cod|sole|sea bream|sardine|anchov)/i },
      { sleutel: 'vlees', groep: 'soort', label: { nl: 'Vlees', en: 'Meat' },
        categorieen: ['carne'], woorden: /(vlees|rund|kalf|carpaccio|vitello|\bham\b|spek|salami|mortadella|parmaham|ossenhaas|entrecote|gehakt|beef|veal|bacon|tenderloin|entrecôte|minced)/i },
      { sleutel: 'pikant', groep: 'dieet', ikoon: 'i-vlam', label: { nl: 'Pikant', en: 'Spicy' },
        woorden: /pikant|pittig|spicy/i },
    ],

    /* 6. stempelkaart */
    stempels: { aantal: 8, ikoon: 'i-pizza' },

    tekst: {
      nl: {
        sluit: 'Sluiten', voegToe: 'Voeg toe', opmerking: 'Opmerking', nietVerplicht: '(niet verplicht)',
        opmerkingVoorbeeld: 'Bijvoorbeeld: saus apart', kiesPrecies: function (n) { return 'Kies er ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' van ' + max + ' gekozen'; },
        compleet: 'Maak het compleet', toevoegen: function (n, p) { return n + ' toevoegen, ' + p; },
        vandaag: 'Vandaag', morgen: 'Morgen', dag: 'Dag', tijd: 'Tijd', zsm: 'Zo snel mogelijk', zsmKort: '± 25 min',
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
        agenda: 'Zet in je agenda', route: 'Route', icsTitel: 'Afhalen bij Il Brigantino',
        pil: function (id, s, t) { return 'Bestelling ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'Bekijk status', jouwBestelling: 'Je bestelling',
        dieetLabel: 'Filter de kaart', treffers: function (n) { return n === 1 ? '1 gerecht' : n + ' gerechten'; },
        leeg: 'Geen gerechten die bij al deze filters passen.', wis: 'Wis filters',
        stempelKop: 'Spaar mee: bij 8 bestellingen een pizza naar keuze cadeau',
        stempelTag: 'Demo-aanbod', stempelStand: function (n, m) { return n + ' van ' + m + ' gespaard'; },
        stempelErbij: 'Er is een stempel bij gekomen',
        tijdKort: function (t) { return t.replace(':', '.'); },
        /* bij bezorgen vervangen deze teksten de afhaalteksten */
        bezorgen: {
          zsmKort: '± 45 min',
          keukenNu: function (d, m) { return 'Keuken nu ' + d + ' · bij je in ± ' + m + ' min'; },
          keukenDicht: 'Keuken nu dicht · we bezorgen op de tijd die je kiest',
          stappen: ['Ontvangen', 'In de keuken', 'Onderweg naar je toe'],
          statusKort: ['ontvangen', 'in de keuken', 'onderweg'],
          bon: 'Bezorgbon', afhalen: 'Bezorgen', betalen: 'Betalen aan de deur, met pin of contant.',
          agenda: 'Zet in je agenda', icsTitel: 'Bezorging van Il Brigantino',
        },
      },
      en: {
        sluit: 'Close', voegToe: 'Add', opmerking: 'Note', nietVerplicht: '(optional)',
        opmerkingVoorbeeld: 'For example: sauce on the side', kiesPrecies: function (n) { return 'Pick ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' of ' + max + ' picked'; },
        compleet: 'Complete your meal', toevoegen: function (n, p) { return 'Add ' + n + ', ' + p; },
        vandaag: 'Today', morgen: 'Tomorrow', dag: 'Day', tijd: 'Time', zsm: 'As soon as possible', zsmKort: '± 25 min',
        drukte: { rustig: 'quiet', normaal: 'normal', druk: 'busy', vol: 'full' },
        keukenNu: function (d, m) { return 'Kitchen ' + d + ' right now · ready in ± ' + m + ' min'; },
        keukenDicht: 'Kitchen closed right now · your order will be ready at the time you pick',
        gekozen: function (t, d) { return 'Selected: ' + t + ' · ' + d; },
        slotLabel: function (t, d) { return t + ', ' + d; },
        stappen: ['Received', 'In the kitchen', 'Ready for collection'],
        statusKort: ['received', 'in the kitchen', 'ready for collection'],
        statusNu: function (s) { return 'Status: ' + s; },
        bon: 'Collection receipt', bestelnummer: 'Order number', afhalen: 'Collection', totaal: 'Total',
        betalen: 'Pay on collection, by card or in cash.',
        agenda: 'Add to calendar', route: 'Directions', icsTitel: 'Collect at Il Brigantino',
        pil: function (id, s, t) { return 'Order ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'View status', jouwBestelling: 'Your order',
        dieetLabel: 'Filter the menu', treffers: function (n) { return n === 1 ? '1 dish' : n + ' dishes'; },
        leeg: 'No dishes match all of these filters.', wis: 'Clear filters',
        stempelKop: 'Collect stamps: a free pizza of your choice after 8 orders',
        stempelTag: 'Demo offer', stempelStand: function (n, m) { return n + ' of ' + m + ' collected'; },
        stempelErbij: 'You earned a stamp',
        tijdKort: function (t) { return t; },
        bezorgen: {
          zsmKort: '± 45 min',
          keukenNu: function (d, m) { return 'Kitchen ' + d + ' right now · with you in ± ' + m + ' min'; },
          keukenDicht: 'Kitchen closed right now · we deliver at the time you pick',
          stappen: ['Received', 'In the kitchen', 'On its way'],
          statusKort: ['received', 'in the kitchen', 'on its way'],
          bon: 'Delivery receipt', afhalen: 'Delivery', betalen: 'Pay at the door, by card or in cash.',
          agenda: 'Add to calendar', icsTitel: 'Delivery from Il Brigantino',
        },
      },
    },
  };
  /* ===================================================================== */

  var EN = /^en/i.test(document.documentElement.lang || '');
  var T = EN ? CONFIG.tekst.en : CONFIG.tekst.nl;
  var taal = EN ? 'en' : 'nl';
  var KALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DOM = CONFIG.dom || {};

  /* filter en dagen moeten al bestaan als bestellen.js ze opvraagt */
  var API = window.BestelPlus = { dagen: CONFIG.tijden.dagen, filter: null, config: CONFIG };

  function ikoon(id, extra) {
    var echt = (CONFIG.ikoonMap && CONFIG.ikoonMap[id]) || id;
    return '<svg class="ikoon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="' + CONFIG.iconen + '#' + echt + '"/></svg>';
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
  /* teksten voor bezorgen leggen we over de afhaalteksten heen */
  function tekstVoor(wijze) {
    if (wijze !== 'bezorgen' || !T.bezorgen) return T;
    var t = {};
    Object.keys(T).forEach(function (k) { t[k] = T[k]; });
    Object.keys(T.bezorgen).forEach(function (k) { t[k] = T.bezorgen[k]; });
    return t;
  }

  function start() {
    var B = window.Bestellen;
    if (!B) return;
    var euro = B.euro;
    function wijzeNu() { return B.wijze ? B.wijze() : 'afhalen'; }

    /* gerecht-id -> categorie, en de getoonde (vertaalde) naam uit de kaart */
    var catVan = {};
    B.kaart.forEach(function (c) { c.items.forEach(function (i) { catVan[i.id] = c.id || c.key; }); });
    function regelVan(id) { return document.querySelector('.bestel-regel[data-item="' + id + '"]'); }
    function naamVan(id) {
      /* dom.naam: false = altijd de naam uit de kaartdata (bijv. als de regel alleen een maat toont) */
      var r = DOM.naam === false ? null : regelVan(id);
      var h = r && r.querySelector(DOM.naam || 'h3');
      var t = h && h.childNodes[0] ? h.childNodes[0].textContent.trim() : '';
      return t || (B.items[id] ? B.items[id].naam : id);
    }
    function meerVan(w) { return w && typeof w === 'object' ? (+w.extra || 0) : 0; }
    function tekstVan(w) { return w && typeof w === 'object' ? (w[taal] || w.nl) : w; }

    /* =================================================================
       1. keuzeblad voor gerechten met opties
       ================================================================= */
    function groepenVan(regel) {
      var id = regel.getAttribute('data-item');
      var oms = DOM.oms ? regel.querySelector(DOM.oms) : regel.querySelector('.oms');
      var tekst = oms ? oms.textContent : '';
      var zoek = (regel.getAttribute('data-zoektekst') || '') + ' ' + tekst;
      var lijst = [];
      CONFIG.opties.forEach(function (g) {
        if (g.niet && g.niet.test(zoek)) return;
        if (g.keuzes) {
          /* vaste keuzes: geldt voor de genoemde ids, of voor gerechten in de genoemde
             categorieen waarvan naam of omschrijving op het patroon past */
          var opId = g.ids && g.ids.indexOf(id) !== -1;
          var opCat = (g.patroon || g.categorieen) &&
            (!g.categorieen || g.categorieen.indexOf(catVan[id]) !== -1) && (!g.patroon || g.patroon.test(zoek));
          if (!opId && !opCat) return;
          var vast = g.keuzes.map(function (w) { return { tekst: tekstVan(w), extra: meerVan(w) }; });
          lijst.push({ g: g, waarden: vast, aantal: g.meer ? Math.min(g.meer, vast.length) : 1 });
          return;
        }
        /* keuzes uit de omschrijving zelf, bijv. "Saus naar keuze: pepersaus of champignonsaus" */
        if (g.ids && g.ids.indexOf(id) === -1) return;
        if (g.categorieen && g.categorieen.indexOf(catVan[id]) === -1) return;
        var m = tekst.match(g.patroon);
        if (!m) return;
        var ruw = g.meer ? m[2] : m[1];
        var waarden = ruw.split(/\s*,\s*|\s+(?:of|or)\s+/).map(function (w) { return w.trim().replace(/\.$/, ''); }).filter(Boolean)
          .map(function (w) { return { tekst: w, extra: 0 }; });
        if (waarden.length < 2) return;
        lijst.push({ g: g, waarden: waarden, aantal: g.meer ? Math.min(+m[1] || 1, waarden.length) : 1 });
      });
      return lijst;
    }
    API.heeftOpties = function (regel) { return groepenVan(regel).length > 0; };

    var blad = document.createElement('dialog');
    blad.className = 'bp-blad';
    blad.setAttribute('aria-labelledby', 'bp-blad-titel');
    document.body.appendChild(blad);
    var bladKlaar = null, bladTerug = null, bladPrijs = 0;

    function waardeVan(w) { return w.tekst + (w.extra ? ' (+ ' + euro(w.extra) + ')' : ''); }
    function bladTotaal() {
      var som = bladPrijs;
      blad.querySelectorAll('input:checked').forEach(function (i) { som += +i.getAttribute('data-extra') || 0; });
      return Math.round(som * 100) / 100;
    }
    function werkBladPrijsBij() {
      var p = blad.querySelector('[data-bp-blad-prijs]');
      if (p) p.textContent = euro(bladTotaal());
    }

    API.kies = function (regel, klaar, knop) {
      var id = regel.getAttribute('data-item');
      var item = B.items[id];
      var groepen = groepenVan(regel);
      bladKlaar = klaar; bladTerug = knop; bladPrijs = item.prijs;
      var html = '<form method="dialog" class="bp-blad-form" novalidate>' +
        '<div class="bp-blad-binnen">' +
        '<div class="bp-blad-kop"><div><h2 id="bp-blad-titel">' + esc(naamVan(id)) + '</h2><p class="bp-blad-prijs">' + euro(item.prijs) + '</p></div>' +
        '<button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>';
      groepen.forEach(function (gr, gi) {
        var type = gr.aantal > 1 ? 'checkbox' : 'radio';
        var std = 0;
        if (gr.g.standaard) gr.waarden.forEach(function (w, i) { if (gr.g.standaard.test(w.tekst)) std = i; });
        html += '<fieldset class="bp-groep" data-aantal="' + gr.aantal + '"><legend>' + esc(gr.g.naam[taal]) +
          (gr.aantal > 1 ? ' <span class="bp-hint" data-bp-hint>' + T.kiesPrecies(gr.aantal) + '</span>' : '') + '</legend><div class="bp-keuzes">';
        gr.waarden.forEach(function (w, wi) {
          var aan = type === 'radio' ? wi === std : wi < gr.aantal;
          html += '<label class="bp-keuze"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(waardeVan(w)) + '" data-extra="' + (w.extra || 0) + '"' + (aan ? ' checked' : '') + '>' +
            '<span>' + esc(hoofdletter(w.tekst)) + (w.extra ? ' <small class="bp-meer">+ ' + euro(w.extra) + '</small>' : '') + '</span></label>';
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
      werkBladPrijsBij();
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
      if (set && e.target.type === 'checkbox') {
        var max = +set.getAttribute('data-aantal');
        var aan = [].slice.call(set.querySelectorAll('input:checked'));
        if (aan.length > max) {
          var oud = aan.filter(function (i) { return i !== e.target; })[0];
          if (oud) oud.checked = false;
        }
        var hint = set.querySelector('[data-bp-hint]');
        if (hint) hint.textContent = T.kiesNog(set.querySelectorAll('input:checked').length, max);
      }
      werkBladPrijsBij();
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
      /* | is het scheidingsteken in de mandsleutel, € zou als meerprijs gelezen kunnen worden */
      if (opm && opm.value.trim()) tekst += ' · ' + opm.value.trim().replace(/[|€]/g, '/');
      var klaar = bladKlaar;
      sluitBlad();
      if (klaar) klaar(tekst);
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
      var lijst = [];
      B.kaart.forEach(function (k) { if ([].concat(cat).indexOf(k.id || k.key) !== -1) k.items.forEach(function (i) { lijst.push(i.id); }); });
      return lijst;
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
          if (g.alleenBij && !g.alleenBij.some(function (c) { return cats.indexOf(c) !== -1; })) return;
          var kandidaten = (g.ids ? g.ids : idsIn(g.categorie)).filter(function (id) { return B.items[id] && regelVan(id); });
          if (!kandidaten.length) return;
          /* al iets uit deze groep (of uit de categorie van de groep) in het mandje: geen tip */
          if (kandidaten.some(function (id) { return inMand[id]; })) return;
          if (g.categorie && [].concat(g.categorie).some(function (c) { return cats.indexOf(c) !== -1; })) return;
          var keuze = (g.bij && g.bij[hoofd] && B.items[g.bij[hoofd]]) ? g.bij[hoofd] : kandidaten[0];
          tips.push({ id: keuze, reden: g.reden ? g.reden[taal] : '' });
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
      var id = k.getAttribute('data-bp-tip');
      var r = regelVan(id);
      /* een suggestie met opties (bijv. saus) gaat ook langs het keuzeblad */
      if (r && API.heeftOpties(r)) { API.kies(r, function (o) { B.voeg(B.sleutelMet(id, o), 1); }, document.querySelector('[data-naar-afronden]')); return; }
      B.voeg(id, 1);
      var volgende = compleet.querySelector('[data-bp-tip]');
      (volgende || document.querySelector('[data-naar-afronden]')).focus();
    });
    document.addEventListener('bestel:mand', toonCompleet);

    /* =================================================================
       3. tijdkiezer met drukte
       ================================================================= */
    var select = document.getElementById(DOM.tijdSelect || 'afhaaltijd');
    var kiezer = document.createElement('div');
    kiezer.className = 'bp-tijd';
    if (select) {
      var label = document.querySelector('[data-tijd-label]') || document.querySelector('label[for="' + select.id + '"]');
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
    function klaarIn(nv, wijze) { return CONFIG.tijden.klaarIn[nv] + (wijze === 'bezorgen' ? (CONFIG.tijden.bezorgExtra || 0) : 0); }

    function dagLabel(iso) {
      var d = new Date(iso + 'T12:00:00');
      var nu = new Date(); nu.setHours(12, 0, 0, 0);
      var verschil = Math.round((d - nu) / 86400000);
      if (verschil === 0) return T.vandaag;
      if (verschil === 1) return T.morgen;
      return hoofdletter(d.toLocaleDateString(EN ? 'en-GB' : 'nl-NL', { weekday: 'short', day: 'numeric' }).replace('.', ''));
    }
    function keukenOpen(nu) {
      var nuMin = nu.getHours() * 60 + nu.getMinutes();
      var dagen = CONFIG.tijden.openDagen || [0, 1, 2, 3, 4, 5, 6];
      var open = minuten(CONFIG.tijden.keukenOpen[0]), dicht = minuten(CONFIG.tijden.keukenOpen[1]);
      if (dicht > open) return dagen.indexOf(nu.getDay()) !== -1 && nuMin >= open && nuMin < dicht;
      /* open tot na middernacht: de nacht hoort bij de openingsdag ervoor */
      return (dagen.indexOf(nu.getDay()) !== -1 && nuMin >= open) || (dagen.indexOf((nu.getDay() + 6) % 7) !== -1 && nuMin < dicht);
    }

    function bouwKiezer() {
      if (!select) return;
      var TW = tekstVoor(wijzeNu());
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
      if (!select.value || !select.selectedOptions[0] || select.selectedOptions[0].disabled) {
        var vrij = opties.filter(function (o) { return !o.disabled; })[0];
        if (vrij) select.value = vrij.value;
      }
      var huidig = select.selectedOptions[0];
      if (!gekozenDag || !perDag[gekozenDag]) gekozenDag = huidig ? huidig.getAttribute('data-dag') : dagen[0];

      /* live keukenregel */
      var nu = new Date();
      var keuken;
      if (keukenOpen(nu)) {
        var kwartier = twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15);
        var nv = niveau(druktePeil(iso(nu), kwartier));
        keuken = '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>' + TW.keukenNu(T.drukte[nv], klaarIn(nv, wijzeNu()));
      } else {
        keuken = ikoon('i-klok') + TW.keukenDicht;
      }

      var html = '<p class="bp-keuken">' + keuken + '</p>';
      html += '<div class="bp-dagen" role="group" aria-label="' + T.dag + '">' + dagen.map(function (dag) {
        return '<button type="button" class="slot bp-dag" data-bp-dag="' + dag + '" aria-pressed="' + (dag === gekozenDag) + '">' + esc(dagLabel(dag)) + '</button>';
      }).join('') + '</div>';
      html += '<div class="bp-slots" role="group" aria-label="' + T.tijd + '">' + (perDag[gekozenDag] || []).map(function (o) {
        var gekozen = o.value === select.value;
        if (o.value === 'zsm') {
          return '<button type="button" class="slot bp-slot bp-zsm" data-bp-slot="zsm" aria-pressed="' + gekozen + '">' + ikoon('i-vlam') + ' ' + T.zsm + ' <span class="bp-zsm-tijd">' + TW.zsmKort + '</span></button>';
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
      html += '<p class="bp-gekozen" aria-live="polite">' + (sel ? esc(T.gekozen(sel.textContent, sel._niveau ? T.drukte[sel._niveau] : TW.zsmKort)) : '') + '</p>';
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
      if (d.tijdWaarde === 'zsm' || !d.tijd) return new Date(Date.now() + klaarIn('rustig', d.wijze) * 60000);
      return new Date(d.dag + 'T' + d.tijd + ':00');
    }
    function stapVan(t, demoAltijd) {
      var nu = Date.now(), m = new Date(t.moment).getTime();
      var model = nu >= m - CONFIG.tracker.klaarVoor * 60000 ? 2 : nu >= m - CONFIG.tracker.keukenVoor * 60000 ? 1 : 0;
      /* de versnelde demo telt alleen mee als de tijd binnen het uur ligt;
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
      var TW = tekstVoor(t.wijze);
      var m = new Date(t.moment);
      var eind = new Date(m.getTime() + CONFIG.tracker.agendaDuur * 60000);
      function stamp(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
      var regels = t.regels.map(function (r) { return r.aantal + 'x ' + r.naam + (r.opties ? ' (' + r.opties + ')' : ''); }).join('\\n');
      var plek = t.wijze === 'bezorgen' && t.adres ? t.adres : CONFIG.zaak.adres + ', ' + CONFIG.zaak.plaats;
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//' + CONFIG.zaak.naam + '//NL', 'BEGIN:VEVENT',
        'UID:' + t.id + '@' + CONFIG.zaak.domein,
        'DTSTART:' + stamp(m), 'DTEND:' + stamp(eind),
        'SUMMARY:' + TW.icsTitel + ' (' + t.id + ')',
        'DESCRIPTION:' + regels.replace(/,/g, '\\,') + '\\n' + T.totaal + ' ' + euro(t.totaal).replace(/,/g, '\\,'),
        'LOCATION:' + plek.replace(/,/g, '\\,'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    }

    function trackerHtml(t) {
      var TW = tekstVoor(t.wijze);
      var s = stapVan(t);
      var iconen = ['i-vink', 'i-vlam', t.wijze === 'bezorgen' ? 'i-bezorg' : 'i-tas'];
      return '<div class="bp-tracker" data-bp-tracker data-stap="' + s + '">' +
        '<div class="bp-balk" aria-hidden="true"><span class="bp-balk-vul"></span></div>' +
        '<ol class="bp-stappen">' + TW.stappen.map(function (naam, i) {
          return '<li class="bp-stap' + (i <= s ? ' gedaan' : '') + '"' + (i === s ? ' aria-current="step"' : '') + '><span class="bp-stap-bord">' + ikoon(iconen[i]) + '</span><span class="bp-stap-naam">' + naam + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="bp-status-nu" aria-live="polite">' + TW.statusNu(TW.statusKort[s]) + '</p></div>';
    }
    function bonHtml(t) {
      var TW = tekstVoor(t.wijze);
      return '<div class="bp-bon-wrap"><div class="bp-bon">' +
        '<div class="bp-bon-kop">' + ikoon('i-logo') + '<span class="bp-bon-naam">' + esc(CONFIG.zaak.naam) + '</span><span class="bp-bon-adres">' + esc(CONFIG.zaak.adres) + ' · ' + esc(CONFIG.zaak.plaats) + '</span></div>' +
        '<p class="bp-bon-soort">' + TW.bon + '</p>' +
        '<ul class="bp-bon-regels">' + t.regels.map(function (r) {
          return '<li><span class="bp-bon-n">' + r.aantal + '×</span><span class="bp-bon-wat">' + esc(r.toon || r.naam) + (r.opties ? '<span class="bp-bon-opt">' + esc(r.opties) + '</span>' : '') + '</span><span class="bp-bon-p">' + euro(r.prijs * r.aantal) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="bp-bon-totaal"><span>' + T.totaal + '</span><span>' + euro(t.totaal) + '</span></p>' +
        '<dl class="bp-bon-meta"><div><dt>' + T.bestelnummer + '</dt><dd>' + esc(t.id) + '</dd></div><div><dt>' + TW.afhalen + '</dt><dd>' + esc(momentTekst(t)) + '</dd></div></dl>' +
        (t.wijze === 'bezorgen' && t.adres ? '<p class="bp-bon-voet bp-bon-bezorgadres">' + esc(t.adres) + '</p>' : '') +
        '<p class="bp-bon-voet">' + TW.betalen + '</p>' +
        '</div></div>';
    }
    function actiesHtml(t) {
      var TW = tekstVoor(t.wijze);
      var bestand = CONFIG.zaak.domein.split('.')[0] + '-' + (t.wijze === 'bezorgen' ? 'bezorgen' : 'afhalen') + '.ics';
      return '<div class="bp-acties' + (t.wijze === 'bezorgen' ? ' bp-acties-een' : '') + '">' +
        '<a class="knop knop-lijn" href="' + icsHref(t) + '" download="' + bestand + '">' + ikoon('i-kalender') + ' ' + TW.agenda + '</a>' +
        (t.wijze === 'bezorgen' ? '' : '<a class="knop knop-lijn" href="' + routeUrl + '" target="_blank" rel="noopener">' + ikoon('i-pin') + ' ' + T.route + '</a>') + '</div>';
    }
    function werkTrackerBij(el, t, demoAltijd) {
      var TW = tekstVoor(t.wijze);
      var s = stapVan(t, demoAltijd);
      var tr = el.querySelector('[data-bp-tracker]');
      if (!tr || +tr.getAttribute('data-stap') === s) return;
      tr.setAttribute('data-stap', s);
      tr.querySelectorAll('.bp-stap').forEach(function (li, i) {
        li.classList.toggle('gedaan', i <= s);
        if (i === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      tr.querySelector('.bp-status-nu').textContent = TW.statusNu(TW.statusKort[s]);
    }

    var stapKlaar = document.getElementById('mandje-stap-klaar');
    var klaarPlek = document.createElement('div');
    klaarPlek.className = 'bp-klaar';
    if (stapKlaar) {
      var account = stapKlaar.querySelector('[data-account-plek-klaar]');
      var na = DOM.bonNa ? stapKlaar.querySelector(DOM.bonNa) : null;
      if (na) stapKlaar.insertBefore(klaarPlek, na.nextSibling);
      else if (account) account.parentNode.insertBefore(klaarPlek, account);
      else stapKlaar.appendChild(klaarPlek);
    }
    var demoTimers = [];

    document.addEventListener('bestel:geplaatst', function (e) {
      var d = e.detail;
      var t = {
        id: d.id, totaal: d.totaal, moment: afhaalMoment(d).toISOString(), geplaatst: new Date().toISOString(), demoStap: 0,
        wijze: d.wijze || 'afhalen', adres: d.adres || '',
        /* regels zonder kaartitem (bakje, bezorgkosten) houden hun eigen naam */
        regels: d.regels.map(function (r) { return { naam: r.naam, toon: B.items[r.id] ? naamVan(r.id) : r.naam, aantal: r.aantal, prijs: r.prijs, opties: r.opties || '' }; }),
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
      var mandje = document.getElementById('mandje');
      if (mandje) {
        mandje.scrollTop = 0;
        /* onder de sticky header uitlijnen; op desktop staat het sticky mandje meestal al in beeld */
        var top = mandje.getBoundingClientRect().top;
        if (top < 90 || top > window.innerHeight * 0.6) window.scrollTo({ top: top + window.scrollY - 110, behavior: KALM ? 'auto' : 'smooth' });
      }
    });

    /* pil-balkje bij terugkomst, tot de afgesproken tijd voorbij is */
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
      /* direct na het plaatsen staat de status al in het mandje; de pil is voor bij terugkomst */
      if (stapKlaar && !stapKlaar.hidden) return;
      var TW = tekstVoor(t.wijze);
      var doel = document.querySelector(DOM.pil || '.pagina-kop .wrap') || document.querySelector('main');
      if (!doel) return;
      var pil = document.createElement('div');
      pil.className = 'bp-pil';
      pil.setAttribute('role', 'status');
      pil.innerHTML = '<span class="bp-pil-ikoon">' + ikoon('i-tas-klok') + '</span><span class="bp-pil-tekst">' + esc(TW.pil(t.id, TW.statusKort[stapVan(t)], momentTekst(t, true))) + '</span>' +
        '<button type="button" class="bp-pil-knop" data-bp-pil-open>' + T.pilKnop + ikoon('i-pijl') + '</button>';
      doel.insertBefore(pil, doel.firstChild);
      pil.querySelector('[data-bp-pil-open]').addEventListener('click', function () {
        dialoog.innerHTML = '<div class="bp-dialoog-binnen">' +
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
    /* geen filterbalk op de pagina: dan een eigen strook direct na het opgegeven element */
    var balkNa = DOM.balkNa ? document.querySelector(DOM.balkNa) : null;
    if (balkNa) {
      balk = document.createElement('div');
      balk.className = 'bp-filterbalk';
      balkNa.parentNode.insertBefore(balk, balkNa.nextSibling);
    }
    var actief = {};
    var dieetEl = document.createElement('div');
    dieetEl.className = 'bp-dieet';
    dieetEl.setAttribute('role', 'group');
    dieetEl.setAttribute('aria-label', T.dieetLabel);
    dieetEl.innerHTML = CONFIG.dieet.map(function (f) {
      return '<button type="button" class="' + (DOM.chipKlasse || 'chip') + ' bp-dieet-chip" data-bp-dieet="' + f.sleutel + '" aria-pressed="false">' + (f.ikoon ? ikoon(f.ikoon) : '') + ikoon('i-vink', 'bp-vink') + f.label[taal] + '</button>';
    }).join('') + '<span class="bp-treffers" aria-live="polite" data-bp-treffers></span>';
    var leegEl = document.createElement('div');
    leegEl.className = 'bp-leeg';
    leegEl.hidden = true;
    leegEl.innerHTML = '<p>' + T.leeg + '</p><button type="button" class="knop knop-lijn" data-bp-wis>' + T.wis + '</button>';
    var nootEl = document.createElement('p');
    nootEl.className = 'bp-dieet-noot';
    nootEl.hidden = true;
    if (balk) {
      balk.appendChild(dieetEl);
      var nootIn = DOM.nootIn ? document.querySelector(DOM.nootIn) : null;
      if (nootIn) {
        nootIn.insertBefore(leegEl, nootIn.firstChild);
        nootIn.insertBefore(nootEl, leegEl);
      } else {
        var na2 = document.querySelector(DOM.nootNa || '.chip-lint') || balk;
        na2.parentNode.insertBefore(nootEl, na2.nextSibling);
        nootEl.parentNode.insertBefore(leegEl, nootEl.nextSibling);
      }
    }
    /* badges op de bestelkaart, zoals op de menukaart */
    CONFIG.dieet.forEach(function (f) {
      if (!f.markeer || !f.ids) return;
      f.ids.forEach(function (id) {
        var r = regelVan(id);
        var h = r && r.querySelector(DOM.naam || 'h3');
        if (h && !h.querySelector('.badge')) h.insertAdjacentHTML('beforeend', '<span class="badge ' + f.markeer + '" title="' + esc(f.label[taal]) + '">' + esc(f.markeerTekst ? f.markeerTekst[taal] : f.label[taal]) + '</span>');
      });
    });

    function past(f, r, cat) {
      var id = r.getAttribute('data-item');
      var catId = catVan[id] || (cat.id || '').replace(/^bestel-/, '');
      var zoek = r.getAttribute('data-zoektekst') || '';
      if (f.nietIds && f.nietIds.indexOf(id) !== -1) return false;
      if (f.niet && f.niet.test(zoek)) return false;
      return !!((f.categorieen && f.categorieen.indexOf(catId) !== -1) ||
        (f.ids && f.ids.indexOf(id) !== -1) ||
        (f.badge && r.querySelector(f.badge)) ||
        (f.woorden && f.woorden.test(zoek)));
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
      var noten = aan.filter(function (f) { return f.noot; }).map(function (f) { return f.noot[taal]; });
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
  }

  if (window.Bestellen) start();
  else document.addEventListener('bestel:klaar', start, { once: true });
})();
