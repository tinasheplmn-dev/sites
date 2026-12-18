/* Bestel-plus, powered by Mettafel: zes uitbreidingen op het bestelsysteem.
   1. keuzeblad voor gerechten met een keuze (hier: het drankje bij de menu's)
   2. "Maak het compleet": aanbevelingen in het mandje
   3. visuele tijd-kiezer met drukte-indicator (synchroniseert de verborgen <select>)
   4. bon + live bestelstatus na het plaatsen, agenda-bestand, route, pil-balkje bij terugkomst
   5. filters naast de zoekbalk
   6. stempelkaart in het mandje
   Hergebruik bij een ander restaurant: alleen CONFIG hieronder aanpassen. De module leunt op
   window.Bestellen (js/bestellen.js) en de events bestel:mand, bestel:tijden, bestel:geplaatst,
   bestel:gefilterd. Fail-open: zonder window.Bestellen of zonder JavaScript gebeurt hier niets
   en werkt het gewone bestelsysteem zoals altijd. */
(function () {
  'use strict';

  /* =====================================================================
     CONFIG: dit is het enige deel dat per restaurant verschilt
     Dunya Döner: afhalen en bezorgen, elke dag vanaf 16.00 tot 02.00 (vr en za tot 03.00)
     ===================================================================== */
  var CONFIG = {
    zaak: {
      naam: 'Dunya Döner',
      adres: 'Stratumseind 46',
      plaats: '5611 EV Eindhoven',
      telefoon: '040 202 8575',
      domein: 'dunya-doner.vercel.app',
    },
    iconen: 'assets/iconen.svg',
    /* rol -> symbool-id in de eigen sprite */
    ikonen: {
      sluit: 'i-kruis', plus: 'i-plus', compleet: 'i-bord', klok: 'i-klok', zsm: 'i-klok',
      stap1: 'i-vink', stap2: 'i-spit', stap3: 'i-zak', stap3bezorg: 'i-fiets',
      logo: 'i-spit', agenda: 'i-kalender', route: 'i-pin', pil: 'i-zak', pijl: 'i-pijl-rechts',
      vink: 'i-vink', stempel: 'i-wereld',
    },
    /* DOM-haakjes van deze site */
    dom: {
      naam: '.naam',                    /* gerechtnaam in .bestel-regel */
      oms: 'small',                     /* omschrijving ("met een drankje naar keuze") */
      pil: '.pagina-kop',               /* hier komt het statusbalkje bij terugkomst */
      dieetNa: '.bestel-zoekveld',      /* filterchips direct onder het zoekveld */
      tijdSelect: 'afhaaltijd',
    },
    opslag: { tracker: 'dunya-tracker', stempels: 'dunya-stempels' },

    /* 1. opties: alleen waar de kaart zelf een keuze noemt ("met een drankje naar keuze").
       Sauzen blijven bewust losse items op de kaart (€ 0,50 per bakje). */
    opties: [
      { sleutel: 'drankje', naam: { nl: 'Drankje' }, categorieen: ['combi', 'burger-menus'],
        patroon: /drankje naar keuze/i,
        waarden: ['Coca-Cola', 'Coca-Cola Zero', 'Fanta Orange', '7UP', 'Lipton Ice Tea', 'Spa blauw'], standaard: /^Coca-Cola$/ },
    ],
    optieOpmerking: true,

    /* 2. maak het compleet: zodra er een hoofdgerecht in het mandje zit */
    compleet: {
      hoofdCategorieen: ['combi', 'schotels', 'kapsalon', 'broodjes-durum', 'turkse-pizzas', 'pita', 'pizzas', 'burgers', 'burger-menus', 'snackmenus', 'kip-snacks'],
      max: 3,
      groepen: [
        { sleutel: 'saus', ids: ['sauzen-knoflooksaus', 'sauzen-samuraisaus', 'sauzen-sambal', 'sauzen-andalousesaus', 'sauzen-cocktailsaus', 'sauzen-chilisaus', 'sauzen-joppiesaus', 'sauzen-satesaus', 'sauzen-fritessaus', 'sauzen-mosterd', 'sauzen-tomatenketchup'],
          reden: { nl: 'Saus gaat er los bij, € 0,50 per bakje' } },
        { sleutel: 'friet', ids: ['friet-friet-met-mayonaise'], alleenBij: ['broodjes-durum', 'turkse-pizzas', 'pita', 'burgers', 'kip-snacks'],
          reden: { nl: 'Een bak friet erbij' } },
        { sleutel: 'drank', ids: ['dranken-coca-cola-original-330-ml', 'dranken-fanta-orange-330-ml', 'dranken-spa-blauw'],
          alleenBij: ['schotels', 'kapsalon', 'broodjes-durum', 'turkse-pizzas', 'pita', 'pizzas', 'burgers', 'snackmenus', 'kip-snacks'],
          reden: { nl: 'Koud blikje erbij' } },
      ],
    },

    /* 3. tijden: de openingslogica zelf staat in bestellen.js en main.js (DUNYA_UREN):
       16.00 tot 02.00, vr en za tot 03.00, 25 min bereidtijd. Druk rond etenstijd en in de nacht. */
    tijden: {
      dagen: 3,                      /* zoveel openingsdagen als dagchip (zoals bestellen.js al deed) */
      piek: [['18:00', '19:30'], ['00:00', '02:00']],
      volPerDag: [1, 2],
      klaarIn: { rustig: 20, normaal: 25, druk: 35 },
      zsm: { afhalen: 20, bezorgen: 20 },
      keukenOpen: function (nu) {
        var uren = window.DUNYA_UREN || function () { return { van: 16, tot: 26 }; };
        var u = nu.getHours() + nu.getMinutes() / 60;
        var vandaag = uren(nu.getDay());
        var gister = uren((nu.getDay() + 6) % 7);
        return (u >= vandaag.van && u < Math.min(24, vandaag.tot)) || (gister.tot > 24 && u < gister.tot - 24);
      },
    },

    /* 4. bestelstatus: in demo schuift de tracker versneld door (ms na plaatsen) */
    tracker: { demo: true, demoStappen: [0, 5000, 12000], klaarVoor: 5, keukenVoor: 20, agendaDuur: 15 },

    /* 5. filters: "soort" combineert met OF, "dieet" met EN. Vegetarisch volgt uit de namen
       op de kaart (vegetarisch, falafel); de kaart heeft verder geen dieetlabels. */
    dieet: [
      { sleutel: 'vegetarisch', groep: 'soort', label: { nl: 'Vegetarisch' },
        woorden: /vegetari|falafel/i,
        noot: { nl: 'Vegetarisch volgens de kaart. Alles gaat door dezelfde frituur en keuken; twijfel je, zet het even in je opmerking.' } },
      { sleutel: 'kip', groep: 'soort', label: { nl: 'Kip' },
        woorden: /\bkip|chicken|wings/i },
      { sleutel: 'delen', groep: 'soort', label: { nl: 'Om te delen' },
        categorieen: ['bittergarnituur'], ids: ['kip-snacks-hot-wings-bucket-14-stuks', 'kip-snacks-chicken-mix-bucket-9-stuks'] },
      { sleutel: 'pittig', groep: 'dieet', label: { nl: 'Pittig' },
        woorden: /\bhot\b|samurai|sambal|chili|mexicano/i },
    ],

    /* 6. stempelkaart */
    stempels: { aantal: 10 },

    tekst: {
      nl: {
        sluit: 'Sluiten', voegToe: 'Voeg toe', opmerking: 'Opmerking', nietVerplicht: '(niet verplicht)',
        opmerkingVoorbeeld: 'Bijvoorbeeld: zonder ui', kiesPrecies: function (n) { return 'Kies er ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' van ' + max + ' gekozen'; },
        kiesVrij: function () { return 'Kies wat je wilt'; },
        compleet: 'Maak het compleet', toevoegen: function (n, p) { return n + ' toevoegen, ' + p; },
        vandaag: 'Vandaag', morgen: 'Morgen', vannacht: 'Vannacht', dag: 'Dag', tijd: 'Tijd', zsm: 'Zo snel mogelijk',
        zsmKort: function (m) { return '± ' + m + ' min'; },
        drukte: { rustig: 'rustig', normaal: 'normaal', druk: 'druk', vol: 'vol' },
        keukenNu: function (d, m) { return 'Keuken nu ' + d + ' · klaar in ± ' + m + ' min'; },
        keukenDicht: 'Keuken nu dicht · vanaf 16.00 gaat het spit weer aan',
        gekozen: function (t, d) { return 'Gekozen: ' + t + (d ? ' · ' + d : ''); },
        slotLabel: function (t, d) { return t + ', ' + d; },
        stappen: ['Ontvangen', 'In de keuken', 'Klaar om af te halen'],
        statusKort: ['ontvangen', 'in de keuken', 'klaar om af te halen'],
        statusNu: function (s) { return 'Status: ' + s; },
        bon: 'Afhaalbon', bestelnummer: 'Bestelnummer', afhalen: 'Afhalen', totaal: 'Totaal',
        betalen: 'Betalen bij het afhalen.',
        agenda: 'Zet in je agenda', route: 'Route', icsTitel: 'Afhalen bij Dunya Döner',
        bezorgen: {
          stappen: ['Ontvangen', 'In de keuken', 'Onderweg naar je toe'],
          statusKort: ['ontvangen', 'in de keuken', 'onderweg'],
          bon: 'Bezorgbon', afhalen: 'Bezorgen',
          betalen: 'Betalen aan de deur. De zaak belt je even over de bestelling en de bezorgkosten.',
          icsTitel: 'Bezorging Dunya Döner',
        },
        pil: function (id, s, t) { return 'Bestelling ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'Bekijk status', jouwBestelling: 'Je bestelling',
        dieetLabel: 'Filter de kaart', treffers: function (n) { return n === 1 ? '1 item' : n + ' items'; },
        leeg: 'Niets op de kaart past bij al deze filters.', wis: 'Wis filters',
        stempelKop: 'Spaar mee: bij 10 bestellingen een dürüm döner van ons',
        stempelTag: 'Demo-aanbod', stempelStand: function (n, m) { return n + ' van ' + m + ' gespaard'; },
        stempelErbij: 'Er is een stempel bij gekomen',
        tijdKort: function (t) { return t.replace(':', '.'); },
      },
    },
  };
  /* ===================================================================== */

  var EN = /^en/i.test(document.documentElement.lang || '');
  var T = EN ? CONFIG.tekst.en : CONFIG.tekst.nl;
  var taal = EN ? 'en' : 'nl';
  var KALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DOM = CONFIG.dom || {};
  var IK = CONFIG.ikonen || {};

  /* filter en dagen moeten al bestaan als bestellen.js ze opvraagt */
  var API = window.BestelPlus = { dagen: CONFIG.tijden.dagen, filter: null, config: CONFIG };

  function ikoon(rol, extra) {
    var id = IK[rol] || rol;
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
  /* teksten per wijze: bij bezorgen overschrijft tekst.bezorgen de afhaalteksten */
  function W(wijze) { return wijze === 'bezorgen' && T.bezorgen ? Object.assign({}, T, T.bezorgen) : T; }

  function start() {
    var B = window.Bestellen;
    if (!B) return;
    var euro = B.euro;
    function huidigeWijze() { return typeof B.wijze === 'function' ? B.wijze() : 'afhalen'; }
    function zsmMin(wijze) { var z = CONFIG.tijden.zsm || {}; return z[wijze || huidigeWijze()] || z.afhalen || CONFIG.tijden.klaarIn.rustig; }

    /* gerecht-id -> categorie, en de getoonde (vertaalde) naam uit de kaart */
    var catVan = {};
    B.kaart.forEach(function (c) { c.items.forEach(function (i) { catVan[i.id] = c.id || c.key || c.slug; }); });
    function regelVan(id) { return document.querySelector('.bestel-regel[data-item="' + id + '"]'); }
    function naamEl(regel) { return regel ? regel.querySelector(DOM.naam || 'h3') : null; }
    function naamVan(id) {
      var h = naamEl(regelVan(id));
      return h && h.childNodes[0] ? h.childNodes[0].textContent.trim() : (B.items[id] ? B.items[id].naam : id);
    }

    /* =================================================================
       1. keuzeblad voor gerechten met opties (met meerprijs)
       ================================================================= */
    function tekstVan(regel) {
      var oms = regel.querySelector(DOM.oms || '.oms');
      var cat = regel.closest('.menu-categorie, details, section');
      var noot = cat && DOM.catNoot ? cat.querySelector(DOM.catNoot) : null;
      return (oms ? oms.textContent : '') + ' ' + (noot ? noot.textContent : '');
    }
    function groepenVan(regel) {
      var id = regel.getAttribute('data-item');
      var tekst = tekstVan(regel);
      var lijst = [];
      CONFIG.opties.forEach(function (g) {
        var beperkt = g.categorieen || g.ids;
        if (beperkt && !((g.categorieen && g.categorieen.indexOf(catVan[id]) !== -1) || (g.ids && g.ids.indexOf(id) !== -1))) return;
        if (g.behalve && g.behalve.indexOf(id) !== -1) return;
        var m = g.patroon ? tekst.match(g.patroon) : null;
        if (g.patroon && !m) return;
        var waarden;
        if (g.waarden) {
          waarden = g.waarden.map(function (w) { return typeof w === 'string' ? { label: w, extra: 0 } : { label: w[taal] || w.nl, extra: w.extra || 0 }; });
        } else {
          var ruw = g.meer ? m[2] : m[1];
          waarden = ruw.split(/\s*,\s*|\s+(?:of|or)\s+/).map(function (w) { return w.trim().replace(/\.$/, ''); }).filter(Boolean)
            .map(function (w) { return { label: w, extra: 0 }; });
        }
        if (waarden.length < (g.vrij ? 1 : 2)) return;
        var aantal = g.meer ? Math.min((m && +m[1]) || g.aantal || 1, waarden.length) : g.vrij ? Math.min(g.max || waarden.length, waarden.length) : 1;
        lijst.push({ g: g, waarden: waarden, aantal: aantal, vrij: !!g.vrij });
      });
      return lijst;
    }
    API.heeftOpties = function (regel) { return groepenVan(regel).length > 0; };

    var blad = document.createElement('dialog');
    blad.className = 'bp-blad';
    blad.setAttribute('aria-labelledby', 'bp-blad-titel');
    document.body.appendChild(blad);
    var bladKlaar = null, bladTerug = null, bladItem = null;

    function bladExtra() {
      return [].slice.call(blad.querySelectorAll('input:checked')).reduce(function (s, i) { return s + (+i.getAttribute('data-extra') || 0); }, 0);
    }
    function toonBladPrijs() {
      var k = blad.querySelector('[data-bp-voeg-prijs]');
      if (k && bladItem) k.textContent = euro(bladItem.prijs + bladExtra());
    }

    API.kies = function (regel, klaar, knop) {
      var id = regel.getAttribute('data-item');
      var item = B.items[id];
      var groepen = groepenVan(regel);
      bladKlaar = klaar; bladTerug = knop; bladItem = item;
      var html = '<form method="dialog" class="bp-blad-form" novalidate>' +
        '<div class="bp-blad-binnen">' +
        '<div class="bp-blad-kop"><div><h2 id="bp-blad-titel">' + esc(naamVan(id)) + '</h2><p class="bp-blad-prijs">' + euro(item.prijs) + '</p></div>' +
        '<button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('sluit') + '</button></div>';
      groepen.forEach(function (gr, gi) {
        var type = gr.aantal > 1 || gr.vrij ? 'checkbox' : 'radio';
        var std = 0;
        if (gr.g.standaard && type === 'radio') gr.waarden.forEach(function (w, i) { if (gr.g.standaard.test(w.label)) std = i; });
        var hint = gr.vrij ? (T.kiesVrij ? T.kiesVrij(gr.aantal, gr.waarden.length) : '') : gr.aantal > 1 ? T.kiesPrecies(gr.aantal) : '';
        html += '<fieldset class="bp-groep" data-aantal="' + gr.aantal + '"' + (gr.vrij ? ' data-vrij' : '') + '><legend>' + esc(gr.g.naam[taal]) +
          (hint ? ' <span class="bp-hint" data-bp-hint>' + hint + '</span>' : '') + '</legend><div class="bp-keuzes">';
        gr.waarden.forEach(function (w, wi) {
          var aan = type === 'radio' ? wi === std : gr.vrij ? !!(gr.g.standaard && gr.g.standaard.test(w.label)) : wi < gr.aantal;
          html += '<label class="bp-keuze"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(w.label) + '" data-extra="' + (w.extra || 0) + '"' + (aan ? ' checked' : '') + '>' +
            '<span>' + esc(hoofdletter(w.label)) + (w.extra ? ' <span class="bp-meer">+ ' + euro(w.extra) + '</span>' : '') + '</span></label>';
        });
        html += '</div></fieldset>';
      });
      if (CONFIG.optieOpmerking) {
        html += '<label class="bp-opm"><span>' + T.opmerking + ' <span class="bp-optioneel">' + T.nietVerplicht + '</span></span>' +
          '<input name="bp-opm" maxlength="80" autocomplete="off" placeholder="' + esc(T.opmerkingVoorbeeld) + '"></label>';
      }
      html += '<button class="knop knop-vol bp-blad-voeg" type="submit">' + ikoon('plus') + '<span>' + T.voegToe + ' · <span data-bp-voeg-prijs>' + euro(item.prijs) + '</span></span></button>' +
        '</div></form>';
      blad.innerHTML = html;
      toonBladPrijs();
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
      var set = e.target.closest('fieldset');
      if (set && e.target.type === 'checkbox') {
        /* "kies 2" of "maximaal N": houd het aantal aan, de oudste keuze valt af */
        var max = +set.getAttribute('data-aantal');
        var aan = [].slice.call(set.querySelectorAll('input:checked'));
        if (aan.length > max) {
          var oud = aan.filter(function (i) { return i !== e.target; })[0];
          if (oud) oud.checked = false;
        }
        var hint = set.querySelector('[data-bp-hint]');
        if (hint && !set.hasAttribute('data-vrij')) hint.textContent = T.kiesNog(set.querySelectorAll('input:checked').length, max);
      }
      toonBladPrijs();
    });
    blad.addEventListener('submit', function (e) {
      e.preventDefault();
      var keuzes = [], ok = true;
      blad.querySelectorAll('fieldset').forEach(function (set) {
        var max = +set.getAttribute('data-aantal');
        var aan = [].slice.call(set.querySelectorAll('input:checked')).map(function (i) { return i.value; });
        if (!set.hasAttribute('data-vrij') && max > 1 && aan.length !== max) { ok = false; var h = set.querySelector('[data-bp-hint]'); if (h) { h.textContent = T.kiesPrecies(max); h.classList.add('fout'); } }
        keuzes.push(aan.join(' + '));
      });
      if (!ok) return;
      var labels = keuzes.filter(Boolean);
      var tekst = labels.join(', ');
      var opm = blad.querySelector('[name="bp-opm"]');
      if (opm && opm.value.trim()) tekst += (tekst ? ' · ' : '') + opm.value.trim().replace(/[|]/g, '/');
      var extra = Math.round(bladExtra() * 100) / 100;
      var klaar = bladKlaar;
      sluitBlad();
      if (klaar) klaar(tekst, { prijsExtra: extra, labels: labels });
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
      var lijst = [].concat(cat);
      var ids = [];
      B.kaart.forEach(function (k) { if (lijst.indexOf(k.id || k.key || k.slug) !== -1) k.items.forEach(function (i) { ids.push(i.id); }); });
      return ids;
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
          var kandidaten = (g.ids ? g.ids.filter(function (id) { return B.items[id]; }) : idsIn(g.categorie));
          if (!kandidaten.length) return;
          if (kandidaten.some(function (id) { return inMand[id]; })) return;
          if (g.alleenBij && !g.alleenBij.some(function (c) { return cats.indexOf(c) !== -1; })) return;   /* een van de gerechten in het mandje telt */
          var keuze = (g.bij && g.bij[hoofd] && B.items[g.bij[hoofd]]) ? g.bij[hoofd] : kandidaten[0];
          tips.push({ id: keuze, reden: g.reden ? g.reden[taal] : '' });
        });
      }
      tips = tips.slice(0, CONFIG.compleet.max);
      compleet.hidden = !tips.length;
      if (!tips.length) { compleet.innerHTML = ''; return; }
      compleet.innerHTML = '<p class="bp-compleet-kop">' + ikoon('compleet') + ' ' + T.compleet + '</p><div class="bp-tips">' +
        tips.map(function (t) {
          var n = naamVan(t.id), p = euro(B.items[t.id].prijs);
          return '<button type="button" class="bp-tip" data-bp-tip="' + t.id + '" aria-label="' + esc(T.toevoegen(n, p)) + '">' +
            '<span class="bp-tip-tekst"><span class="bp-tip-naam">' + esc(n) + '</span>' + (t.reden ? '<span class="bp-tip-reden">' + esc(t.reden) + '</span>' : '') + '</span>' +
            '<span class="bp-tip-prijs">' + p + '</span><span class="bp-tip-plus" aria-hidden="true">' + ikoon('plus') + '</span></button>';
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
    var select = document.getElementById(DOM.tijdSelect || 'afhaaltijd');
    var kiezer = document.createElement('div');
    kiezer.className = 'bp-tijd';
    if (select) {
      var label = document.querySelector('[data-tijd-label]') || document.querySelector('label[for="' + select.id + '"]');
      if (label) { label.id = label.id || 'bp-tijd-label'; kiezer.setAttribute('role', 'group'); kiezer.setAttribute('aria-labelledby', label.id); }
      /* staat de select in zijn <label>, dan komt de kiezer na het label (geen knoppen in een label) */
      var anker = select.parentNode.tagName === 'LABEL' ? select.parentNode : select;
      anker.parentNode.insertBefore(kiezer, anker.nextSibling);
      select.hidden = true;
    }
    var gekozenDag = null;

    /* piek: één venster ['17:30', '18:45'] of een lijst vensters */
    var pieken = Array.isArray(CONFIG.tijden.piek[0]) ? CONFIG.tijden.piek : [CONFIG.tijden.piek];
    function druktePeil(dag, tijd) {
      var h = hash(dag + ' ' + tijd);
      var m = minuten(tijd);
      var piek = pieken.some(function (p) { return m >= minuten(p[0]) && m <= minuten(p[1]); }) ? 0.38 : 0;
      return h * 0.62 + piek;
    }
    function niveau(score) { return score >= 0.72 ? 'druk' : score >= 0.42 ? 'normaal' : 'rustig'; }

    function dagLabel(iso) {
      var d = new Date(iso + 'T12:00:00');
      var nu = new Date(); nu.setHours(12, 0, 0, 0);
      var verschil = Math.round((d - nu) / 86400000);
      if (verschil === 0) return T.vandaag;
      if (verschil === -1 && T.vannacht) return T.vannacht;   /* nachtvenster dat gisteren begon */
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
      if (!select.value || !select.selectedOptions[0] || select.selectedOptions[0].disabled) {
        var vrij = opties.filter(function (o) { return !o.disabled; })[0];
        if (vrij) select.value = vrij.value;
      }
      var huidig = select.selectedOptions[0];
      if (!gekozenDag || !perDag[gekozenDag]) gekozenDag = huidig ? huidig.getAttribute('data-dag') : dagen[0];

      /* live keukenregel */
      var nu = new Date();
      var keuken;
      if (CONFIG.tijden.keukenOpen(nu)) {
        var kwartier = twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15);
        var nv = niveau(druktePeil(iso(nu), kwartier));
        keuken = '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>' + T.keukenNu(T.drukte[nv], CONFIG.tijden.klaarIn[nv]);
      } else {
        keuken = ikoon('klok') + T.keukenDicht;
      }

      var html = '<p class="bp-keuken">' + keuken + '</p>';
      html += '<div class="bp-dagen" role="group" aria-label="' + T.dag + '">' + dagen.map(function (dag) {
        return '<button type="button" class="slot bp-dag" data-bp-dag="' + dag + '" aria-pressed="' + (dag === gekozenDag) + '">' + esc(dagLabel(dag)) + '</button>';
      }).join('') + '</div>';
      html += '<div class="bp-slots" role="group" aria-label="' + T.tijd + '">' + (perDag[gekozenDag] || []).map(function (o) {
        var gekozen = o.value === select.value;
        if (o.value === 'zsm') {
          return '<button type="button" class="slot bp-slot bp-zsm" data-bp-slot="zsm" aria-pressed="' + gekozen + '">' + ikoon('zsm') + ' ' + T.zsm + ' <span class="bp-zsm-tijd">' + T.zsmKort(zsmMin()) + '</span></button>';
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
      html += '<p class="bp-gekozen" aria-live="polite">' + (sel ? esc(T.gekozen(sel.textContent, sel._niveau ? T.drukte[sel._niveau] : '')) : '') + '</p>';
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
      if (d.tijdWaarde === 'zsm' || !d.tijd) return new Date(Date.now() + zsmMin(d.wijze) * 60000);
      if (d.moment) return new Date(d.moment);   /* slots na middernacht horen bij de openingsdag ervoor */
      return new Date(d.dag + 'T' + d.tijd + ':00');
    }
    function stapVan(t, demoAltijd) {
      var nu = Date.now(), m = new Date(t.moment).getTime();
      var model = nu >= m - CONFIG.tracker.klaarVoor * 60000 ? 2 : nu >= m - CONFIG.tracker.keukenVoor * 60000 ? 1 : 0;
      /* de versnelde demo telt alleen mee als het moment binnen het uur ligt;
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
      var X = W(t.wijze);
      var m = new Date(t.moment);
      var eind = new Date(m.getTime() + CONFIG.tracker.agendaDuur * 60000);
      function stamp(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
      var regels = t.regels.map(function (r) { return r.aantal + 'x ' + r.naam + (r.opties ? ' (' + r.opties + ')' : ''); }).join('\\n');
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//' + CONFIG.zaak.naam + '//NL', 'BEGIN:VEVENT',
        'UID:' + t.id + '@' + CONFIG.zaak.domein,
        'DTSTART:' + stamp(m), 'DTEND:' + stamp(eind),
        'SUMMARY:' + X.icsTitel + ' (' + t.id + ')',
        'DESCRIPTION:' + regels.replace(/,/g, '\\,') + '\\n' + T.totaal + ' ' + euro(t.totaal).replace(/,/g, '\\,'),
        'LOCATION:' + (t.wijze === 'bezorgen' && t.adres ? t.adres : CONFIG.zaak.adres + ', ' + CONFIG.zaak.plaats).replace(/,/g, '\\,'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    }

    function trackerHtml(t) {
      var X = W(t.wijze);
      var s = stapVan(t);
      var iconen = ['stap1', 'stap2', t.wijze === 'bezorgen' ? 'stap3bezorg' : 'stap3'];
      return '<div class="bp-tracker" data-bp-tracker data-stap="' + s + '">' +
        '<div class="bp-balk" aria-hidden="true"><span class="bp-balk-vul"></span></div>' +
        '<ol class="bp-stappen">' + X.stappen.map(function (naam, i) {
          return '<li class="bp-stap' + (i <= s ? ' gedaan' : '') + '"' + (i === s ? ' aria-current="step"' : '') + '><span class="bp-stap-bord">' + ikoon(iconen[i]) + '</span><span class="bp-stap-naam">' + naam + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="bp-status-nu" aria-live="polite">' + X.statusNu(X.statusKort[s]) + '</p></div>';
    }
    function bonHtml(t) {
      var X = W(t.wijze);
      return '<div class="bp-bon-wrap"><div class="bp-bon">' +
        '<div class="bp-bon-kop">' + ikoon('logo') + '<span class="bp-bon-naam">' + esc(CONFIG.zaak.naam) + '</span><span class="bp-bon-adres">' + esc(CONFIG.zaak.adres) + ' · ' + esc(CONFIG.zaak.plaats) + '</span></div>' +
        '<p class="bp-bon-soort">' + X.bon + '</p>' +
        '<ul class="bp-bon-regels">' + t.regels.map(function (r) {
          return '<li><span class="bp-bon-n">' + r.aantal + '×</span><span class="bp-bon-wat">' + esc(r.toon || r.naam) + (r.opties ? '<span class="bp-bon-opt">' + esc(r.opties) + '</span>' : '') + '</span><span class="bp-bon-p">' + euro(r.prijs * r.aantal) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="bp-bon-totaal"><span>' + T.totaal + '</span><span>' + euro(t.totaal) + '</span></p>' +
        '<dl class="bp-bon-meta"><div><dt>' + T.bestelnummer + '</dt><dd>' + esc(t.id) + '</dd></div><div><dt>' + X.afhalen + '</dt><dd>' + esc(momentTekst(t)) + '</dd></div></dl>' +
        '<p class="bp-bon-voet">' + X.betalen + '</p>' +
        '</div></div>';
    }
    function actiesHtml(t) {
      var bezorg = t.wijze === 'bezorgen';
      return '<div class="bp-acties' + (bezorg ? ' bp-acties-een' : '') + '">' +
        '<a class="knop knop-lijn" href="' + icsHref(t) + '" download="' + CONFIG.zaak.domein.split('.')[0] + '-' + (bezorg ? 'bezorging' : 'afhalen') + '.ics">' + ikoon('agenda') + ' ' + T.agenda + '</a>' +
        (bezorg ? '' : '<a class="knop knop-lijn" href="' + routeUrl + '" target="_blank" rel="noopener">' + ikoon('route') + ' ' + T.route + '</a>') + '</div>';
    }
    function werkTrackerBij(el, t, demoAltijd) {
      var X = W(t.wijze);
      var s = stapVan(t, demoAltijd);
      var tr = el.querySelector('[data-bp-tracker]');
      if (!tr || +tr.getAttribute('data-stap') === s) return;
      tr.setAttribute('data-stap', s);
      tr.querySelectorAll('.bp-stap').forEach(function (li, i) {
        li.classList.toggle('gedaan', i <= s);
        if (i === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      tr.querySelector('.bp-status-nu').textContent = X.statusNu(X.statusKort[s]);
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
        id: d.id, totaal: d.totaal, wijze: d.wijze || 'afhalen', adres: d.adres || '',
        moment: afhaalMoment(d).toISOString(), geplaatst: new Date().toISOString(), demoStap: 0,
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

    /* pil-balkje bij terugkomst, tot het afhaal- of bezorgmoment voorbij is */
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
      var X = W(t.wijze);
      var doel = document.querySelector(DOM.pil || '.pagina-kop .wrap') || document.querySelector('main');
      if (!doel) return;
      var pil = document.createElement('div');
      pil.className = 'bp-pil';
      pil.setAttribute('role', 'status');
      pil.innerHTML = '<span class="bp-pil-ikoon">' + ikoon('pil') + '</span><span class="bp-pil-tekst">' + esc(T.pil(t.id, X.statusKort[stapVan(t)], momentTekst(t, true))) + '</span>' +
        '<button type="button" class="bp-pil-knop" data-bp-pil-open>' + T.pilKnop + ikoon('pijl') + '</button>';
      doel.insertBefore(pil, doel.firstChild);
      pil.querySelector('[data-bp-pil-open]').addEventListener('click', function () {
        dialoog.innerHTML = '<div class="bp-dialoog-binnen">' +
          '<div class="bp-blad-kop"><h2 id="bp-dialoog-titel">' + T.jouwBestelling + '</h2><button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('sluit') + '</button></div>' +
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
    var balk = document.querySelector(DOM.dieet || '.bestel-balk');
    var actief = {};
    var dieetEl = document.createElement('div');
    dieetEl.className = 'bp-dieet';
    dieetEl.setAttribute('role', 'group');
    dieetEl.setAttribute('aria-label', T.dieetLabel);
    dieetEl.innerHTML = CONFIG.dieet.map(function (f) {
      return '<button type="button" class="bp-dieet-chip" data-bp-dieet="' + f.sleutel + '" aria-pressed="false">' + (f.ikoon ? ikoon(f.ikoon) : '') + ikoon('vink', 'bp-vink') + f.label[taal] + '</button>';
    }).join('') + '<span class="bp-treffers" aria-live="polite" data-bp-treffers></span>';
    var leegEl = document.createElement('div');
    leegEl.className = 'bp-leeg';
    leegEl.hidden = true;
    leegEl.innerHTML = '<p>' + T.leeg + '</p><button type="button" class="knop knop-lijn" data-bp-wis>' + T.wis + '</button>';
    var nootEl = document.createElement('p');
    nootEl.className = 'bp-dieet-noot';
    nootEl.hidden = true;
    /* dom.dieet: container waar de chips in komen; of dom.dieetNa: element waar ze na komen */
    var dieetNa = DOM.dieetNa ? document.querySelector(DOM.dieetNa) : null;
    if (dieetNa) dieetNa.parentNode.insertBefore(dieetEl, dieetNa.nextSibling);
    else if (balk) balk.appendChild(dieetEl);
    if (dieetEl.parentNode) {
      var meld = DOM.meldingen ? document.querySelector(DOM.meldingen) : null;
      if (meld) {
        meld.insertBefore(leegEl, meld.firstChild);
        meld.insertBefore(nootEl, meld.firstChild);
      } else {
        dieetEl.parentNode.insertBefore(nootEl, dieetEl.nextSibling);
        nootEl.parentNode.insertBefore(leegEl, nootEl.nextSibling);
      }
    }
    /* markering (bijv. GV) op de afhaalkaart, alleen waar de zaak het zelf vermeldt */
    CONFIG.dieet.forEach(function (f) {
      if (!f.markeer || !f.ids) return;
      f.ids.forEach(function (id) {
        var h = naamEl(regelVan(id));
        if (h && !h.querySelector('.bp-badge')) h.insertAdjacentHTML('beforeend', ' <span class="bp-badge" title="' + esc(f.markeer.titel[taal]) + '">' + esc(f.markeer.kort[taal]) + '</span>');
      });
    });

    function past(f, r, cat) {
      var id = r.getAttribute('data-item');
      var catId = (cat.id || '').replace(/^bestel-/, '');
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
        vakjes += '<li class="bp-vak' + (aan ? ' aan' : '') + (vers && i === gevuld ? ' vers' : '') + '">' + (aan ? ikoon('stempel') : '<span>' + i + '</span>') + '</li>';
      }
      return '<div class="bp-stempelkaart"><div class="bp-stempel-kop"><p>' + T.stempelKop + '</p><span class="bp-stempel-tag">' + T.stempelTag + '</span></div>' +
        '<ol class="bp-vakjes" style="--bp-vakken:' + max + '" aria-label="' + esc(T.stempelStand(gevuld, max)) + '">' + vakjes + '</ol>' +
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

    /* één keer opnieuw tekenen, zodat het mandje uit de opslag meteen de suggesties toont */
    if (B.toonMand) B.toonMand(); else toonCompleet();
  }

  if (window.Bestellen) start();
  else document.addEventListener('bestel:klaar', start, { once: true });
})();
