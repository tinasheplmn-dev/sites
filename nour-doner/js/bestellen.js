/* Nour Döner: het online bestelsysteem, powered by Mettafel.
   Afhalen of bezorgen, zoeken en categoriechips, favorietenlabels,
   een licht "account op dit toestel" (localStorage, geen wachtwoord)
   met bestel-opnieuw, en een tweetalige interface (nl/en).
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar en staat
   er een telefoonnummer; de plusknoppen doen dan niets.
   Demo-afspraak: geen online betaling, betalen bij ontvangst.
   Bestelsysteem-plus (js/bestel-plus.js) haakt in via window.Bestellen en de
   events bestel:mand, bestel:tijden, bestel:gefilterd en bestel:geplaatst. */
(function () {
  'use strict';

  var EN = document.documentElement.lang === 'en';
  var T = EN ? {
    leeg: 'Still empty. Pick something delicious from the menu.',
    naamFout: 'Fill in your name so we know whose order it is.',
    telFout: 'Fill in a phone number we can reach you on.',
    adresFout: 'Fill in your street and house number.',
    postcodeFout: 'Fill in your postcode and town.',
    mandLeegFout: 'Your basket is empty.',
    verstuurFout: function (m) { return 'Sending failed (' + m + '). Please try again, or call us on 073 785 1385.'; },
    versturen: 'Sending...', plaats: 'Place order',
    zsmAfhaal: 'As soon as possible (± 20 minutes)', zsmBezorg: 'As soon as possible (± 45 minutes)',
    vandaag: 'Today', tijdAfhaal: 'Collection time', tijdBezorg: 'Delivery time',
    bevestigBezorg: function (naam, n, tot, tijd, adres) { return 'Thank you ' + naam + "! We're on it. Your order (" + n + ' dishes, ' + tot + ') is on its way: ' + tijd + ', to ' + adres + '. You pay at the door, by card or in cash.'; },
    bevestigAfhaal: function (naam, n, tot, tijd) { return 'Thank you ' + naam + "! We're on it. Your order (" + n + ' dishes, ' + tot + ') will be ready: ' + tijd + ', at Leeghwaterlaan 131. You pay on collection, by card or in cash.'; },
    bekijk: function (n, tot) { return 'View your order (' + n + ') · ' + tot; },
    accountMaak: 'Create an account',
    accountNoot: 'Saved on this device only, no password needed.',
    accountNaam: 'Your name', accountTel: 'Phone number', accountOpslaan: 'Save',
    accountHoi: function (naam) { return 'Hoi ' + naam + '!'; },
    accountWissen: 'remove my details',
    opnieuw: function (n, tot) { return 'Order again: ' + n + ' dishes · ' + tot; },
    accountKlaarNoot: 'Save your details and this order on this device, so next time is a one-tap job.',
    accountKlaarKnop: 'Create an account for next time',
    accountKlaarGelukt: 'Saved! Next time your details and "order again" will be ready for you.',
    minder: function (n) { return 'One ' + n + ' less'; }, meer: function (n) { return 'One more ' + n; },
  } : {
    leeg: 'Nog leeg. Kies iets lekkers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    adresFout: 'Vul je straat en huisnummer in.',
    postcodeFout: 'Vul je postcode en plaats in.',
    mandLeegFout: 'Je mandje is leeg.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het opnieuw, of bel ons op 073 785 1385.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsmAfhaal: 'Zo snel mogelijk (± 20 minuten)', zsmBezorg: 'Zo snel mogelijk (± 45 minuten)',
    vandaag: 'Vandaag', tijdAfhaal: 'Afhaaltijd', tijdBezorg: 'Bezorgtijd',
    bevestigBezorg: function (naam, n, tot, tijd, adres) { return 'Dankjewel ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + ' ' + (n === 1 ? 'gerecht' : 'gerechten') + ', ' + tot + ') komt eraan: ' + tijd + ', op ' + adres + '. Betalen doe je aan de deur, met pin of contant.'; },
    bevestigAfhaal: function (naam, n, tot, tijd) { return 'Dankjewel ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + ' ' + (n === 1 ? 'gerecht' : 'gerechten') + ', ' + tot + ') staat klaar: ' + tijd + ', Leeghwaterlaan 131. Betalen doe je bij het afhalen, met pin of contant.'; },
    bekijk: function (n, tot) { return 'Bekijk je bestelling (' + n + ') · ' + tot; },
    accountMaak: 'Maak een account',
    accountNoot: 'Alleen opgeslagen op dit toestel, geen wachtwoord nodig.',
    accountNaam: 'Je naam', accountTel: 'Telefoonnummer', accountOpslaan: 'Opslaan',
    accountHoi: function (naam) { return 'Hoi ' + naam + '!'; },
    accountWissen: 'gegevens wissen',
    opnieuw: function (n, tot) { return 'Bestel opnieuw: ' + n + ' gerechten · ' + tot; },
    accountKlaarNoot: 'Bewaar je gegevens en deze bestelling op dit toestel, dan is het de volgende keer één tik.',
    accountKlaarKnop: 'Maak een account voor de volgende keer',
    accountKlaarGelukt: 'Opgeslagen! De volgende keer staan je gegevens en "bestel opnieuw" voor je klaar.',
    minder: function (n) { return 'Eén ' + n + ' minder'; }, meer: function (n) { return 'Nog een ' + n; },
  };

  var KAART = window.KAART || [];
  var ITEMS = {};
  KAART.forEach(function (c) { c.items.forEach(function (i) { ITEMS[i.id] = i; }); });

  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
  function bewaarBlok(sleutel, waarde) {
    try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) { /* geen opslag, geen ramp */ }
  }
  function leesBlok(sleutel) {
    try { return JSON.parse(localStorage.getItem(sleutel) || 'null'); } catch (e) { return null; }
  }

  /* Een mandregel heeft als sleutel het gerecht-id, of bij gekozen opties
     "id|<opties>" (bijv. "broodje-3|knoflooksaus"); zo wordt hetzelfde gerecht met
     andere opties een eigen regel. Een meerprijs staat in de optietekst zelf
     ("... (+ € 1,00)"), zodat hij ook na herladen klopt. Oude mandjes (alleen id) blijven werken. */
  function basis(k) { return String(k).split('|')[0]; }
  function optiesVan(k) { var d = String(k).split('|')[1]; try { return d ? decodeURIComponent(d) : ''; } catch (e) { return ''; } }
  function itemVan(k) { return ITEMS[basis(k)]; }
  function meerprijs(tekst) {
    var som = 0;
    String(tekst || '').replace(/\(\+\s*€\s*(\d+(?:[.,]\d{1,2})?)\)/g, function (m, b) { som += parseFloat(b.replace(',', '.')) || 0; return m; });
    return som;
  }
  function prijsVan(k) { return Math.round((itemVan(k).prijs + meerprijs(optiesVan(k))) * 100) / 100; }
  /* getoonde naam uit de (vertaalde) kaart; naar de keuken gaat de naam uit kaartdata */
  function toonNaam(k) {
    var h = document.querySelector('.bestel-regel[data-item="' + basis(k) + '"] .naam');
    return h && h.firstChild ? h.firstChild.textContent.trim() : itemVan(k).naam;
  }

  var mand = {};
  var bewaard = leesBlok('nour-mand') || {};
  Object.keys(bewaard).forEach(function (id) {
    if (itemVan(id) && bewaard[id] > 0) mand[id] = Math.min(20, bewaard[id] | 0);
  });

  var stapKiezen = document.getElementById('mandje-stap-kiezen');
  var stapAfronden = document.getElementById('mandje-stap-afronden');
  var stapKlaar = document.getElementById('mandje-stap-klaar');
  var regelsEl = document.querySelector('[data-mandje-regels]');
  var totaalWrap = document.querySelector('[data-mandje-totaal]');
  var naarAfronden = document.querySelector('[data-naar-afronden]');
  var zwever = document.querySelector('[data-mandje-zwever]');
  var zweverTekst = document.querySelector('[data-zwever-tekst]');
  var actiebalk = document.querySelector('[data-mobielcta]');
  if (actiebalk) actiebalk.remove();   /* op deze pagina zweeft het mandje al */

  /* categorieën inklappen behalve de eerste; zonder JavaScript staat alles open */
  var cats = document.querySelectorAll('.bestel-menu .menu-categorie');
  cats.forEach(function (d, i) { d.open = i === 0; });

  function totaal() {
    return Object.keys(mand).reduce(function (som, id) { return som + prijsVan(id) * mand[id]; }, 0);
  }
  function aantalStuks() {
    return Object.keys(mand).reduce(function (som, id) { return som + mand[id]; }, 0);
  }
  function bewaar() { bewaarBlok('nour-mand', mand); }

  function aantalVan(id) {
    return Object.keys(mand).reduce(function (som, k) { return som + (basis(k) === id ? mand[k] : 0); }, 0);
  }
  function toonRegel(regel) {
    var id = regel.getAttribute('data-item');
    var n = aantalVan(id);
    var min = regel.querySelector('[data-min]');
    var aant = regel.querySelector('[data-aantal]');
    min.hidden = n === 0;
    aant.hidden = n === 0;
    aant.textContent = n;
    regel.querySelector('[data-plus]').classList.toggle('vol', n > 0);
  }

  function toonMand() {
    var ids = Object.keys(mand);
    if (!ids.length) {
      regelsEl.innerHTML = '<p class="mandje-leeg">' + T.leeg + '</p>';
    } else {
      regelsEl.innerHTML = ids.map(function (id) {
        var opt = optiesVan(id);
        var optHtml = opt ? ' <span class="mandje-opties">· ' + esc(opt) + '</span>' : '';
        var nm = esc(toonNaam(id));
        return '<div class="mandje-regel" data-mand-sleutel="' + esc(id) + '"><span class="n">' + mand[id] + '× ' + nm + optHtml + '</span>' +
          '<span class="mandje-regel-rechts"><span class="mandje-prijs">' + euro(prijsVan(id) * mand[id]) + '</span>' +
          '<span class="mandje-tel"><button type="button" class="mandje-telknop" data-mand-min aria-label="' + T.minder(nm) + '">−</button>' +
          '<button type="button" class="mandje-telknop" data-mand-plus aria-label="' + T.meer(nm) + '">+</button></span></span></div>';
      }).join('');
    }
    var t = euro(totaal());
    document.querySelectorAll('[data-totaal]').forEach(function (el) { el.textContent = t; });
    totaalWrap.hidden = !ids.length;
    naarAfronden.disabled = !ids.length;
    if (zwever) {
      zwever.hidden = !ids.length || !stapAfronden.hidden || !stapKlaar.hidden;
      zweverTekst.textContent = T.bekijk(aantalStuks(), t);
    }
    document.dispatchEvent(new CustomEvent('bestel:mand', { detail: { mand: mand } }));
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* voeg een regel toe (sleutel = id of id|opties); gebruikt door de plusknoppen,
     het keuzeblad en de suggesties in bestel-plus.js. Een meerprijs zit in de optietekst. */
  function voeg(sleutel, n) {
    if (!itemVan(sleutel)) return;
    n = n || 1;
    mand[sleutel] = Math.max(0, Math.min(20, (mand[sleutel] || 0) + n));
    if (!mand[sleutel]) delete mand[sleutel];
    var regel = document.querySelector('.bestel-regel[data-item="' + basis(sleutel) + '"]');
    if (regel) toonRegel(regel);
    toonMand(); bewaar();
    if (zwever && !zwever.hidden && n > 0) { zwever.classList.remove('puls'); void zwever.offsetWidth; zwever.classList.add('puls'); }
  }
  function sleutelMet(id, opties) { return opties ? id + '|' + encodeURIComponent(opties) : id; }

  regelsEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-mand-min], [data-mand-plus]');
    if (!k) return;
    var sleutel = k.closest('[data-mand-sleutel]').getAttribute('data-mand-sleutel');
    voeg(sleutel, k.hasAttribute('data-mand-plus') ? 1 : -1);
    var terug = regelsEl.querySelector('[data-mand-sleutel="' + sleutel.replace(/"/g, '\\"') + '"] [' + (k.hasAttribute('data-mand-plus') ? 'data-mand-plus' : 'data-mand-min') + ']');
    if (terug) terug.focus();
  });

  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    if (!ITEMS[id]) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      var k = this;
      function erbij(opties) {
        voeg(sleutelMet(id, opties), 1);
        /* micro-feedback: knopje popt, mandje-zwever pulseert even mee */
        k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop');
      }
      /* gerechten met een keuze (saus, brood) openen eerst het keuzeblad uit bestel-plus.js */
      var plus = window.BestelPlus;
      if (plus && plus.heeftOpties && plus.heeftOpties(regel)) plus.kies(regel, erbij, k);
      else erbij('');
    });
    regel.querySelector('[data-min]').addEventListener('click', function () {
      /* haal de laatst toegevoegde variant van dit gerecht weg */
      var varianten = Object.keys(mand).filter(function (k) { return basis(k) === id; });
      if (!varianten.length) return;
      voeg(varianten[varianten.length - 1], -1);
    });
    toonRegel(regel);
  });

  /* ---------- zoeken en categoriechips ---------- */
  var zoek = document.querySelector('[data-bestel-zoek]');
  var zoekLeeg = document.querySelector('[data-zoek-leeg]');
  /* filteren: de zoekbalk plus een optioneel extra filter (window.BestelPlus.filter,
     de dieetchips); geeft het aantal treffers terug */
  function filter() {
    var q = zoek ? zoek.value.trim().toLowerCase() : '';
    var plus = window.BestelPlus;
    var extra = plus && plus.filter ? plus.filter : null;
    var actief = !!q || !!extra;
    var treffers = 0;
    cats.forEach(function (cat) {
      var inCat = 0;
      cat.querySelectorAll('.bestel-regel').forEach(function (r) {
        var raak = (!q || (r.getAttribute('data-zoektekst') || '').indexOf(q) !== -1) && (!extra || extra(r, cat));
        r.hidden = !raak;
        if (raak) inCat++;
      });
      cat.hidden = actief && !inCat;
      if (actief && inCat) cat.open = true;
      treffers += inCat;
    });
    if (!actief) cats.forEach(function (d, i) { d.open = i === 0; });
    if (zoekLeeg) zoekLeeg.hidden = !q || treffers > 0 || !!extra;
    document.dispatchEvent(new CustomEvent('bestel:gefilterd', { detail: { treffers: treffers, zoek: q } }));
    return treffers;
  }
  if (zoek) zoek.addEventListener('input', filter);
  document.querySelectorAll('[data-chip]').forEach(function (chip) {
    chip.addEventListener('click', function (e) {
      e.preventDefault();
      if (zoek && zoek.value) { zoek.value = ''; zoek.dispatchEvent(new Event('input')); }
      var doel = document.getElementById('bestel-' + chip.dataset.chip);
      if (!doel) return;
      cats.forEach(function (d) { d.open = d === doel; });
      doel.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  });

  /* ---------- tijden binnen de echte openingstijden ---------- */
  /* elke dag open 12:45-21:30; laatste moment 21:15, kwartierstappen */
  var wijze = 'afhalen';
  function open(dag) { return true; }
  /* aantal open dagen met tijden in de lijst (de dagchips in bestel-plus.js);
     zonder bestel-plus blijft het bij de eerstvolgende dag, zoals voorheen */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var dag = new Date(nu);
    var gevonden = 0;
    var DAGEN = (window.BestelPlus && window.BestelPlus.dagen) || 1;
    for (var d = 0; d < 14 && gevonden < DAGEN; d++) {
      if (open(dag.getDay())) {
        var van = new Date(dag); van.setHours(12, 45, 0, 0);
        var tot = new Date(dag); tot.setHours(21, 15, 0, 0);
        var vroegst = new Date(Math.max(van.getTime(), nu.getTime() + 20 * 60000));
        vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
        if (vroegst <= tot) {
          gevonden++;
          var vandaag = dag.toDateString() === nu.toDateString();
          if (vandaag && (nu.getHours() + nu.getMinutes() / 60) >= 12.75) {
            lijst.push({ w: 'zsm', t: wijze === 'bezorgen' ? T.zsmBezorg : T.zsmAfhaal, dag: iso(dag), tijd: '' });
          }
          for (var s = new Date(vroegst); s <= tot; s = new Date(s.getTime() + 15 * 60000)) {
            var hh = String(s.getHours()).padStart(2, '0') + ':' + String(s.getMinutes()).padStart(2, '0');
            var label = vandaag ? T.vandaag + ' ' + hh : s.toLocaleDateString(EN ? 'en-GB' : 'nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + hh;
            lijst.push({ w: (vandaag ? 'vandaag' : s.toLocaleDateString('nl-NL')) + ' ' + hh, t: label, dag: iso(s), tijd: hh });
          }
        }
      }
      dag.setDate(dag.getDate() + 1);
      dag.setHours(0, 0, 0, 0);
    }
    return lijst;
  }

  var select = document.getElementById('afhaaltijd');
  function vulTijden() {
    select.innerHTML = tijden().map(function (o) { return '<option value="' + o.w + '" data-dag="' + o.dag + '" data-tijd="' + o.tijd + '">' + o.t + '</option>'; }).join('');
    document.dispatchEvent(new CustomEvent('bestel:tijden', { detail: { select: select, wijze: wijze } }));
  }

  /* ---------- afhalen of bezorgen ---------- */
  var wijzeWrap = document.getElementById('wijze');
  var bezorgVelden = document.getElementById('bezorg-velden');
  var tijdLabel = document.querySelector('[data-tijd-label]');
  if (wijzeWrap) {
    wijzeWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wijze]');
      if (!b) return;
      wijze = b.dataset.wijze;
      wijzeWrap.querySelectorAll('.slot').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b)); });
      bezorgVelden.hidden = wijze !== 'bezorgen';
      if (tijdLabel) tijdLabel.textContent = wijze === 'bezorgen' ? T.tijdBezorg : T.tijdAfhaal;
      vulTijden();
    });
  }

  /* ---------- account op dit toestel + bestel opnieuw ---------- */
  var accountPlek = document.querySelector('[data-account-plek]');
  function profiel() { return leesBlok('nour-profiel'); }
  function laatste() { return leesBlok('nour-laatste'); }

  function vulProfielIn() {
    var p = profiel();
    if (!p) return;
    if (p.naam && !stapAfronden.naam.value) stapAfronden.naam.value = p.naam;
    if (p.telefoon && !stapAfronden.telefoon.value) stapAfronden.telefoon.value = p.telefoon;
    if (p.adres && stapAfronden.adres && !stapAfronden.adres.value) stapAfronden.adres.value = p.adres;
    if (p.postcode && stapAfronden.postcode && !stapAfronden.postcode.value) stapAfronden.postcode.value = p.postcode;
  }

  function toonAccount() {
    if (!accountPlek) return;
    var p = profiel();
    var l = laatste();
    if (p) {
      var knop = '';
      if (l && l.regels && Object.keys(l.regels).some(function (id) { return itemVan(id); })) {
        var geldig = {};
        Object.keys(l.regels).forEach(function (id) { if (itemVan(id)) geldig[id] = l.regels[id]; });
        var n = Object.keys(geldig).reduce(function (s, id) { return s + geldig[id]; }, 0);
        var tot = Object.keys(geldig).reduce(function (s, id) { return s + geldig[id] * prijsVan(id); }, 0);
        knop = '<button type="button" class="knop knop-lijn account-opnieuw" data-opnieuw>' + T.opnieuw(n, euro(tot)) + '</button>';
      }
      accountPlek.innerHTML = '<div class="account-blok"><p><strong>' + T.accountHoi(p.naam || '') + '</strong> <button type="button" class="account-wis" data-account-wis>' + T.accountWissen + '</button></p>' + knop + '</div>';
    } else {
      accountPlek.innerHTML = '<div class="account-blok"><button type="button" class="account-maak" data-account-maak>' + T.accountMaak + '</button>' +
        '<form class="account-form" data-account-form hidden>' +
        '<label>' + T.accountNaam + '<input name="naam" autocomplete="name" required></label>' +
        '<label>' + T.accountTel + '<input name="telefoon" type="tel" autocomplete="tel" inputmode="tel" required></label>' +
        '<button class="knop knop-vol" type="submit">' + T.accountOpslaan + '</button>' +
        '<p class="nootje" style="text-align:left">' + T.accountNoot + '</p>' +
        '</form></div>';
    }
  }
  if (accountPlek) {
    accountPlek.addEventListener('click', function (e) {
      if (e.target.closest('[data-account-maak]')) {
        var f = accountPlek.querySelector('[data-account-form]');
        f.hidden = !f.hidden;
        if (!f.hidden) f.naam.focus();
      }
      if (e.target.closest('[data-account-wis]')) {
        try { localStorage.removeItem('nour-profiel'); localStorage.removeItem('nour-laatste'); } catch (err) {}
        toonAccount();
      }
      var op = e.target.closest('[data-opnieuw]');
      if (op) {
        var l = laatste();
        if (!l) return;
        mand = {};
        Object.keys(l.regels).forEach(function (id) { if (itemVan(id)) mand[id] = Math.min(20, l.regels[id] | 0); });
        document.querySelectorAll('.bestel-regel').forEach(toonRegel);
        toonMand(); bewaar();
        op.classList.add('vol');
      }
    });
    accountPlek.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-account-form]');
      if (!f) return;
      e.preventDefault();
      if (!f.naam.value.trim() || !f.telefoon.value.trim()) return;
      bewaarBlok('nour-profiel', { naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim() });
      toonAccount();
    });
  }
  toonAccount();

  /* ---------- stappen ---------- */
  naarAfronden.addEventListener('click', function () {
    vulTijden();
    vulProfielIn();
    stapKiezen.hidden = true;
    stapAfronden.hidden = false;
    if (zwever) zwever.hidden = true;
    document.getElementById('mandje').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  stapAfronden.querySelector('[data-terug]').addEventListener('click', function () {
    stapAfronden.hidden = true;
    stapKiezen.hidden = false;
    toonMand();
  });


  /* ---------- betaalkeuze: online (demo-iDEAL) of bij ontvangst ---------- */
  var betaal = 'online';
  var betaalWrap = document.getElementById('betaalwijze');
  var betaalLabel = document.querySelector('[data-betaal-label]');
  var stapBetalen = document.getElementById('mandje-stap-betalen');
  function zetBetaalLabel() {
    if (betaalLabel) betaalLabel.textContent = wijze === 'bezorgen' ? 'Aan de deur' : 'In de zaak';
  }
  if (betaalWrap) {
    betaalWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-betaal]');
      if (!b) return;
      betaal = b.dataset.betaal;
      betaalWrap.querySelectorAll('.slot').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b)); });
    });
  }
  if (wijzeWrap) wijzeWrap.addEventListener('click', zetBetaalLabel);
  zetBetaalLabel();

  var gekozenBank = '';
  if (stapBetalen) {
    var betaalNu = stapBetalen.querySelector('[data-betaal-nu]');
    stapBetalen.addEventListener('click', function (e) {
      var bank = e.target.closest('[data-bank]');
      if (bank) {
        gekozenBank = bank.textContent;
        stapBetalen.querySelectorAll('[data-bank]').forEach(function (k) { k.classList.toggle('gekozen', k === bank); });
        betaalNu.disabled = false;
        betaalNu.textContent = 'Betaal ' + euro(totaal()) + ' met ' + gekozenBank;
      }
      if (e.target.closest('[data-betaal-terug]')) {
        betaal = 'bij-ontvangst';
        betaalWrap.querySelectorAll('.slot').forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.betaal === betaal)); });
        stapBetalen.hidden = true;
        stapAfronden.hidden = false;
      }
    });
    betaalNu.addEventListener('click', function () {
      if (!gekozenBank) return;
      betaalNu.disabled = true;
      betaalNu.textContent = 'Betaling verwerken...';
      setTimeout(function () { verstuur(true); }, 1100);
    });
  }

  function fout(veld, tekst) {
    var el = document.querySelector('[data-fout="' + veld + '"]');
    if (!el) return;
    el.textContent = tekst || '';
    el.hidden = !tekst;
    var invoer = stapAfronden.querySelector('[name="' + veld + '"]');
    if (invoer) invoer.closest('.veld').classList.toggle('heeft-fout', !!tekst);
  }

  var velden = {};
  stapAfronden.addEventListener('submit', function (e) {
    e.preventDefault();
    ['tijd', 'adres', 'postcode', 'naam', 'telefoon', 'algemeen'].forEach(function (v) { fout(v, ''); });

    velden = {
      naam: stapAfronden.naam.value.trim(),
      telefoon: stapAfronden.telefoon.value.trim(),
      adres: stapAfronden.adres ? stapAfronden.adres.value.trim() : '',
      postcode: stapAfronden.postcode ? stapAfronden.postcode.value.trim() : '',
    };
    var ok = true;
    if (wijze === 'bezorgen') {
      if (!velden.adres) { fout('adres', T.adresFout); ok = false; }
      if (!velden.postcode) { fout('postcode', T.postcodeFout); ok = false; }
    }
    if (!velden.naam) { fout('naam', T.naamFout); ok = false; }
    if (!/^[\d+][\d\s\-()]{7,}$/.test(velden.telefoon)) { fout('telefoon', T.telFout); ok = false; }
    if (!Object.keys(mand).length) { fout('algemeen', T.mandLeegFout); ok = false; }
    if (!ok) return;

    if (betaal === 'online' && stapBetalen) {
      stapAfronden.hidden = true;
      stapBetalen.hidden = false;
      document.getElementById('mandje').scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    verstuur(false);
  });

  async function verstuur(betaald) {
    var knop = stapAfronden.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = T.versturen;

    var regels = Object.keys(mand).map(function (id) {
      /* prijs = stukprijs inclusief een eventuele meerprijs van de opties */
      var r = { id: basis(id), naam: itemVan(id).naam, aantal: mand[id], prijs: prijsVan(id) };
      if (optiesVan(id)) r.opties = optiesVan(id);
      return r;
    });
    try {
      var r = await fetch('/api/bestelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naam: velden.naam,
          telefoon: velden.telefoon,
          wijze: wijze,
          tijd: select.value,
          adres: wijze === 'bezorgen' ? velden.adres : '',
          postcode: wijze === 'bezorgen' ? velden.postcode : '',
          betaling: betaald ? 'online' : 'bij-ontvangst',
          bank: betaald ? gekozenBank : '',
          opmerking: stapAfronden.opmerking.value.trim(),
          regels: regels,
          totaal: Math.round(totaal() * 100) / 100,
        }),
      });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || '?');

      var gekozen = select.selectedOptions[0];
      var tijdTekst = gekozen.textContent.toLowerCase();
      var n = aantalStuks(), tot = euro(totaal());
      var geplaatst = { id: j.id, naam: velden.naam, regels: regels, totaal: Math.round(totaal() * 100) / 100, wijze: wijze, adres: wijze === 'bezorgen' ? velden.adres + ', ' + velden.postcode : '', betaling: betaald ? 'online' : 'bij-ontvangst',
        tijdWaarde: select.value, tijdTekst: gekozen.textContent, dag: gekozen.getAttribute('data-dag') || '', tijd: gekozen.getAttribute('data-tijd') || '' };
      var tekst = wijze === 'bezorgen'
        ? T.bevestigBezorg(velden.naam, n, tot, tijdTekst, velden.adres)
        : T.bevestigAfhaal(velden.naam, n, tot, tijdTekst);
      if (betaald) tekst = tekst.replace(/Betalen doe je.*$/, 'Je hebt al online betaald, dus je hoeft niets meer af te rekenen.');
      document.querySelector('[data-bevestig-nummer]').textContent = 'Bestelling ' + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent = tekst;

      bewaarBlok('nour-laatste', { regels: mand, wanneer: new Date().toISOString() });
      var gegevens = { naam: velden.naam, telefoon: velden.telefoon, adres: velden.adres, postcode: velden.postcode };
      if (profiel()) {
        bewaarBlok('nour-profiel', gegevens);
      } else {
        var plek = document.querySelector('[data-account-plek-klaar]');
        if (plek) {
          plek.innerHTML = '<div class="account-blok"><p class="nootje" style="text-align:left">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar>' + T.accountKlaarKnop + '</button></div>';
          plek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('nour-profiel', gegevens);
            plek.innerHTML = '<p class="nootje" style="text-align:left">' + T.accountKlaarGelukt + '</p>';
          });
        }
      }

      stapAfronden.hidden = true;
      if (stapBetalen) stapBetalen.hidden = true;
      stapKlaar.hidden = false;
      mand = {}; bewaar();
      document.querySelectorAll('.bestel-regel').forEach(toonRegel);
      toonAccount();
      document.dispatchEvent(new CustomEvent('bestel:geplaatst', { detail: geplaatst }));
    } catch (err) {
      if (stapBetalen) stapBetalen.hidden = true;
      stapAfronden.hidden = false;
      fout('algemeen', T.verstuurFout(err.message));
    }
    knop.disabled = false; knop.textContent = T.plaats;
  }

  /* kleine API voor bestel-plus.js (aanbevelingen, keuzeblad, filters, tijdkiezer) */
  window.Bestellen = {
    items: ITEMS, kaart: KAART, euro: euro, en: EN,
    mand: function () { return mand; }, basis: basis, opties: optiesVan, sleutelMet: sleutelMet, prijs: prijsVan,
    voeg: voeg, filter: filter, toonMand: toonMand, wijze: function () { return wijze; },
  };
  document.dispatchEvent(new CustomEvent('bestel:klaar'));

  toonMand();
})();
