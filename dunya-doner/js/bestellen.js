/* Dunya Döner: het online bestelsysteem, powered by Mettafel.
   Gebaseerd op de Mettafel-motor (Il Brigantino/Hakiki), aangepast voor Dunya:
   afhalen én bezorgen, en openingstijden die tot ná middernacht doorlopen.
   Geen verzonnen gerecht-opties: sauzen staan als losse items op de kaart.
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar.
   Demo-afspraak: geen online betaling, betalen bij ontvangst. */
(function () {
  'use strict';

  var ADRES = 'Stratumseind 46';
  var T = {
    leeg: 'Nog leeg. Kies iets lekkers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    adresFout: 'Vul je straat en huisnummer in, anders weten we niet waar het heen moet.',
    postcodeFout: 'Vul je postcode in, bijvoorbeeld 5611 EV.',
    mandLeegFout: 'Je bestelling is nog leeg.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het zo opnieuw, of loop gewoon even binnen op Stratumseind.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsm: 'Zo snel mogelijk (± 20 minuten)',
    vandaag: 'Vandaag',
    afhaalNoot: 'Afhalen op Stratumseind 46, midden in het centrum.',
    bezorgNoot: 'Bezorgen kan binnen Eindhoven; de zaak bevestigt de bezorgkosten telefonisch.',
    bevestigAfhalen: function (naam, n, tot, tijd) { return 'Bedankt ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + (n === 1 ? ' item' : ' items') + ', ' + tot + ') staat klaar: ' + tijd + ', op ' + ADRES + '. Betalen doe je bij het afhalen.'; },
    bevestigBezorgen: function (naam, n, tot, tijd) { return 'Bedankt ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + (n === 1 ? ' item' : ' items') + ', ' + tot + ') komt eraan: ' + tijd + '. De zaak belt je even om de bestelling en de bezorgkosten te bevestigen; betalen doe je aan de deur.'; },
    bekijk: function (n, tot) { return 'Bekijk je bestelling (' + n + ') · ' + tot; },
    accountMaak: 'Maak een account',
    accountNoot: 'Alleen opgeslagen op dit toestel, geen wachtwoord nodig.',
    accountNaam: 'Je naam', accountTel: 'Telefoonnummer', accountOpslaan: 'Opslaan',
    accountHoi: function (naam) { return 'Hoi ' + naam + '!'; },
    accountWissen: 'gegevens wissen',
    opnieuw: function (n, tot) { return 'Bestel opnieuw: ' + n + ' items · ' + tot; },
    accountKlaarNoot: 'Bewaar je gegevens en deze bestelling op dit toestel, dan is het de volgende keer één tik.',
    accountKlaarKnop: 'Maak een account voor de volgende keer',
    accountKlaarGelukt: 'Opgeslagen! De volgende keer staan je gegevens en "bestel opnieuw" voor je klaar.',
    minder: function (n) { return 'Eén ' + n + ' minder'; }, meer: function (n) { return 'Nog een ' + n; },
  };

  var KAART = window.KAART || [];
  var ITEMS = {};
  KAART.forEach(function (c) { c.items.forEach(function (i) { i.cat = c.id; ITEMS[i.id] = i; }); });

  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function bewaarBlok(sleutel, waarde) { try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) {} }
  function leesBlok(sleutel) { try { return JSON.parse(localStorage.getItem(sleutel) || 'null'); } catch (e) { return null; } }

  /* mand: sleutel -> aantal. De sleutel is het gerecht-id, of bij gekozen opties
     "id|<opties>" (bijv. "combi-kapsalon-menu|Coca-Cola"); zo wordt hetzelfde gerecht met
     een andere keuze een eigen regel. Een eventuele meerprijs per sleutel staat in `extra`. */
  function basis(k) { return String(k).split('|')[0]; }
  function optiesVan(k) { var d = String(k).split('|')[1]; try { return d ? decodeURIComponent(d) : ''; } catch (e) { return ''; } }
  function itemVan(k) { return ITEMS[basis(k)]; }
  function sleutelMet(id, opties) { return opties ? id + '|' + encodeURIComponent(opties) : id; }

  var mand = {};
  var extra = {};
  var bewaard = leesBlok('dunya-mand') || {};
  var bewaardExtra = leesBlok('dunya-mand-extra') || {};
  Object.keys(bewaard).forEach(function (id) {
    if (itemVan(id) && bewaard[id] > 0) {
      mand[id] = Math.min(20, bewaard[id] | 0);
      if (bewaardExtra[id] > 0) extra[id] = +bewaardExtra[id];
    }
  });
  function prijsVan(k) { return itemVan(k).prijs + (extra[k] || 0); }

  var stapKiezen = document.getElementById('mandje-stap-kiezen');
  var stapAfronden = document.getElementById('mandje-stap-afronden');
  var stapKlaar = document.getElementById('mandje-stap-klaar');
  var regelsEl = document.querySelector('[data-mandje-regels]');
  var totaalWrap = document.querySelector('[data-mandje-totaal]');
  var samenvatting = document.querySelector('[data-mandje-samenvatting]');
  var naarAfronden = document.querySelector('[data-naar-afronden]');
  var zwever = document.querySelector('[data-mandje-zwever]');
  var zweverTekst = document.querySelector('[data-zwever-tekst]');
  var sausTip = document.querySelector('[data-saus-tip]');

  var cats = document.querySelectorAll('.bestel-menu .menu-categorie');
  cats.forEach(function (d, i) { d.open = i === 0; });

  function totaal() { return Object.keys(mand).reduce(function (som, id) { return som + prijsVan(id) * mand[id]; }, 0); }
  function aantalStuks() { return Object.keys(mand).reduce(function (som, id) { return som + mand[id]; }, 0); }
  function bewaar() {
    Object.keys(extra).forEach(function (k) { if (!mand[k]) delete extra[k]; });
    bewaarBlok('dunya-mand', mand); bewaarBlok('dunya-mand-extra', extra);
  }

  function aantalVan(id) {
    return Object.keys(mand).reduce(function (som, k) { return som + (basis(k) === id ? mand[k] : 0); }, 0);
  }
  function toonRegel(regel) {
    var id = regel.getAttribute('data-item');
    var n = aantalVan(id);
    var min = regel.querySelector('[data-min]');
    var aant = regel.querySelector('[data-aantal]');
    if (!min) return;
    min.hidden = n === 0;
    aant.hidden = n === 0;
    aant.textContent = n;
    regel.querySelector('[data-plus]').classList.toggle('vol', n > 0);
  }

  /* met knoppen: −/+ per regel in het mandje; zonder: de samenvatting bij afronden */
  function mandRegels(metKnoppen) {
    return Object.keys(mand).map(function (id) {
      var opt = optiesVan(id);
      var nm = esc(itemVan(id).naam);
      var optHtml = opt ? ' <span class="mandje-opties">· ' + esc(opt) + '</span>' : '';
      var prijs = euro(prijsVan(id) * mand[id]);
      if (!metKnoppen) return '<div class="mandje-regel"><span class="n">' + mand[id] + '× ' + nm + optHtml + '</span><span>' + prijs + '</span></div>';
      return '<div class="mandje-regel" data-mand-sleutel="' + esc(id) + '"><span class="n">' + mand[id] + '× ' + nm + optHtml + '</span>' +
        '<span class="mandje-regel-rechts"><span class="mandje-prijs">' + prijs + '</span>' +
        '<span class="mandje-tel"><button type="button" class="mandje-telknop" data-mand-min aria-label="' + T.minder(nm) + '">−</button>' +
        '<button type="button" class="mandje-telknop" data-mand-plus aria-label="' + T.meer(nm) + '">+</button></span></span></div>';
    }).join('');
  }

  function toonMand() {
    var ids = Object.keys(mand);
    regelsEl.innerHTML = ids.length ? mandRegels(true) : '<p class="mandje-leeg">' + T.leeg + '</p>';
    var t = euro(totaal());
    document.querySelectorAll('[data-totaal]').forEach(function (el) { el.textContent = t; });
    totaalWrap.hidden = !ids.length;
    naarAfronden.disabled = !ids.length;
    if (samenvatting) samenvatting.innerHTML = mandRegels();
    if (sausTip) {
      var heeftEten = ids.some(function (id) { return itemVan(id).saus; });
      var heeftSaus = ids.some(function (id) { return itemVan(id).cat === 'sauzen'; });
      /* met bestel-plus staat de saus al als suggestie in "Maak het compleet" */
      sausTip.hidden = !(heeftEten && !heeftSaus) || !!window.BestelPlus;
    }
    if (zwever) {
      zwever.hidden = !ids.length || !stapAfronden.hidden || !stapKlaar.hidden;
      if (zweverTekst) zweverTekst.textContent = T.bekijk(aantalStuks(), t);
    }
    document.dispatchEvent(new CustomEvent('bestel:mand', { detail: { mand: mand } }));
  }

  /* voeg een regel toe of haal er een af (sleutel = id of id|opties); info.prijsExtra is de
     meerprijs per stuk. Gebruikt door de plusknoppen, de mandregels en bestel-plus.js. */
  function voeg(sleutel, n, info) {
    if (!itemVan(sleutel)) return;
    if (info && info.prijsExtra > 0) extra[sleutel] = Math.round(info.prijsExtra * 100) / 100;
    mand[sleutel] = Math.max(0, Math.min(20, (mand[sleutel] || 0) + (n || 1)));
    if (!mand[sleutel]) { delete mand[sleutel]; delete extra[sleutel]; }
    var regel = document.querySelector('.bestel-regel[data-item="' + basis(sleutel) + '"]');
    if (regel) toonRegel(regel);
    toonMand(); bewaar();
  }

  regelsEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-mand-min], [data-mand-plus]');
    if (!k) return;
    var sleutel = k.closest('[data-mand-sleutel]').getAttribute('data-mand-sleutel');
    var plus = k.hasAttribute('data-mand-plus');
    voeg(sleutel, plus ? 1 : -1);
    var terug = [].slice.call(regelsEl.querySelectorAll('[data-mand-sleutel]')).filter(function (r) { return r.getAttribute('data-mand-sleutel') === sleutel; })[0];
    terug = terug && terug.querySelector(plus ? '[data-mand-plus]' : '[data-mand-min]');
    if (terug) terug.focus();
  });

  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    if (!ITEMS[id]) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      var knop = regel.querySelector('[data-plus]');
      function erbij(opties, info) {
        voeg(sleutelMet(id, opties), 1, info);
        knop.classList.remove('pop'); void knop.offsetWidth; knop.classList.add('pop');
      }
      /* "met een drankje naar keuze": eerst het keuzeblad uit bestel-plus.js */
      var plus = window.BestelPlus;
      if (plus && plus.heeftOpties && plus.heeftOpties(regel)) plus.kies(regel, erbij, knop);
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
    var extraFilter = plus && plus.filter ? plus.filter : null;
    var actief = !!q || !!extraFilter;
    var treffers = 0;
    cats.forEach(function (cat) {
      var inCat = 0;
      cat.querySelectorAll('.bestel-regel').forEach(function (r) {
        var raak = (!q || (r.getAttribute('data-zoektekst') || '').indexOf(q) !== -1) && (!extraFilter || extraFilter(r, cat));
        r.hidden = !raak;
        if (raak) inCat++;
      });
      cat.hidden = actief && !inCat;
      if (actief && inCat) cat.open = true;
      treffers += inCat;
    });
    if (!actief) cats.forEach(function (d, i) { d.open = i === 0; });
    if (zoekLeeg) zoekLeeg.hidden = !q || treffers > 0 || !!extraFilter;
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
     Open vanaf 16.00, dicht om 02.00 (vr en za om 03.00): het venster van een dag
     loopt dus tot ná middernacht. Kwartierstappen, 25 minuten bereidtijd,
     laatste slot een kwartier voor sluit. Uren komen uit main.js (DUNYA_UREN). */
  var uren = window.DUNYA_UREN || function () { return { van: 16, tot: 26 }; };
  function vensters() {
    var nu = new Date();
    var lijst = [];
    for (var d = -1; d < 7; d++) {
      var dag = new Date(nu); dag.setDate(nu.getDate() + d); dag.setHours(0, 0, 0, 0);
      var u = uren(dag.getDay());
      var van = new Date(dag); van.setHours(u.van, 0, 0, 0);
      var tot = new Date(dag); tot.setHours(0, 0, 0, 0); tot.setMinutes((u.tot * 60) - 15);
      if (tot > nu) lijst.push({ van: van, tot: tot });
    }
    return lijst;
  }
  /* data-dag is de openingsdag van het venster (ook voor slots na middernacht),
     data-moment het echte tijdstip; daar bouwt bestel-plus.js de dagchips en de bon mee */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function lokaal(d) { return iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':00'; }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var DAGEN = (window.BestelPlus && window.BestelPlus.dagen) || 3;
    vensters().slice(0, DAGEN).forEach(function (v) {
      var vroegst = new Date(Math.max(v.van.getTime(), nu.getTime() + 25 * 60000));
      vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
      if (vroegst > v.tot) return;
      if (nu >= v.van && nu <= v.tot && !lijst.length) lijst.push({ w: 'zsm', t: T.zsm, dag: iso(v.van), tijd: '', moment: '' });
      for (var s = new Date(vroegst); s <= v.tot; s = new Date(s.getTime() + 15 * 60000)) {
        var hh = String(s.getHours()).padStart(2, '0') + ':' + String(s.getMinutes()).padStart(2, '0');
        var vandaag = s.toDateString() === nu.toDateString();
        var label = vandaag ? T.vandaag + ' ' + hh : s.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + hh;
        lijst.push({ w: s.toLocaleDateString('nl-NL') + ' ' + hh, t: label, dag: iso(v.van), tijd: hh, moment: lokaal(s) });
      }
    });
    return lijst;
  }
  var select = document.getElementById('afhaaltijd');
  function vulTijden() {
    select.innerHTML = tijden().map(function (o) { return '<option value="' + esc(o.w) + '" data-dag="' + o.dag + '" data-tijd="' + o.tijd + '" data-moment="' + o.moment + '">' + esc(o.t) + '</option>'; }).join('');
    document.dispatchEvent(new CustomEvent('bestel:tijden', { detail: { select: select } }));
  }

  /* ---------- afhalen of bezorgen ---------- */
  var bezorgVelden = document.querySelector('[data-bezorg-velden]');
  var wijzeNoot = document.querySelector('[data-wijze-noot]');
  function wijze() {
    var el = stapAfronden.querySelector('input[name="wijze"]:checked');
    return el ? el.value : 'afhalen';
  }
  stapAfronden.addEventListener('change', function (e) {
    if (e.target.name !== 'wijze') return;
    var bezorgen = wijze() === 'bezorgen';
    bezorgVelden.hidden = !bezorgen;
    if (wijzeNoot) wijzeNoot.textContent = bezorgen ? T.bezorgNoot : T.afhaalNoot;
  });

  /* ---------- account op dit toestel + bestel opnieuw ---------- */
  var accountPlek = document.querySelector('[data-account-plek]');
  function profiel() { return leesBlok('dunya-profiel'); }
  function laatste() { return leesBlok('dunya-laatste'); }

  function vulProfielIn() {
    var p = profiel();
    if (!p) return;
    if (p.naam && !stapAfronden.naam.value) stapAfronden.naam.value = p.naam;
    if (p.telefoon && !stapAfronden.telefoon.value) stapAfronden.telefoon.value = p.telefoon;
    if (p.adres && !stapAfronden.adres.value) stapAfronden.adres.value = p.adres;
    if (p.postcode && !stapAfronden.postcode.value) stapAfronden.postcode.value = p.postcode;
  }

  function toonAccount() {
    if (!accountPlek) return;
    var p = profiel();
    var l = laatste();
    if (p) {
      var knop = '';
      if (l && l.regels) {
        var geldig = {};
        Object.keys(l.regels).forEach(function (id) { if (itemVan(id) && l.regels[id] > 0) geldig[id] = l.regels[id]; });
        var kk = Object.keys(geldig);
        if (kk.length) {
          var n = kk.reduce(function (s, id) { return s + geldig[id]; }, 0);
          var tot = kk.reduce(function (s, id) { return s + geldig[id] * (itemVan(id).prijs + ((l.extra || {})[id] || 0)); }, 0);
          knop = '<button type="button" class="knop knop-lijn account-opnieuw" data-opnieuw style="width:100%; margin-top:.6rem">' + T.opnieuw(n, euro(tot)) + '</button>';
        }
      }
      accountPlek.innerHTML = '<div class="account-blok" style="margin-top:.9rem"><p class="nootje"><strong>' + T.accountHoi(esc(p.naam || '')) + '</strong> · <button type="button" class="account-wis" data-account-wis style="text-decoration:underline">' + T.accountWissen + '</button></p>' + knop + '</div>';
    } else {
      accountPlek.innerHTML = '<div class="account-blok" style="margin-top:.9rem"><button type="button" class="account-maak" data-account-maak style="text-decoration:underline; font-weight:700">' + T.accountMaak + '</button>' +
        '<form class="account-form" data-account-form hidden style="margin-top:.7rem">' +
        '<label class="veld">' + T.accountNaam + '<input name="naam" autocomplete="name" required></label>' +
        '<label class="veld">' + T.accountTel + '<input name="telefoon" type="tel" autocomplete="tel" inputmode="tel" required></label>' +
        '<button class="knop knop-lijn" type="submit" style="width:100%">' + T.accountOpslaan + '</button>' +
        '<p class="nootje" style="margin-top:.5rem">' + T.accountNoot + '</p>' +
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
        try { localStorage.removeItem('dunya-profiel'); localStorage.removeItem('dunya-laatste'); } catch (err) {}
        toonAccount();
      }
      var op = e.target.closest('[data-opnieuw]');
      if (op) {
        var l = laatste();
        if (!l || !l.regels) return;
        mand = {}; extra = {};
        Object.keys(l.regels).forEach(function (id) {
          if (!itemVan(id) || !(l.regels[id] > 0)) return;
          mand[id] = Math.min(20, l.regels[id] | 0);
          if (l.extra && l.extra[id] > 0) extra[id] = +l.extra[id];
        });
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
      bewaarBlok('dunya-profiel', { naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim() });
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
    toonMand();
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
    ['tijd', 'naam', 'telefoon', 'adres', 'postcode', 'algemeen'].forEach(function (v) { fout(v, ''); });

    var naam = stapAfronden.naam.value.trim();
    var telefoon = stapAfronden.telefoon.value.trim();
    var bezorgen = wijze() === 'bezorgen';
    var adres = stapAfronden.adres.value.trim();
    var postcode = stapAfronden.postcode.value.trim();
    var ok = true;
    if (!naam) { fout('naam', T.naamFout); ok = false; }
    if (!/^[\d+][\d\s\-()]{7,}$/.test(telefoon)) { fout('telefoon', T.telFout); ok = false; }
    if (bezorgen && !adres) { fout('adres', T.adresFout); ok = false; }
    if (bezorgen && !/^\d{4}\s?[A-Za-z]{2}$/.test(postcode)) { fout('postcode', T.postcodeFout); ok = false; }
    if (!Object.keys(mand).length) { fout('algemeen', T.mandLeegFout); ok = false; }
    if (!ok) return;

    var knop = stapAfronden.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = T.versturen;

    /* prijs = stukprijs inclusief eventuele meerprijs van de opties */
    var regels = Object.keys(mand).map(function (id) {
      var r = { id: basis(id), naam: itemVan(id).naam, aantal: mand[id], prijs: Math.round(prijsVan(id) * 100) / 100 };
      if (optiesVan(id)) r.opties = optiesVan(id);
      if (extra[id]) r.prijsExtra = extra[id];
      return r;
    });
    try {
      var body = {
        naam: naam,
        telefoon: telefoon,
        wijze: bezorgen ? 'bezorgen' : 'afhalen',
        tijd: select.value,
        opmerking: stapAfronden.opmerking.value.trim(),
        regels: regels,
        totaal: Math.round(totaal() * 100) / 100,
      };
      if (bezorgen) { body.adres = adres + ', ' + postcode.toUpperCase() + ' Eindhoven'; }
      var r = await fetch('/api/bestelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || '?');

      var gekozen = select.selectedOptions[0];
      var tijdTekst = gekozen.textContent.toLowerCase();
      var n = aantalStuks(), tot = euro(totaal());
      var geplaatst = { id: j.id, naam: naam, wijze: body.wijze, adres: body.adres || '',
        regels: regels, totaal: Math.round(totaal() * 100) / 100,
        tijdWaarde: select.value, tijdTekst: gekozen.textContent, dag: gekozen.getAttribute('data-dag') || '',
        tijd: gekozen.getAttribute('data-tijd') || '', moment: gekozen.getAttribute('data-moment') || '' };
      document.querySelector('[data-bevestig-nummer]').textContent = 'Bestelling ' + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent =
        (bezorgen ? T.bevestigBezorgen : T.bevestigAfhalen)(naam, n, tot, tijdTekst);

      bewaarBlok('dunya-laatste', { regels: mand, extra: extra, wanneer: new Date().toISOString() });
      if (profiel()) {
        bewaarBlok('dunya-profiel', { naam: naam, telefoon: telefoon, adres: adres, postcode: postcode });
      } else {
        var plek = document.querySelector('[data-account-plek-klaar]');
        if (plek) {
          plek.innerHTML = '<div class="account-blok" style="margin-top:1rem"><p class="nootje">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar style="width:100%; margin-top:.5rem">' + T.accountKlaarKnop + '</button></div>';
          plek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('dunya-profiel', { naam: naam, telefoon: telefoon, adres: adres, postcode: postcode });
            plek.innerHTML = '<p class="nootje">✓ ' + T.accountKlaarGelukt + '</p>';
          });
        }
      }

      stapAfronden.hidden = true;
      stapKlaar.hidden = false;
      mand = {}; extra = {}; bewaar();
      document.querySelectorAll('.bestel-regel').forEach(toonRegel);
      toonAccount();
      document.dispatchEvent(new CustomEvent('bestel:geplaatst', { detail: geplaatst }));
    } catch (err) {
      fout('algemeen', T.verstuurFout(err.message));
      knop.disabled = false; knop.textContent = T.plaats;
    }
  });

  /* kleine API voor bestel-plus.js (keuzeblad, aanbevelingen, tijdkiezer, filters) */
  window.Bestellen = {
    items: ITEMS, kaart: KAART, euro: euro, en: false,
    mand: function () { return mand; }, basis: basis, opties: optiesVan, sleutelMet: sleutelMet,
    prijs: prijsVan, wijze: wijze,
    voeg: voeg, filter: filter, toonMand: toonMand,
  };
  document.dispatchEvent(new CustomEvent('bestel:klaar'));

  toonMand();
})();
