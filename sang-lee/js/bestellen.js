/* Sang Lee: het online bestelsysteem, powered by Mettafel.
   Afhalen of bezorgen, zoeken op nummer of naam, categoriechips,
   favorietenlabels, een licht "account op dit toestel" (localStorage,
   geen wachtwoord) met bestel-opnieuw, en een tweetalige interface (nl/en).
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar en staat
   er een telefoonnummer; de plusknoppen doen dan niets.
   Demo-afspraak: geen online betaling, betalen bij ontvangst. */
(function () {
  'use strict';

  var EN = document.documentElement.lang === 'en';
  var T = EN ? {
    leeg: 'Still empty. Pick your numbers from the menu.',
    naamFout: 'Fill in your name so we know whose order it is.',
    telFout: 'Fill in a phone number we can reach you on.',
    adresFout: 'Fill in your street and house number.',
    postcodeFout: 'Fill in your postcode and town.',
    mandLeegFout: 'Your basket is empty.',
    verstuurFout: function (m) { return 'Sending failed (' + m + '). Please try again, or call us on 073 690 18 10.'; },
    versturen: 'Sending...', plaats: 'Place order',
    zsmAfhaal: 'As soon as possible (± 20 minutes)', zsmBezorg: 'As soon as possible (± 45 minutes)',
    vandaag: 'Today', tijdAfhaal: 'Pickup time', tijdBezorg: 'Delivery time',
    bevestigBezorg: function (naam, n, tot, tijd, adres) { return 'Thank you ' + naam + "! We're on it. Your order (" + n + ' items, ' + tot + ') is on its way: ' + tijd + ', to ' + adres + '. You pay at the door, by card or in cash.'; },
    bevestigAfhaal: function (naam, n, tot, tijd) { return 'Thank you ' + naam + "! We're on it. Your order (" + n + ' items, ' + tot + ') will be ready: ' + tijd + ', at Orthenstraat 57. You pay on pickup, by card or in cash.'; },
    bekijk: function (n, tot) { return 'View your order (' + n + ') · ' + tot; },
    accountMaak: 'Create an account',
    accountNoot: 'Saved on this device only, no password needed.',
    accountNaam: 'Your name', accountTel: 'Phone number', accountOpslaan: 'Save',
    accountHoi: function (naam) { return 'Hi ' + naam + '!'; },
    accountWissen: 'remove my details',
    opnieuw: function (n, tot) { return 'Order again: ' + n + ' items · ' + tot; },
    accountKlaarNoot: 'Save your details and this order on this device, so next time is a one-tap job.',
    accountKlaarKnop: 'Create an account for next time',
    accountKlaarGelukt: 'Saved! Next time your details and "order again" will be ready for you.',
    minder: function (n) { return 'One ' + n + ' less'; }, meer: function (n) { return 'One more ' + n; },
  } : {
    leeg: 'Nog leeg. Kies je nummers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    adresFout: 'Vul je straat en huisnummer in.',
    postcodeFout: 'Vul je postcode en plaats in.',
    mandLeegFout: 'Je mandje is leeg.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het opnieuw, of bel ons op 073 690 18 10.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsmAfhaal: 'Zo snel mogelijk (± 20 minuten)', zsmBezorg: 'Zo snel mogelijk (± 45 minuten)',
    vandaag: 'Vandaag', tijdAfhaal: 'Afhaaltijd', tijdBezorg: 'Bezorgtijd',
    bevestigBezorg: function (naam, n, tot, tijd, adres) { return 'Dankjewel ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + ' stuks, ' + tot + ') komt eraan: ' + tijd + ', op ' + adres + '. Betalen doe je aan de deur, met pin of contant.'; },
    bevestigAfhaal: function (naam, n, tot, tijd) { return 'Dankjewel ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + ' stuks, ' + tot + ') staat klaar: ' + tijd + ', Orthenstraat 57. Betalen doe je bij het afhalen, met pin of contant.'; },
    bekijk: function (n, tot) { return 'Bekijk je bestelling (' + n + ') · ' + tot; },
    accountMaak: 'Maak een account',
    accountNoot: 'Alleen opgeslagen op dit toestel, geen wachtwoord nodig.',
    accountNaam: 'Je naam', accountTel: 'Telefoonnummer', accountOpslaan: 'Opslaan',
    accountHoi: function (naam) { return 'Hoi ' + naam + '!'; },
    accountWissen: 'gegevens wissen',
    opnieuw: function (n, tot) { return 'Bestel opnieuw: ' + n + ' stuks · ' + tot; },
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
     "id|<opties>"; met een meerprijs (rijstwissel, bijv. chaw fan +€2,75) komt die
     er als derde deel bij ("kipfilet-1|chaw%20fan|2.75"). Zo wordt hetzelfde nummer
     met een andere keuze een eigen regel. Oude mandjes (alleen id) blijven werken. */
  function basis(k) { return String(k).split('|')[0]; }
  function optiesVan(k) { var d = String(k).split('|')[1]; try { return d ? decodeURIComponent(d) : ''; } catch (e) { return ''; } }
  function extraVan(k) { return parseFloat(String(k).split('|')[2]) || 0; }
  function itemVan(k) { return ITEMS[basis(k)]; }
  function prijsVan(k) { return Math.round((itemVan(k).prijs + extraVan(k)) * 100) / 100; }
  function sleutelMet(id, opties, extra) {
    if (extra > 0) return id + '|' + encodeURIComponent(opties || '') + '|' + extra;
    return opties ? id + '|' + encodeURIComponent(opties) : id;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var mand = {};
  var bewaard = leesBlok('sanglee-mand') || {};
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
  function bewaar() { bewaarBlok('sanglee-mand', mand); }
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
        var nm = esc(itemVan(id).naam);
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

  /* voeg een regel toe (sleutel = id, id|opties of id|opties|meerprijs); gebruikt door de
     plusknoppen, de telknopjes in het mandje, het keuzeblad en de suggesties in bestel-plus.js.
     meta ({ labels, prijsExtra }) bouwt de sleutel desgewenst zelf op. */
  function voeg(sleutel, n, meta) {
    if (!itemVan(sleutel)) return;
    if (meta && (meta.labels || meta.prijsExtra)) sleutel = sleutelMet(basis(sleutel), meta.labels || optiesVan(sleutel), meta.prijsExtra || extraVan(sleutel));
    mand[sleutel] = Math.max(0, Math.min(20, (mand[sleutel] || 0) + (n || 1)));
    if (!mand[sleutel]) delete mand[sleutel];
    var regel = document.querySelector('.bestel-regel[data-item="' + basis(sleutel) + '"]');
    if (regel) toonRegel(regel);
    toonMand(); bewaar();
    if (zwever && !zwever.hidden && n !== -1) { zwever.classList.remove('puls'); void zwever.offsetWidth; zwever.classList.add('puls'); }
  }

  regelsEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-mand-min], [data-mand-plus]');
    if (!k) return;
    var plus = k.hasAttribute('data-mand-plus');
    var sleutel = k.closest('[data-mand-sleutel]').getAttribute('data-mand-sleutel');
    voeg(sleutel, plus ? 1 : -1);
    var terug = regelsEl.querySelector('[data-mand-sleutel="' + sleutel.replace(/"/g, '\\"') + '"] [' + (plus ? 'data-mand-plus' : 'data-mand-min') + ']');
    if (terug) terug.focus();
  });

  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    if (!ITEMS[id]) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      var k = this;
      function erbij(opties, extra) {
        voeg(sleutelMet(id, opties, extra), 1);
        /* micro-feedback: knopje popt, mandje-zwever pulseert even mee */
        k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop');
      }
      /* gerechten met een keuze (rijstwissel) openen eerst het keuzeblad uit bestel-plus.js */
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

  /* ---------- zoeken (op nummer of naam) en categoriechips ---------- */
  var zoek = document.querySelector('[data-bestel-zoek]');

  /* Kom je van de vitrine op de homepage ("Bestel dit nummer", #nr-58a), dan
     vullen we dat nummer meteen in het zoekveld; zo sta je op je gerecht. */
  (function () {
    var m = /^#nr-([0-9]+[a-z]?)$/i.exec(location.hash || '');
    if (!m || !zoek) return;
    zoek.value = m[1];
    setTimeout(function () {
      zoek.dispatchEvent(new Event('input'));
      var eerste = document.querySelector('.bestel-categorie:not([hidden]) .bestel-regel:not([hidden])');
      (eerste || zoek).scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 60);
  })();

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
        var tekst = r.getAttribute('data-zoektekst') || '';
        /* een puur numerieke zoekterm matcht op het gerechtnummer zelf */
        var raak = (!q || (/^\d+[a-c]?$/.test(q)
          ? tekst.split(' ')[0] === q || tekst.split(' ')[0].indexOf(q) === 0
          : tekst.indexOf(q) !== -1)) && (!extra || extra(r, cat));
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

  /* ---------- tijden binnen de echte openingstijden ----------
     di t/m zo 12.00-20.00; laatste bestelmoment 19.45 (aanname, zie README),
     kwartierstappen. Afhalen ± 20 min, bezorgen ± 45 min. */
  var wijze = 'afhalen';
  function open(dag) { return dag !== 1; }
  /* aantal open dagen in de lijst (de dagchips in bestel-plus.js);
     zonder bestel-plus blijft het bij de eerstvolgende dag, zoals voorheen */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var dag = new Date(nu);
    var wachttijd = wijze === 'bezorgen' ? 45 : 20;
    var gevonden = 0;
    var DAGEN = (window.BestelPlus && window.BestelPlus.dagen) || 1;
    for (var d = 0; d < 14 && gevonden < DAGEN; d++) {
      if (open(dag.getDay())) {
        var van = new Date(dag); van.setHours(12, 0, 0, 0);
        var tot = new Date(dag); tot.setHours(19, 45, 0, 0);
        var vroegst = new Date(Math.max(van.getTime(), nu.getTime() + wachttijd * 60000));
        vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
        if (vroegst <= tot) {
          gevonden++;
          var vandaag = dag.toDateString() === nu.toDateString();
          if (vandaag && nu.getHours() >= 12) {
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
    document.dispatchEvent(new CustomEvent('bestel:tijden', { detail: { select: select } }));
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
  function profiel() { return leesBlok('sanglee-profiel'); }
  function laatste() { return leesBlok('sanglee-laatste'); }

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
        try { localStorage.removeItem('sanglee-profiel'); localStorage.removeItem('sanglee-laatste'); } catch (err) {}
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
      bewaarBlok('sanglee-profiel', { naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim() });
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

  function fout(veld, tekst) {
    var el = document.querySelector('[data-fout="' + veld + '"]');
    if (!el) return;
    el.textContent = tekst || '';
    el.hidden = !tekst;
    var invoer = stapAfronden.querySelector('[name="' + veld + '"]');
    if (invoer) invoer.closest('.veld').classList.toggle('heeft-fout', !!tekst);
  }

  stapAfronden.addEventListener('submit', async function (e) {
    e.preventDefault();
    ['tijd', 'adres', 'postcode', 'naam', 'telefoon', 'algemeen'].forEach(function (v) { fout(v, ''); });

    var naam = stapAfronden.naam.value.trim();
    var telefoon = stapAfronden.telefoon.value.trim();
    var adres = stapAfronden.adres ? stapAfronden.adres.value.trim() : '';
    var postcode = stapAfronden.postcode ? stapAfronden.postcode.value.trim() : '';
    var ok = true;
    if (wijze === 'bezorgen') {
      if (!adres) { fout('adres', T.adresFout); ok = false; }
      if (!postcode) { fout('postcode', T.postcodeFout); ok = false; }
    }
    if (!naam) { fout('naam', T.naamFout); ok = false; }
    if (!/^[\d+][\d\s\-()]{7,}$/.test(telefoon)) { fout('telefoon', T.telFout); ok = false; }
    if (!Object.keys(mand).length) { fout('algemeen', T.mandLeegFout); ok = false; }
    if (!ok) return;

    var knop = stapAfronden.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = T.versturen;

    var regels = Object.keys(mand).map(function (id) {
      var r = { id: basis(id), naam: itemVan(id).naam, aantal: mand[id], prijs: prijsVan(id) };
      if (optiesVan(id)) r.opties = optiesVan(id);
      if (extraVan(id)) r.meerprijs = extraVan(id);
      return r;
    });
    try {
      var r = await fetch('/api/bestelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naam: naam,
          telefoon: telefoon,
          wijze: wijze,
          tijd: select.value,
          adres: wijze === 'bezorgen' ? adres : '',
          postcode: wijze === 'bezorgen' ? postcode : '',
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
      var geplaatst = { id: j.id, naam: naam, regels: regels, totaal: Math.round(totaal() * 100) / 100, wijze: wijze,
        adres: wijze === 'bezorgen' ? adres : '', postcode: wijze === 'bezorgen' ? postcode : '',
        tijdWaarde: select.value, tijdTekst: gekozen.textContent, dag: gekozen.getAttribute('data-dag') || '', tijd: gekozen.getAttribute('data-tijd') || '' };
      document.querySelector('[data-bevestig-nummer]').textContent = (EN ? 'Order ' : 'Bestelling ') + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent = wijze === 'bezorgen'
        ? T.bevestigBezorg(naam, n, tot, tijdTekst, adres)
        : T.bevestigAfhaal(naam, n, tot, tijdTekst);

      /* laatste bestelling bewaren; profiel bijwerken of aanbieden */
      bewaarBlok('sanglee-laatste', { regels: mand, wanneer: new Date().toISOString() });
      if (profiel()) {
        bewaarBlok('sanglee-profiel', { naam: naam, telefoon: telefoon, adres: adres, postcode: postcode });
      } else {
        var plek = document.querySelector('[data-account-plek-klaar]');
        if (plek) {
          plek.innerHTML = '<div class="account-blok"><p class="nootje" style="text-align:left">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar>' + T.accountKlaarKnop + '</button></div>';
          plek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('sanglee-profiel', { naam: naam, telefoon: telefoon, adres: adres, postcode: postcode });
            plek.innerHTML = '<p class="nootje" style="text-align:left">✓ ' + T.accountKlaarGelukt + '</p>';
          });
        }
      }

      stapAfronden.hidden = true;
      stapKlaar.hidden = false;
      mand = {}; bewaar();
      document.querySelectorAll('.bestel-regel').forEach(toonRegel);
      toonAccount();
      document.dispatchEvent(new CustomEvent('bestel:geplaatst', { detail: geplaatst }));
    } catch (err) {
      fout('algemeen', T.verstuurFout(err.message));
      knop.disabled = false; knop.textContent = T.plaats;
    }
  });

  /* kleine API voor bestel-plus.js (aanbevelingen, keuzeblad, filters, afhalen of bezorgen) */
  window.Bestellen = {
    items: ITEMS, kaart: KAART, euro: euro, en: EN,
    mand: function () { return mand; }, basis: basis, opties: optiesVan, sleutelMet: sleutelMet,
    voeg: voeg, filter: filter, toonMand: toonMand, prijs: prijsVan,
    wijze: function () { return wijze; },
  };
  document.dispatchEvent(new CustomEvent('bestel:klaar'));

  toonMand();
})();
