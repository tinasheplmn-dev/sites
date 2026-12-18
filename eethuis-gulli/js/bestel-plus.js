/* Bestel-plus, powered by Mettafel: zes uitbreidingen op het bestelsysteem (afhalen en bezorgen).
   1. keuzeblad voor gerechten met opties (sauzen, vulling, frisdrank, ijssmaak)
   2. "Maak het compleet": aanbevelingen in het mandje
   3. visuele tijdkiezer met drukte-indicator (synchroniseert de verborgen <select>)
   4. bon + live bestelstatus na het plaatsen, agenda-bestand, route, pil-balkje bij terugkomst
   5. dieetfilters bij de zoekbalk
   6. stempelkaart in het mandje
   Hergebruik bij een ander restaurant: alleen CONFIG hieronder aanpassen. De module leunt op
   window.Bestellen (js/bestellen.js) en de events bestel:mand, bestel:tijden, bestel:geplaatst,
   bestel:gefilterd en bestel:klaar.
   Fail-open: zonder JavaScript wordt hier niets getoond en blijft de kaart gewoon leesbaar. */
(function () {
  'use strict';

  /* =====================================================================
     CONFIG: dit is het enige deel dat per restaurant verschilt
     ===================================================================== */
  var CONFIG = {
    zaak: {
      naam: 'Eethuis GULLI',
      adres: 'Christiaan Huygensweg 137',
      plaats: "5223 BH 's-Hertogenbosch",
      telefoon: '06 84288414',
      domein: 'eethuisgulli.nl',
    },
    iconen: 'assets/iconen.svg',
    /* namen van de iconen in de eigen sprite */
    ikoon: { logo: 'i-logo', sluit: 'i-kruis', plus: 'i-plus', vink: 'i-vink', pijl: 'i-pijl',
      compleet: 'i-bestek', zsm: 'i-vlam', klok: 'i-klok', agenda: 'i-kalender', route: 'i-plaats' },
    opslag: { tracker: 'gulli-tracker', stempels: 'gulli-stempels' },
    /* waar de onderdelen in de pagina komen (selectors van deze site) */
    dom: { balk: '.bestel-zoekbalk', dieetVoor: '.bestel-chips', nootNa: '.bestel-zoekbalk', pil: '.pagina-kop .wrap' },

    /* 1. opties: per groep een patroon op "naam van het gerecht\nomschrijving".
       De keuzes komen uit een categorie van de kaart (categorie, eventueel beperkt met "alleen", ingekort met "knip")
       of uit de eerste vanggroep van het patroon (bij "meer" zonder "aantal": aantal in groep 1, keuzes in groep 2).
       meer + aantal: meerdere keuzes; vrij: minder dan het aantal mag ook; geen: extra keuze "zonder";
       voorkeuze false: niets vooraf aangevinkt, de gast kiest bewust; standaard: regex voor de voorkeuze. */
    opties: [
      /* "... en twee sauzen naar keuze"; de combi's (dürüm en kapsalon met ijs) hebben geen omschrijving */
      { sleutel: 'sauzen', naam: 'Sauzen', patroon: /twee sauzen naar keuze|^(?:Dürüm|Kapsalon) .*\+ B&J minicup$/im,
        meer: true, aantal: 2, vrij: true, categorie: 'sauzen', geen: 'Geen saus' },
      /* "... met saus naar keuze" (otaco, quesadilla, mexicano, frikandelbroodje) */
      { sleutel: 'saus', naam: 'Saus', patroon: /\bsaus naar keuze|^Otaco .*\+ B&J minicup$/im,
        categorie: 'sauzen', geen: 'Geen saus', voorkeuze: false },
      /* "Salade naar keuze": de omschrijving is de lijst met vullingen */
      { sleutel: 'vulling', naam: 'Met', patroon: /naar keuze\n([^\n.]+,[^\n.]+ of [^\n.]+)$/i, voorkeuze: false },
      /* menu's "met friet en een frisdrank naar keuze": de blikjes van 330 ml (door de eigenaar te bevestigen) */
      { sleutel: 'frisdrank', naam: 'Frisdrank', patroon: /frisdrank naar keuze/i,
        categorie: 'dranken', alleen: /330 ml/, knip: /\s*330 ml$/, voorkeuze: false },
      /* combi meals: welke Ben en Jerry's minicup */
      { sleutel: 'ijs', naam: "Ben en Jerry's minicup", patroon: /\+ B&J minicup/i, categorie: 'ijs', voorkeuze: false },
    ],
    optieOpmerking: true,

    /* 2. maak het compleet: zodra er een hoofdgerecht in het mandje zit.
       nietBij: sla de suggestie over als alle hoofdgerechten in het mandje uit die categorieen komen
       (kapsalon, otaco, schotel en box hebben al friet; een menu heeft al friet en drinken; een combi al ijs). */
    compleet: {
      hoofdCategorieen: ['broodjes', 'durum', 'kapsalon', 'otaco', 'quesadilla', 'turkse_pizza', 'schotels', 'box', 'combi', 'menus'],
      max: 3,
      groepen: [
        { sleutel: 'friet', categorie: 'friet', nietBij: ['kapsalon', 'otaco', 'schotels', 'box', 'combi', 'menus'], reden: 'Lekker erbij' },
        { sleutel: 'drinken', categorie: 'dranken', nietBij: ['menus'],
          bij: { broodjes: 'dranken-ayran-250-ml', durum: 'dranken-ayran-250-ml', turkse_pizza: 'dranken-ayran-250-ml' },
          reden: 'Iets fris erbij' },
        { sleutel: 'ijs', categorie: 'ijs', nietBij: ['combi'], reden: "Ben en Jerry's minicup voor toe" },
        { sleutel: 'saus', categorie: 'sauzen', reden: 'Extra bakje saus' },
      ],
    },

    /* 3. tijden: de openingslogica zelf staat in bestellen.js (ma t/m za, 11.00-19.30, laatste slot 19.15) */
    tijden: {
      dagen: 4,                                             /* zoveel open dagen als dagchip */
      dicht: [0],                                           /* gesloten weekdagen (0 = zondag) */
      keukenOpen: ['11:00', '19:30'],
      piek: [['12:00', '13:15'], ['17:30', '18:45']],       /* drukker tussen deze tijden */
      volPerDag: [2, 3],                                    /* min en max aantal volle slots per dag (deterministisch) */
      dagdelen: [{ naam: 'Lunch', tot: '14:00' }, { naam: 'Middag', tot: '17:00' }, { naam: 'Avond' }],
    },

    /* 4. bestelstatus: in demo schuift de tracker versneld door (ms na plaatsen) */
    tracker: { demo: true, demoStappen: [0, 5000, 12000], agendaDuur: 15 },

    /* teksten en tijden die per wijze verschillen (bon, tracker, pil, tijdkiezer).
       klaarVoor / keukenVoor: zoveel minuten voor het gekozen moment gaat de status naar stap 3 / stap 2. */
    wijzen: {
      afhalen: {
        klaarIn: { rustig: 20, normaal: 25, druk: 35 }, zsmKort: '± 20 min',
        keukenNu: function (d, m) { return 'Keuken nu ' + d + ' · klaar in ± ' + m + ' min'; },
        keukenDicht: 'Nu gesloten · je bestelling staat klaar op de tijd die je kiest',
        stappen: ['Ontvangen', 'In de keuken', 'Klaar om af te halen'],
        statusKort: ['ontvangen', 'in de keuken', 'klaar om af te halen'],
        ikonen: ['i-vink', 'i-vlam', 'i-tas'], pilIkoon: 'i-tas',
        keukenVoor: 20, klaarVoor: 5,
        bon: 'Afhaalbon', moment: 'Afhalen', betalen: 'Betalen bij het afhalen, met pin of contant.',
        agendaTitel: 'Afhalen bij Eethuis GULLI', agendaBestand: 'afhalen', route: true,
      },
      bezorgen: {
        klaarIn: { rustig: 45, normaal: 50, druk: 60 }, zsmKort: '± 45 min',
        keukenNu: function (d, m) { return 'Keuken nu ' + d + ' · bij jou in ± ' + m + ' min'; },
        keukenDicht: 'Nu gesloten · we bezorgen op de tijd die je kiest',
        stappen: ['Ontvangen', 'In de keuken', 'Onderweg naar jou'],
        statusKort: ['ontvangen', 'in de keuken', 'onderweg naar jou'],
        ikonen: ['i-vink', 'i-vlam', 'i-scooter'], pilIkoon: 'i-scooter',
        keukenVoor: 40, klaarVoor: 15,
        bon: 'Bezorgbon', moment: 'Bezorgen', betalen: 'Betalen aan de deur, met pin of contant.',
        agendaTitel: 'Bezorging van Eethuis GULLI', agendaBestand: 'bezorging', route: false,
        adresLabel: 'Bezorgadres',
      },
    },

    /* 5. filters: "soort" combineert met OF, "dieet" met EN. Alleen wat uit de kaart is af te leiden. */
    dieet: [
      { sleutel: 'vegetarisch', groep: 'soort', ikoon: 'i-blad', label: 'Vegetarisch', woorden: /falafel/i,
        ids: ['broodjes-broodje-kaas', 'quesadilla-quesadilla-kaas', 'snacks-kaassouffle', 'friet-friet-zonder', 'friet-friet-mayonaise'] },
      { sleutel: 'kip', groep: 'soort', label: 'Kip', woorden: /kip|hotwings/i },
      /* "döner" zonder "kip" ervoor: op de kaart heet dat bij de salade kalfdöner */
      { sleutel: 'kalf', groep: 'soort', label: 'Kalfsdöner', woorden: /(?:^|[^p])döner/i },
      { sleutel: 'pittig', groep: 'dieet', ikoon: 'i-vlam', label: 'Pittig', woorden: /\bhete\b|hotwings/i },
    ],
    /* geldt voor de hele kaart, dus geen filter maar een vaste noot naast de chips */
    dieetVast: 'Alles 100% halal',

    /* 6. stempelkaart */
    stempels: { aantal: 10, ikoon: 'i-logo' },

    tekst: {
      nl: {
        sluit: 'Sluiten', voegToe: 'Voeg toe', opmerking: 'Opmerking', nietVerplicht: '(niet verplicht)',
        opmerkingVoorbeeld: 'Bijvoorbeeld: zonder ui',
        kiesPrecies: function (n) { return 'Kies er ' + n + '.'; },
        kiesTot: function (n) { return n === 2 ? 'Kies er 1 of 2.' : 'Kies er 1 tot ' + n + '.'; },
        kiesEen: 'Maak een keuze.',
        kiesNog: function (n, max) { return n + ' van ' + max + ' gekozen'; },
        compleet: 'Maak het compleet', toevoegen: function (n, p) { return n + ' toevoegen, ' + p; },
        vandaag: 'Vandaag', morgen: 'Morgen', dag: 'Dag', tijd: 'Tijd', zsm: 'Zo snel mogelijk',
        drukte: { rustig: 'rustig', normaal: 'normaal', druk: 'druk', vol: 'vol' },
        gekozen: function (t, d) { return 'Gekozen: ' + t + ' · ' + d; },
        slotLabel: function (t, d) { return t + ', ' + d; },
        statusNu: function (s) { return 'Status: ' + s; },
        bestelnummer: 'Bestelnummer', totaal: 'Totaal', agenda: 'Zet in je agenda', route: 'Route',
        pil: function (id, s, t) { return 'Bestelling ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'Bekijk status', jouwBestelling: 'Je bestelling',
        dieetLabel: 'Filter de kaart', dieetKort: 'Filter',
        treffers: function (n) { return n === 1 ? '1 gerecht' : n + ' gerechten'; },
        leeg: 'Geen gerechten die bij al deze filters passen.', wis: 'Wis filters', gv: 'glutenvrij mogelijk',
        stempelKop: 'Spaar mee: bij 10 bestellingen een broodje döner cadeau',
        stempelTag: 'Demo-aanbod', stempelStand: function (n, m) { return n + ' van ' + m + ' gespaard'; },
        stempelErbij: 'Er is een stempel bij gekomen',
        tijdKort: function (t) { return t.replace(':', '.'); },
      },
      /* geen "en": deze site heeft alleen Nederlandse pagina's. Een tweede taal toevoegen kan
         door hier een blok "en" met dezelfde sleutels te zetten en labels als { nl, en } te schrijven. */
    },
  };
  /* ===================================================================== */

  var taal = document.documentElement.lang === 'en' && CONFIG.tekst.en ? 'en' : 'nl';
  var EN = taal === 'en';
  var T = CONFIG.tekst[taal];
  var KALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* een label is een tekst, of { nl, en } bij een tweetalige site */
  function txt(v) { return v == null ? '' : typeof v === 'string' ? v : (v[taal] || v.nl || ''); }
  function W(wijze) { return CONFIG.wijzen[wijze] || CONFIG.wijzen.afhalen; }

  /* filter en dagen moeten al bestaan als bestellen.js ze opvraagt */
  var API = window.BestelPlus = { dagen: CONFIG.tijden.dagen, filter: null, config: CONFIG };

  function ikoon(id, extra) {
    return '<svg class="ikoon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="' + CONFIG.iconen + '#' + id + '"/></svg>';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lees(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function schrijf(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* geen opslag */ } }
  function hoofdletter(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function twee(n) { return String(n).padStart(2, '0'); }
  function hhmm(d) { return twee(d.getHours()) + ':' + twee(d.getMinutes()); }
  function iso(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); }
  function minuten(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  /* klein, stabiel getal uit een tekst (FNV-1a), zodat de drukte in een demo niet verspringt */
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

  function start() {
    var B = window.Bestellen;
    if (!B) return;
    var euro = B.euro;

    /* gerecht-id -> categorie, en de getoonde naam uit de kaart */
    function catId(c) { return c.id || c.key; }
    var catVan = {};
    B.kaart.forEach(function (c) { c.items.forEach(function (i) { catVan[i.id] = catId(c); }); });
    function naamVan(id) {
      var h = document.querySelector('.bestel-regel[data-item="' + id + '"] h3');
      return h && h.childNodes[0] ? h.childNodes[0].textContent.trim() : (B.items[id] ? B.items[id].naam : id);
    }
    function itemsIn(cat) {
      var c = B.kaart.filter(function (k) { return [].concat(cat).indexOf(catId(k)) !== -1; });
      return c.length ? c[0].items : [];
    }

    /* =================================================================
       1. keuzeblad voor gerechten met opties
       ================================================================= */
    function groepenVan(regel) {
      var oms = regel.querySelector('.oms');
      var tekst = naamVan(regel.getAttribute('data-item')) + '\n' + (oms ? oms.textContent.trim() : '');
      var lijst = [];
      CONFIG.opties.forEach(function (g) {
        var m = tekst.match(g.patroon);
        if (!m) return;
        var waarden;
        if (g.categorie) {
          waarden = itemsIn(g.categorie).map(function (i) { return i.naam; }).filter(function (n) { return !g.alleen || g.alleen.test(n); })
            .map(function (n) { return g.knip ? n.replace(g.knip, '').trim() : n; });
        } else {
          var ruw = (g.meer && !g.aantal ? m[2] : m[1]) || '';
          waarden = ruw.split(/\s*,\s*|\s+(?:of|or)\s+/).map(function (w) { return w.trim().replace(/\.$/, ''); }).filter(Boolean);
        }
        if (waarden.length < 2) return;
        lijst.push({ g: g, waarden: waarden, aantal: g.meer ? Math.min(g.aantal || +m[1] || 1, waarden.length) : 1 });
      });
      return lijst;
    }
    API.heeftOpties = function (regel) { return groepenVan(regel).length > 0; };

    var blad = document.createElement('dialog');
    blad.className = 'bp-blad';
    blad.setAttribute('aria-labelledby', 'bp-blad-titel');
    document.body.appendChild(blad);
    var bladKlaar = null, bladTerug = null, keuzeVolg = 0;

    function hintVoor(set) {
      var max = +set.getAttribute('data-aantal');
      if (max > 1) return set.hasAttribute('data-vrij') ? T.kiesTot(max) : T.kiesPrecies(max);
      return T.kiesEen;
    }

    API.kies = function (regel, klaar, knop) {
      var id = regel.getAttribute('data-item');
      var item = B.items[id];
      var groepen = groepenVan(regel);
      bladKlaar = klaar; bladTerug = knop;
      var html = '<form method="dialog" class="bp-blad-form" novalidate>' +
        '<div class="bp-kap" aria-hidden="true"></div>' +
        '<div class="bp-blad-binnen">' +
        '<div class="bp-blad-kop"><div><h2 id="bp-blad-titel">' + esc(naamVan(id)) + '</h2><p class="bp-blad-prijs">' + euro(item.prijs) + '</p></div>' +
        '<button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon(CONFIG.ikoon.sluit) + '</button></div>' +
        '<div class="bp-blad-rol">';
      groepen.forEach(function (gr, gi) {
        var g = gr.g;
        var type = gr.aantal > 1 ? 'checkbox' : 'radio';
        var vooraf = g.voorkeuze !== false && !g.vrij;
        var std = 0;
        if (g.standaard) gr.waarden.forEach(function (w, i) { if (g.standaard.test(w)) std = i; });
        html += '<fieldset class="bp-groep" data-aantal="' + gr.aantal + '"' + (g.vrij ? ' data-vrij' : '') + '><legend>' + esc(txt(g.naam)) +
          ' <span class="bp-hint" data-bp-hint aria-live="polite">' + (type === 'checkbox' ? (g.vrij ? T.kiesTot(gr.aantal) : T.kiesPrecies(gr.aantal)) : '') + '</span></legend><div class="bp-keuzes">';
        gr.waarden.forEach(function (w, wi) {
          var aan = vooraf && (type === 'radio' ? wi === std : wi < gr.aantal);
          html += '<label class="bp-keuze"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(w) + '"' + (aan ? ' checked' : '') + '><span>' + esc(hoofdletter(w)) + '</span></label>';
        });
        if (g.geen) {
          html += '<label class="bp-keuze bp-keuze-geen"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(txt(g.geen)) + '" data-bp-geen><span>' + esc(txt(g.geen)) + '</span></label>';
        }
        html += '</div></fieldset>';
      });
      if (CONFIG.optieOpmerking) {
        html += '<label class="bp-opm"><span>' + T.opmerking + ' <span class="bp-optioneel">' + T.nietVerplicht + '</span></span>' +
          '<input name="bp-opm" maxlength="80" autocomplete="off" placeholder="' + esc(T.opmerkingVoorbeeld) + '"></label>';
      }
      /* de kop en de knop blijven staan, alleen de keuzes scrollen */
      html += '</div><div class="bp-blad-voet"><button class="knop knop-vol bp-blad-voeg" type="submit">' + ikoon(CONFIG.ikoon.plus) + ' ' + T.voegToe + ' · ' + euro(item.prijs) + '</button></div>' +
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
      var set = e.target.closest('fieldset');
      if (!set) return;
      var hint = set.querySelector('[data-bp-hint]');
      if (hint) hint.classList.remove('fout');
      if (e.target.type !== 'checkbox') { if (hint) hint.textContent = ''; return; }
      /* "kies 2": houd hoogstens het gevraagde aantal aan, de oudste keuze valt af;
         "geen" sluit de andere keuzes uit en andersom */
      var max = +set.getAttribute('data-aantal');
      var geen = set.querySelector('[data-bp-geen]');
      if (e.target === geen) {
        if (geen.checked) set.querySelectorAll('input:checked').forEach(function (i) { if (i !== geen) i.checked = false; });
      } else if (e.target.checked) {
        e.target._bpVolg = ++keuzeVolg;
        if (geen) geen.checked = false;
        var aan = [].slice.call(set.querySelectorAll('input:checked'));
        if (aan.length > max) {
          var oud = aan.filter(function (i) { return i !== e.target; }).sort(function (x, y) { return (x._bpVolg || 0) - (y._bpVolg || 0); })[0];
          if (oud) oud.checked = false;
        }
      }
      if (hint) hint.textContent = geen && geen.checked ? '' : T.kiesNog(set.querySelectorAll('input:checked').length, max);
    });
    blad.addEventListener('submit', function (e) {
      e.preventDefault();
      var keuzes = [], foutSet = null;
      blad.querySelectorAll('fieldset').forEach(function (set) {
        var max = +set.getAttribute('data-aantal');
        var geen = set.querySelector('[data-bp-geen]');
        var aan = [].slice.call(set.querySelectorAll('input:checked')).map(function (i) { return i.value; });
        var goed = geen && geen.checked ? true
          : max > 1 ? (set.hasAttribute('data-vrij') ? aan.length >= 1 && aan.length <= max : aan.length === max)
          : aan.length === 1;
        if (!goed) {
          var h = set.querySelector('[data-bp-hint]');
          if (h) { h.textContent = hintVoor(set); h.classList.add('fout'); }
          foutSet = foutSet || set;
        }
        keuzes.push(aan.join(' + '));
      });
      if (foutSet) {
        var eerste = foutSet.querySelector('input');
        if (eerste) eerste.focus();
        foutSet.scrollIntoView({ block: 'nearest', behavior: KALM ? 'auto' : 'smooth' });
        return;
      }
      var tekst = keuzes.filter(Boolean).join(', ');
      var opm = blad.querySelector('[name="bp-opm"]');
      if (opm && opm.value.trim()) tekst += (tekst ? ' · ' : '') + opm.value.trim().replace(/[|]/g, '/');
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

    function toonCompleet() {
      var mand = B.mand();
      var inMand = {};
      Object.keys(mand).forEach(function (k) { inMand[B.basis(k)] = true; });
      var hoofden = [];
      Object.keys(inMand).forEach(function (id) {
        var c = catVan[id];
        if (CONFIG.compleet.hoofdCategorieen.indexOf(c) !== -1 && hoofden.indexOf(c) === -1) hoofden.push(c);
      });
      var hoofd = hoofden[0];
      var tips = [];
      if (hoofd) {
        CONFIG.compleet.groepen.forEach(function (g) {
          if (g.nietBij && hoofden.every(function (c) { return g.nietBij.indexOf(c) !== -1; })) return;
          var kandidaten = g.ids ? g.ids.filter(function (id) { return B.items[id]; }) : itemsIn(g.categorie).map(function (i) { return i.id; });
          if (!kandidaten.length) return;
          if (kandidaten.some(function (id) { return inMand[id]; })) return;
          var keuze = (g.bij && g.bij[hoofd] && B.items[g.bij[hoofd]]) ? g.bij[hoofd] : kandidaten[0];
          tips.push({ id: keuze, reden: txt(g.reden) });
        });
      }
      tips = tips.slice(0, CONFIG.compleet.max);
      compleet.hidden = !tips.length;
      if (!tips.length) { compleet.innerHTML = ''; return; }
      compleet.innerHTML = '<p class="bp-compleet-kop">' + ikoon(CONFIG.ikoon.compleet) + ' ' + T.compleet + '</p><div class="bp-tips">' +
        tips.map(function (t) {
          var n = naamVan(t.id), p = euro(B.items[t.id].prijs);
          return '<button type="button" class="bp-tip" data-bp-tip="' + t.id + '" aria-label="' + esc(T.toevoegen(n, p)) + '">' +
            '<span class="bp-tip-tekst"><span class="bp-tip-naam">' + esc(n) + '</span>' + (t.reden ? '<span class="bp-tip-reden">' + esc(t.reden) + '</span>' : '') + '</span>' +
            '<span class="bp-tip-prijs">' + p + '</span><span class="bp-tip-plus" aria-hidden="true">' + ikoon(CONFIG.ikoon.plus) + '</span></button>';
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
       3. tijdkiezer met drukte (afhalen en bezorgen)
       ================================================================= */
    var select = document.getElementById('afhaaltijd');
    var kiezer = document.createElement('div');
    kiezer.className = 'bp-tijd';
    if (select) {
      var label = document.querySelector('[data-tijd-label]');
      if (label) { label.id = label.id || 'bp-tijd-label'; kiezer.setAttribute('role', 'group'); kiezer.setAttribute('aria-labelledby', label.id); }
      /* buiten het <label> zetten, zodat een tik op de kiezer niet als tik op het label telt */
      var anker = select.closest('label') || select;
      anker.parentNode.insertBefore(kiezer, anker.nextSibling);
      select.hidden = true;
    }
    var gekozenDag = null;
    var wijzeNu = B.wijze ? B.wijze() : 'afhalen';

    function inPiek(m) {
      var p = CONFIG.tijden.piek || [];
      var vensters = Array.isArray(p[0]) ? p : [p];
      return vensters.some(function (v) { return v.length === 2 && m >= minuten(v[0]) && m <= minuten(v[1]); });
    }
    function druktePeil(dag, tijd) {
      return hash(dag + ' ' + tijd) * 0.62 + (inPiek(minuten(tijd)) ? 0.38 : 0);
    }
    function niveau(score) { return score >= 0.72 ? 'druk' : score >= 0.42 ? 'normaal' : 'rustig'; }
    function dagdeelVan(tijd) {
      var delen = CONFIG.tijden.dagdelen || [];
      for (var i = 0; i < delen.length; i++) { if (!delen[i].tot || minuten(tijd) < minuten(delen[i].tot)) return i; }
      return delen.length - 1;
    }

    function dagLabel(dagIso) {
      var d = new Date(dagIso + 'T12:00:00');
      var nu = new Date(); nu.setHours(12, 0, 0, 0);
      var verschil = Math.round((d - nu) / 86400000);
      if (verschil === 0) return T.vandaag;
      if (verschil === 1) return T.morgen;
      return hoofdletter(d.toLocaleDateString(EN ? 'en-GB' : 'nl-NL', { weekday: 'short', day: 'numeric' }).replace('.', ''));
    }

    function bouwKiezer() {
      if (!select) return;
      var w = W(wijzeNu);
      var opties = [].slice.call(select.options);
      var dagen = [];
      var perDag = {};
      opties.forEach(function (o) {
        var dag = o.getAttribute('data-dag');
        if (!dag) return;
        if (!perDag[dag]) { perDag[dag] = []; dagen.push(dag); }
        perDag[dag].push(o);
      });
      /* drukte per slot, en per dag een paar volle slots (alleen in de piek) */
      dagen.forEach(function (dag) {
        var slots = perDag[dag].filter(function (o) { return o.value !== 'zsm'; });
        slots.forEach(function (o) { o._score = druktePeil(dag, o.getAttribute('data-tijd')); o._niveau = niveau(o._score); o.disabled = false; });
        var r = CONFIG.tijden.volPerDag;
        var aantalVol = Math.min(slots.length - 1, r[0] + Math.floor(hash(dag) * (r[1] - r[0] + 1)));
        slots.slice().sort(function (a, b) { return b._score - a._score; }).slice(0, Math.max(0, aantalVol)).forEach(function (o) {
          if (o._score >= 0.72) { o._niveau = 'vol'; o.disabled = true; }
        });
      });
      if (!select.value || (select.selectedOptions[0] && select.selectedOptions[0].disabled)) {
        var vrij = opties.filter(function (o) { return !o.disabled; })[0];
        if (vrij) select.value = vrij.value;
      }
      var huidig = select.selectedOptions[0];
      if (!gekozenDag || !perDag[gekozenDag]) gekozenDag = huidig ? huidig.getAttribute('data-dag') : dagen[0];

      /* live keukenregel */
      var nu = new Date();
      var nuMin = nu.getHours() * 60 + nu.getMinutes();
      var open = (CONFIG.tijden.dicht || []).indexOf(nu.getDay()) === -1 &&
        nuMin >= minuten(CONFIG.tijden.keukenOpen[0]) && nuMin < minuten(CONFIG.tijden.keukenOpen[1]);
      var keuken, zsmTekst = w.zsmKort;
      if (open) {
        var kwartier = twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15);
        var nv = niveau(druktePeil(iso(nu), kwartier));
        keuken = '<span class="bp-stip ' + nv + '" aria-hidden="true"></span><span>' + w.keukenNu(T.drukte[nv], w.klaarIn[nv]) + '</span>';
        /* "zo snel mogelijk" noemt dezelfde wachttijd als de keukenregel erboven */
        zsmTekst = '± ' + w.klaarIn[nv] + ' min';
      } else {
        keuken = ikoon(CONFIG.ikoon.klok) + '<span>' + w.keukenDicht + '</span>';
      }

      var html = '<p class="bp-keuken">' + keuken + '</p>';
      html += '<div class="bp-dagen" role="group" aria-label="' + T.dag + '">' + dagen.map(function (dag) {
        return '<button type="button" class="slot bp-dag" data-bp-dag="' + dag + '" aria-pressed="' + (dag === gekozenDag) + '">' + esc(dagLabel(dag)) + '</button>';
      }).join('') + '</div>';
      var vorigDeel = -1;
      html += '<div class="bp-slots" role="group" aria-label="' + T.tijd + '">' + (perDag[gekozenDag] || []).map(function (o) {
        var gekozen = o.value === select.value;
        if (o.value === 'zsm') {
          return '<button type="button" class="slot bp-slot bp-zsm" data-bp-slot="zsm" aria-pressed="' + gekozen + '">' + ikoon(CONFIG.ikoon.zsm) + ' ' + T.zsm + ' <span class="bp-zsm-tijd">' + zsmTekst + '</span></button>';
        }
        var t = o.getAttribute('data-tijd');
        var nvs = o._niveau;
        var kop = '';
        if ((CONFIG.tijden.dagdelen || []).length) {
          var deel = dagdeelVan(t);
          if (deel !== vorigDeel) { kop = '<p class="bp-dagdeel">' + esc(txt(CONFIG.tijden.dagdelen[deel].naam)) + '</p>'; vorigDeel = deel; }
        }
        return kop + '<button type="button" class="slot bp-slot' + (nvs === 'vol' ? ' bp-vol' : '') + '" data-bp-slot="' + esc(o.value) + '" aria-pressed="' + gekozen + '"' +
          (nvs === 'vol' ? ' disabled' : '') + ' aria-label="' + esc(T.slotLabel(T.tijdKort(t), T.drukte[nvs])) + '">' +
          '<span class="bp-slot-tijd">' + T.tijdKort(t) + '</span>' +
          (nvs === 'vol' ? '<span class="bp-slot-vol" aria-hidden="true">' + T.drukte.vol + '</span>' : '<span class="bp-stip ' + nvs + '" aria-hidden="true"></span>') + '</button>';
      }).join('') + '</div>';
      html += '<p class="bp-legenda" aria-hidden="true">' + ['rustig', 'normaal', 'druk'].map(function (n) {
        return '<span><span class="bp-stip ' + n + '"></span>' + T.drukte[n] + '</span>';
      }).join('') + '<span><span class="bp-slot-vol">' + T.drukte.vol + '</span></span></p>';
      var sel = select.selectedOptions[0];
      html += '<p class="bp-gekozen" aria-live="polite">' + (sel ? esc(T.gekozen(sel.value === 'zsm' ? T.zsm : sel.textContent.replace(/\d{1,2}:\d{2}/, T.tijdKort), sel._niveau ? T.drukte[sel._niveau] : zsmTekst)) : '') + '</p>';
      kiezer.innerHTML = html;
    }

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
    document.addEventListener('bestel:tijden', function (e) {
      wijzeNu = (e.detail && e.detail.wijze) || (B.wijze ? B.wijze() : 'afhalen');
      gekozenDag = null;
      bouwKiezer();
    });

    /* =================================================================
       4. bon, bestelstatus, agenda, route, pil-balkje
       ================================================================= */
    var zaakAdres = CONFIG.zaak.adres + ', ' + CONFIG.zaak.plaats;
    var routeUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(zaakAdres);

    function gekozenMoment(d) {
      if (d.tijdWaarde === 'zsm' || !d.tijd) {
        /* zelfde wachttijd als de keukenregel op het moment van bestellen */
        var nu = new Date();
        var nv = niveau(druktePeil(iso(nu), twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15)));
        var wk = W(d.wijze).klaarIn;
        return new Date(nu.getTime() + (wk[nv] || wk.rustig) * 60000);
      }
      return new Date(d.dag + 'T' + d.tijd + ':00');
    }
    function stapVan(t, demoAltijd) {
      var w = W(t.wijze);
      var nu = Date.now(), m = new Date(t.moment).getTime();
      var model = nu >= m - w.klaarVoor * 60000 ? 2 : nu >= m - w.keukenVoor * 60000 ? 1 : 0;
      /* de versnelde demo telt alleen mee als het moment binnen het uur ligt;
         anders zou een bestelling voor morgen nu al "klaar" heten */
      var demo = (demoAltijd || (m - nu) <= 60 * 60000) ? (t.demoStap || 0) : 0;
      return Math.max(model, demo);
    }
    function momentTekst(t, klein) {
      var m = new Date(t.moment);
      var dag = dagLabel(iso(m));
      if (klein && !EN) dag = dag.charAt(0).toLowerCase() + dag.slice(1);
      return (dag.toLowerCase() === T.vandaag.toLowerCase() ? '' : dag + ' ') + T.tijdKort(hhmm(m));
    }
    function icsHref(t) {
      var w = W(t.wijze);
      var m = new Date(t.moment);
      var eind = new Date(m.getTime() + CONFIG.tracker.agendaDuur * 60000);
      function stamp(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
      function veilig(s) { return String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, function (c) { return '\\' + c; }); }
      var regels = t.regels.map(function (r) { return r.aantal + 'x ' + r.naam + (r.opties ? ' (' + r.opties + ')' : ''); });
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//' + CONFIG.zaak.naam + '//NL', 'BEGIN:VEVENT',
        'UID:' + t.id + '@' + CONFIG.zaak.domein,
        'DTSTART:' + stamp(m), 'DTEND:' + stamp(eind),
        'SUMMARY:' + veilig(w.agendaTitel + ' (' + t.id + ')'),
        'DESCRIPTION:' + regels.map(veilig).join('\\n') + '\\n' + veilig(T.totaal + ' ' + euro(t.totaal)),
        'LOCATION:' + veilig(w.route === false && t.adres ? t.adres : zaakAdres),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    }

    function trackerHtml(t) {
      var w = W(t.wijze);
      var s = stapVan(t);
      return '<div class="bp-tracker" data-bp-tracker data-stap="' + s + '">' +
        '<div class="bp-balk" aria-hidden="true"><span class="bp-balk-vul"></span></div>' +
        '<ol class="bp-stappen">' + w.stappen.map(function (naam, i) {
          return '<li class="bp-stap' + (i <= s ? ' gedaan' : '') + '"' + (i === s ? ' aria-current="step"' : '') + '><span class="bp-stap-bord">' + ikoon(w.ikonen[i]) + '</span><span class="bp-stap-naam">' + naam + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="bp-status-nu" aria-live="polite">' + T.statusNu(w.statusKort[s]) + '</p></div>';
    }
    function bonHtml(t) {
      var w = W(t.wijze);
      return '<div class="bp-bon-wrap"><div class="bp-bon">' +
        '<div class="bp-bon-kop">' + ikoon(CONFIG.ikoon.logo) + '<span class="bp-bon-naam">' + esc(CONFIG.zaak.naam) + '</span><span class="bp-bon-adres"><span>' + esc(CONFIG.zaak.adres) + '</span> · <span>' + esc(CONFIG.zaak.plaats) + '</span></span></div>' +
        '<p class="bp-bon-soort">' + w.bon + '</p>' +
        '<ul class="bp-bon-regels">' + t.regels.map(function (r) {
          return '<li><span class="bp-bon-n">' + r.aantal + '×</span><span class="bp-bon-wat">' + esc(r.toon || r.naam) + (r.opties ? '<span class="bp-bon-opt">' + esc(r.opties) + '</span>' : '') + '</span><span class="bp-bon-p">' + euro(r.prijs * r.aantal) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="bp-bon-totaal"><span>' + T.totaal + '</span><span>' + euro(t.totaal) + '</span></p>' +
        '<dl class="bp-bon-meta"><div><dt>' + T.bestelnummer + '</dt><dd>' + esc(t.id) + '</dd></div><div><dt>' + w.moment + '</dt><dd>' + esc(momentTekst(t)) + '</dd></div>' +
        (w.adresLabel && t.adres ? '<div class="bp-bon-breed"><dt>' + w.adresLabel + '</dt><dd>' + esc(t.adres) + '</dd></div>' : '') + '</dl>' +
        '<p class="bp-bon-voet">' + w.betalen + '</p>' +
        '</div></div>';
    }
    function actiesHtml(t) {
      var w = W(t.wijze);
      return '<div class="bp-acties' + (w.route === false ? ' bp-acties-een' : '') + '">' +
        '<a class="knop knop-lijn" href="' + icsHref(t) + '" download="' + CONFIG.zaak.domein.split('.')[0] + '-' + w.agendaBestand + '.ics">' + ikoon(CONFIG.ikoon.agenda) + ' ' + T.agenda + '</a>' +
        (w.route === false ? '' : '<a class="knop knop-lijn" href="' + routeUrl + '" target="_blank" rel="noopener">' + ikoon(CONFIG.ikoon.route) + ' ' + T.route + '</a>') + '</div>';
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
      tr.querySelector('.bp-status-nu').textContent = T.statusNu(W(t.wijze).statusKort[s]);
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
      var wijze = d.wijze || 'afhalen';
      var t = {
        id: d.id, totaal: d.totaal, wijze: wijze,
        adres: wijze === 'bezorgen' ? [d.adres, d.postcode].filter(Boolean).join(', ') : '',
        moment: gekozenMoment(d).toISOString(), geplaatst: new Date().toISOString(), demoStap: 0,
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

    /* pil-balkje bij terugkomst, tot het gekozen moment voorbij is */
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
      var doel = document.querySelector(CONFIG.dom.pil) || document.querySelector('main');
      if (!doel) return;
      var w = W(t.wijze);
      var pil = document.createElement('div');
      pil.className = 'bp-pil';
      pil.setAttribute('role', 'status');
      pil.innerHTML = '<span class="bp-pil-ikoon">' + ikoon(w.pilIkoon) + '</span><span class="bp-pil-tekst">' + esc(T.pil(t.id, w.statusKort[stapVan(t)], momentTekst(t, true))) + '</span>' +
        '<button type="button" class="bp-pil-knop" data-bp-pil-open>' + T.pilKnop + ikoon(CONFIG.ikoon.pijl) + '</button>';
      doel.insertBefore(pil, doel.firstChild);
      pil.querySelector('[data-bp-pil-open]').addEventListener('click', function () {
        dialoog.innerHTML = '<div class="bp-kap" aria-hidden="true"></div><div class="bp-dialoog-binnen">' +
          '<div class="bp-blad-kop"><h2 id="bp-dialoog-titel">' + T.jouwBestelling + '</h2><button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon(CONFIG.ikoon.sluit) + '</button></div>' +
          trackerHtml(t) + bonHtml(t) + actiesHtml(t) + '</div>';
        if (dialoog.showModal) dialoog.showModal(); else dialoog.setAttribute('open', '');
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
    var balk = document.querySelector(CONFIG.dom.balk);
    var actief = {};
    var dieetEl = document.createElement('div');
    dieetEl.className = 'bp-dieet';
    dieetEl.setAttribute('role', 'group');
    dieetEl.setAttribute('aria-label', T.dieetLabel);
    dieetEl.innerHTML = (T.dieetKort ? '<span class="bp-dieet-label" aria-hidden="true">' + T.dieetKort + '</span>' : '') +
      CONFIG.dieet.map(function (f) {
        return '<button type="button" class="chip bp-dieet-chip" data-bp-dieet="' + f.sleutel + '" aria-pressed="false">' + (f.ikoon ? ikoon(f.ikoon) : '') + ikoon(CONFIG.ikoon.vink, 'bp-vink') + esc(txt(f.label)) + '</button>';
      }).join('') + '<span class="bp-treffers" aria-live="polite" data-bp-treffers></span>' +
      (CONFIG.dieetVast ? '<span class="bp-dieet-vast">' + ikoon(CONFIG.ikoon.vink) + esc(txt(CONFIG.dieetVast)) + '</span>' : '');
    var leegEl = document.createElement('div');
    leegEl.className = 'bp-leeg';
    leegEl.hidden = true;
    leegEl.innerHTML = '<p>' + T.leeg + '</p><button type="button" class="knop knop-lijn" data-bp-wis>' + T.wis + '</button>';
    var nootEl = document.createElement('p');
    nootEl.className = 'bp-dieet-noot';
    nootEl.hidden = true;
    if (balk) {
      var voor = CONFIG.dom.dieetVoor ? balk.querySelector(CONFIG.dom.dieetVoor) : null;
      if (voor) voor.parentNode.insertBefore(dieetEl, voor); else balk.appendChild(dieetEl);
      var na = (CONFIG.dom.nootNa && document.querySelector(CONFIG.dom.nootNa)) || balk;
      na.parentNode.insertBefore(nootEl, na.nextSibling);
      nootEl.parentNode.insertBefore(leegEl, nootEl.nextSibling);
    }
    /* badges op de kaart bij filters met "markeer" (bijv. GV), als de kaart die nog niet toont */
    CONFIG.dieet.forEach(function (f) {
      if (!f.markeer || !f.ids) return;
      f.ids.forEach(function (id) {
        var h = document.querySelector('.bestel-regel[data-item="' + id + '"] h3');
        if (h && !h.querySelector('.badge')) h.insertAdjacentHTML('beforeend', '<span class="badge gv" title="' + T.gv + '">GV</span>');
      });
    });

    function past(f, r, cat) {
      var id = r.getAttribute('data-item');
      var cId = (cat.id || '').replace(/^bestel-/, '');
      return (f.categorieen && f.categorieen.indexOf(cId) !== -1) ||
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
      var noten = aan.filter(function (f) { return f.noot; }).map(function (f) { return txt(f.noot); });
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
        '<ol class="bp-vakjes" aria-label="' + esc(T.stempelStand(gevuld, max)) + '">' + vakjes + '</ol>' +
        '<p class="bp-stempel-stand"' + (vers ? ' aria-live="polite"' : '') + '>' + (vers ? T.stempelErbij + ' · ' : '') + T.stempelStand(gevuld, max) + '</p></div>';
    }
    var stempelPlek = document.createElement('div');
    stempelPlek.className = 'bp-stempel-plek';
    if (stapKiezen) {
      /* direct onder het accountblok, boven de voetnoten van het mandje */
      var accountPlek = stapKiezen.querySelector('[data-account-plek]');
      if (accountPlek) accountPlek.parentNode.insertBefore(stempelPlek, accountPlek.nextSibling);
      else stapKiezen.appendChild(stempelPlek);
    }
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
