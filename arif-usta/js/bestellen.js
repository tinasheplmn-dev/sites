/* Arif Usta: het online afhaal-bestelsysteem, powered by Mettafel.
   Gebaseerd op de Mettafel-motor (Il Brigantino/Gulli), uitgebreid met een
   optiepaneel: gerechten met saus- of extra-keuzes openen eerst een paneel.
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar en staat
   de contactroute er gewoon. Demo-afspraak: betalen bij het afhalen. */
(function () {
  'use strict';

  var ADRES = 'Boschdijk 229';
  var T = {
    leeg: 'Nog leeg. Kies iets lekkers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    mandLeegFout: 'Je bestelling is nog leeg.',
    sausFout: 'Kies eerst je formaat, dan pakken we de juiste schotel voor je.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het zo opnieuw, of kom gewoon even langs in de zaak.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsm: 'Zo snel mogelijk (± 20 minuten)',
    vandaag: 'Vandaag',
    bevestig: function (naam, n, tot, tijd) { return 'Bedankt ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + (n === 1 ? ' item' : ' items') + ', ' + tot + ') staat klaar: ' + tijd + ', op ' + ADRES + '. Betalen doe je bij het afhalen, met pin of contant.'; },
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
  KAART.forEach(function (c) { c.items.forEach(function (i) { ITEMS[i.id] = i; }); });

  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function bewaarBlok(sleutel, waarde) { try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) {} }
  function leesBlok(sleutel) { try { return JSON.parse(localStorage.getItem(sleutel) || 'null'); } catch (e) { return null; } }

  /* mand: sleutel -> aantal. De sleutel is het gerecht-id, of met gekozen opties
     "id|<keuzes>" (bijv. "schotel-kofte-friet|Groot"), zodat elke keuze een eigen regel is.
     De meerprijs per stuk staat in `extra`. Dezelfde vorm als bij de andere Mettafel-sites,
     zodat js/bestel-plus.js er via window.Bestellen mee kan werken. */
  function basis(k) { return String(k).split('|')[0]; }
  function optiesVan(k) { var d = String(k).split('|')[1]; try { return d ? decodeURIComponent(d) : ''; } catch (e) { return ''; } }
  function itemVan(k) { return ITEMS[basis(k)]; }
  function sleutelMet(id, opties) { return opties ? id + '|' + encodeURIComponent(opties) : id; }

  var mand = {};
  var extra = {};
  /* leest zowel de nieuwe vorm als de oude ({ id, aantal, keuzes, meer } per sleutel) */
  function laadRegels(regels, extras) {
    mand = {}; extra = {};
    Object.keys(regels || {}).forEach(function (k) {
      var r = regels[k];
      if (r && typeof r === 'object') {
        if (!ITEMS[r.id] || !(r.aantal > 0)) return;
        var s = sleutelMet(r.id, (r.keuzes || []).join(', '));
        mand[s] = Math.min(20, r.aantal | 0);
        if (Number(r.meer) > 0) extra[s] = Number(r.meer);
      } else if (itemVan(k) && r > 0) {
        mand[k] = Math.min(20, r | 0);
        if (extras && extras[k] > 0) extra[k] = +extras[k];
      }
    });
  }
  laadRegels(leesBlok('arifusta-mand'), leesBlok('arifusta-mand-extra'));

  var stapKiezen = document.getElementById('mandje-stap-kiezen');
  var stapAfronden = document.getElementById('mandje-stap-afronden');
  var stapKlaar = document.getElementById('mandje-stap-klaar');
  var regelsEl = document.querySelector('[data-mandje-regels]');
  var totaalWrap = document.querySelector('[data-mandje-totaal]');
  var samenvatting = document.querySelector('[data-mandje-samenvatting]');
  var naarAfronden = document.querySelector('[data-naar-afronden]');
  var zwever = document.querySelector('[data-mandje-zwever]');
  var zweverTekst = document.querySelector('[data-zwever-tekst]');

  var cats = document.querySelectorAll('.bestel-menu .menu-categorie');
  cats.forEach(function (d, i) { d.open = i === 0; });

  function prijsVan(k) { return itemVan(k).prijs + (extra[k] || 0); }
  function totaal() { return Object.keys(mand).reduce(function (som, k) { return som + prijsVan(k) * mand[k]; }, 0); }
  function aantalStuks() { return Object.keys(mand).reduce(function (som, k) { return som + mand[k]; }, 0); }
  function aantalVanItem(id) { return Object.keys(mand).reduce(function (som, k) { return som + (basis(k) === id ? mand[k] : 0); }, 0); }
  function bewaar() {
    Object.keys(extra).forEach(function (k) { if (!mand[k]) delete extra[k]; });
    bewaarBlok('arifusta-mand', mand); bewaarBlok('arifusta-mand-extra', extra);
  }

  function toonRegel(regel) {
    var id = regel.getAttribute('data-item');
    var n = aantalVanItem(id);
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
    return Object.keys(mand).map(function (k) {
      var i = itemVan(k);
      var opt = optiesVan(k);
      var sub = opt ? '<small>' + esc(opt) + '</small>' : '';
      var prijs = euro(prijsVan(k) * mand[k]);
      if (!metKnoppen) return '<div class="mandje-regel"><span class="n">' + mand[k] + '× ' + esc(i.naam) + '</span><span>' + prijs + '</span>' + sub + '</div>';
      return '<div class="mandje-regel" data-mand-sleutel="' + esc(k) + '"><span class="n">' + mand[k] + '× ' + esc(i.naam) + '</span>' +
        '<span class="mandje-regel-rechts"><span class="mandje-prijs">' + prijs + '</span>' +
        '<span class="mandje-tel"><button type="button" class="mandje-telknop" data-mand-min aria-label="' + esc(T.minder(i.naam)) + '">−</button>' +
        '<button type="button" class="mandje-telknop" data-mand-plus aria-label="' + esc(T.meer(i.naam)) + '">+</button></span></span>' + sub + '</div>';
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
    if (zwever) {
      zwever.hidden = !ids.length || !stapAfronden.hidden || !stapKlaar.hidden;
      if (zweverTekst) zweverTekst.textContent = T.bekijk(aantalStuks(), t);
    }
    document.dispatchEvent(new CustomEvent('bestel:mand', { detail: { mand: mand } }));
  }

  /* voeg een regel toe of haal er een af (sleutel = id of id|opties); info.prijsExtra is de
     meerprijs per stuk. Gebruikt door de plusknoppen, het optiepaneel, de mandregels en bestel-plus.js. */
  function voeg(sleutel, n, info) {
    if (!itemVan(sleutel)) return;
    if (info && info.prijsExtra > 0) extra[sleutel] = Math.round(info.prijsExtra * 100) / 100;
    mand[sleutel] = Math.max(0, Math.min(20, (mand[sleutel] || 0) + (n || 1)));
    if (!mand[sleutel]) { delete mand[sleutel]; delete extra[sleutel]; }
    var regel = document.querySelector('.bestel-regel[data-item="' + basis(sleutel) + '"]');
    if (regel) {
      toonRegel(regel);
      if (n > 0) { var knop = regel.querySelector('[data-plus]'); knop.classList.remove('pop'); void knop.offsetWidth; knop.classList.add('pop'); }
    }
    toonMand(); bewaar();
  }
  function voegToe(id, keuzes, meer) { voeg(sleutelMet(id, keuzes.join(', ')), 1, { prijsExtra: meer }); }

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

  /* ---------- optiepaneel ---------- */
  var vlies = document.querySelector('[data-optie-vlies]');
  var paneel = vlies ? vlies.querySelector('.optie-paneel') : null;
  var paneelItem = null;
  var vorigeFocus = null;

  function openPaneel(item) {
    paneelItem = item;
    vorigeFocus = document.activeElement;
    vlies.querySelector('[data-optie-titel]').textContent = item.naam;
    vlies.querySelector('[data-optie-prijs]').textContent = euro(item.prijs);
    var fout = vlies.querySelector('[data-optie-fout]');
    fout.hidden = true;
    vlies.querySelector('[data-optie-groepen]').innerHTML = item.opties.map(function (g, gi) {
      var enkel = (g.max || 1) <= 1;
      var noot = g.verplicht ? 'kies er één' : (enkel ? 'niet verplicht' : 'mag meer dan één');
      return '<fieldset class="optie-groep"><h4><legend style="display:contents">' + esc(g.groep) + '</legend> <small>' + noot + '</small></h4>' +
        g.keuzes.map(function (kz, ki) {
          var type = enkel ? 'radio' : 'checkbox';
          var meer = kz.meerprijs ? '<span class="meer">+ ' + euro(kz.meerprijs) + '</span>' : '';
          return '<label><input type="' + type + '" name="g' + gi + '" value="' + ki + '" data-groep="' + gi + '">' + esc(kz.naam) + meer + '</label>';
        }).join('') + '</fieldset>';
    }).join('');
    vlies.hidden = false;
    document.body.style.overflow = 'hidden';
    var eerste = vlies.querySelector('input');
    if (eerste) eerste.focus();
  }
  function sluitPaneel() {
    vlies.hidden = true;
    paneelItem = null;
    document.body.style.overflow = '';
    if (vorigeFocus) vorigeFocus.focus();
  }
  if (vlies) {
    vlies.addEventListener('click', function (e) {
      if (e.target === vlies || e.target.closest('[data-optie-sluit]')) sluitPaneel();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !vlies.hidden) sluitPaneel();
    });
    vlies.querySelector('[data-optie-toevoegen]').addEventListener('click', function () {
      if (!paneelItem) return;
      var keuzes = [], meer = 0, mist = false;
      paneelItem.opties.forEach(function (g, gi) {
        var gekozen = [].slice.call(vlies.querySelectorAll('input[data-groep="' + gi + '"]:checked'));
        if (g.verplicht && !gekozen.length) mist = true;
        gekozen.slice(0, g.max || 1).forEach(function (inp) {
          var kz = g.keuzes[Number(inp.value)];
          keuzes.push(kz.naam);
          meer += kz.meerprijs || 0;
        });
      });
      var fout = vlies.querySelector('[data-optie-fout]');
      if (mist) { fout.textContent = T.sausFout; fout.hidden = false; return; }
      voegToe(paneelItem.id, keuzes, Math.round(meer * 100) / 100);
      sluitPaneel();
    });
  }

  /* ---------- plus en min op de kaart ---------- */
  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    var item = ITEMS[id];
    if (!item) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      if (item.opties && item.opties.length && vlies) openPaneel(item);
      else voegToe(id, [], 0);
    });
    regel.querySelector('[data-min]').addEventListener('click', function () {
      /* haal er één af, van de laatst toegevoegde variant van dit gerecht */
      var sleutels = Object.keys(mand).filter(function (k) { return basis(k) === id; });
      if (!sleutels.length) return;
      voeg(sleutels[sleutels.length - 1], -1);
    });
    toonRegel(regel);
  });

  /* ---------- zoeken en categoriechips ---------- */
  var zoek = document.querySelector('[data-bestel-zoek]');
  var zoekLeeg = document.querySelector('[data-zoek-leeg]');
  /* filteren: de zoekbalk plus een optioneel extra filter (window.BestelPlus.filter,
     de filterchips); geeft het aantal treffers terug */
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

  /* ---------- afhaaltijden binnen de echte openingstijden ----------
     wo t/m ma 15.00-22.00, dinsdag gesloten;
     kwartierstappen, 20 minuten bereidtijd, laatste slot kwartier voor sluit */
  function uren(dag) {
    if (dag === 2) return null; /* dinsdag gesloten */
    return { van: 15, tot: 22 };
  }
  /* data-dag/data-tijd/data-moment: daar bouwt bestel-plus.js de dagchips en de bon mee.
     Zonder bestel-plus alleen de eerstvolgende openingsdag, zoals altijd. */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var dag = new Date(nu);
    var DAGEN = (window.BestelPlus && window.BestelPlus.dagen) || 1, gevonden = 0;
    for (var d = 0; d < 10 && gevonden < DAGEN; d++) {
      var u = uren(dag.getDay());
      if (!u) { dag.setDate(dag.getDate() + 1); dag.setHours(0, 0, 0, 0); continue; }
      var van = new Date(dag); van.setHours(u.van, 0, 0, 0);
      var tot = new Date(dag); tot.setHours(u.tot, 0, 0, 0); tot = new Date(tot.getTime() - 15 * 60000);
      var vroegst = new Date(Math.max(van.getTime(), nu.getTime() + 20 * 60000));
      vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
      if (vroegst <= tot) {
        gevonden++;
        var vandaag = dag.toDateString() === nu.toDateString();
        if (vandaag && nu >= van) lijst.push({ w: 'zsm', t: T.zsm, dag: iso(dag), tijd: '', moment: '' });
        for (var s = new Date(vroegst); s <= tot; s = new Date(s.getTime() + 15 * 60000)) {
          var hh = String(s.getHours()).padStart(2, '0') + ':' + String(s.getMinutes()).padStart(2, '0');
          var label = vandaag ? T.vandaag + ' ' + hh : s.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + hh;
          lijst.push({ w: (vandaag ? 'vandaag' : s.toLocaleDateString('nl-NL')) + ' ' + hh, t: label, dag: iso(s), tijd: hh, moment: iso(s) + 'T' + hh + ':00' });
        }
      }
      dag.setDate(dag.getDate() + 1);
      dag.setHours(0, 0, 0, 0);
    }
    return lijst;
  }
  var select = document.getElementById('afhaaltijd');
  function vulTijden() {
    select.innerHTML = tijden().map(function (o) { return '<option value="' + esc(o.w) + '" data-dag="' + o.dag + '" data-tijd="' + o.tijd + '" data-moment="' + o.moment + '">' + esc(o.t) + '</option>'; }).join('');
    document.dispatchEvent(new CustomEvent('bestel:tijden', { detail: { select: select } }));
  }

  /* ---------- account op dit toestel + bestel opnieuw ---------- */
  var accountPlek = document.querySelector('[data-account-plek]');
  function profiel() { return leesBlok('arifusta-profiel'); }
  function laatste() { return leesBlok('arifusta-laatste'); }

  function vulProfielIn() {
    var p = profiel();
    if (!p) return;
    if (p.naam && !stapAfronden.naam.value) stapAfronden.naam.value = p.naam;
    if (p.telefoon && !stapAfronden.telefoon.value) stapAfronden.telefoon.value = p.telefoon;
  }

  function toonAccount() {
    if (!accountPlek) return;
    var p = profiel();
    var l = laatste();
    if (p) {
      var knop = '';
      if (l && l.regels) {
        var oud = { m: mand, e: extra };
        laadRegels(l.regels, l.extra);
        var kk = Object.keys(mand);
        var n = aantalStuks(), tot = totaal();
        mand = oud.m; extra = oud.e;
        if (kk.length) {
          knop = '<button type="button" class="knop knop-lijn account-opnieuw" data-opnieuw>' + T.opnieuw(n, euro(tot)) + '</button>';
        }
      }
      accountPlek.innerHTML = '<div class="account-blok"><p><strong>' + T.accountHoi(esc(p.naam || '')) + '</strong> <button type="button" class="account-wis" data-account-wis>' + T.accountWissen + '</button></p>' + knop + '</div>';
    } else {
      accountPlek.innerHTML = '<div class="account-blok"><button type="button" class="account-maak" data-account-maak>' + T.accountMaak + '</button>' +
        '<form class="account-form" data-account-form hidden>' +
        '<label class="veld">' + T.accountNaam + '<input name="naam" autocomplete="name" required></label>' +
        '<label class="veld">' + T.accountTel + '<input name="telefoon" type="tel" autocomplete="tel" inputmode="tel" required></label>' +
        '<button class="knop knop-vol" type="submit">' + T.accountOpslaan + '</button>' +
        '<p class="nootje">' + T.accountNoot + '</p>' +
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
        try { localStorage.removeItem('arifusta-profiel'); localStorage.removeItem('arifusta-laatste'); } catch (err) {}
        toonAccount();
      }
      var op = e.target.closest('[data-opnieuw]');
      if (op) {
        var l = laatste();
        if (!l || !l.regels) return;
        laadRegels(l.regels, l.extra);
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
      bewaarBlok('arifusta-profiel', { naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim() });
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
    ['tijd', 'naam', 'telefoon', 'algemeen'].forEach(function (v) { fout(v, ''); });

    var naam = stapAfronden.naam.value.trim();
    var telefoon = stapAfronden.telefoon.value.trim();
    var ok = true;
    if (!naam) { fout('naam', T.naamFout); ok = false; }
    if (!/^[\d+][\d\s\-()]{7,}$/.test(telefoon)) { fout('telefoon', T.telFout); ok = false; }
    if (!Object.keys(mand).length) { fout('algemeen', T.mandLeegFout); ok = false; }
    if (!ok) return;

    var knop = stapAfronden.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = T.versturen;

    /* naam houdt de keuze erin, zoals de keuken het altijd zag; prijs = stukprijs inclusief meerprijs */
    var regels = Object.keys(mand).map(function (k) {
      var opt = optiesVan(k);
      var r = { id: basis(k), naam: itemVan(k).naam + (opt ? ' (' + opt + ')' : ''), aantal: mand[k], prijs: Math.round(prijsVan(k) * 100) / 100 };
      if (opt) r.opties = opt;
      if (extra[k]) r.prijsExtra = extra[k];
      return r;
    });
    try {
      var r = await fetch('/api/bestelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naam: naam,
          telefoon: telefoon,
          wijze: 'afhalen',
          tijd: select.value,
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
      var geplaatst = { id: j.id, naam: naam, wijze: 'afhalen', adres: '',
        regels: regels.map(function (r) { return Object.assign({}, r, { naam: ITEMS[r.id].naam }); }),
        totaal: Math.round(totaal() * 100) / 100,
        tijdWaarde: select.value, tijdTekst: gekozen.textContent, dag: gekozen.getAttribute('data-dag') || '',
        tijd: gekozen.getAttribute('data-tijd') || '', moment: gekozen.getAttribute('data-moment') || '' };
      document.querySelector('[data-bevestig-nummer]').textContent = 'Bestelling ' + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent = T.bevestig(naam, n, tot, tijdTekst);

      bewaarBlok('arifusta-laatste', { regels: mand, extra: extra, wanneer: new Date().toISOString() });
      if (profiel()) {
        bewaarBlok('arifusta-profiel', { naam: naam, telefoon: telefoon });
      } else {
        var plek = document.querySelector('[data-account-plek-klaar]');
        if (plek) {
          plek.innerHTML = '<div class="account-blok"><p class="nootje">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar>' + T.accountKlaarKnop + '</button></div>';
          plek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('arifusta-profiel', { naam: naam, telefoon: telefoon });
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

  /* kleine API voor bestel-plus.js (aanbevelingen, tijdkiezer, filters, bon). De keuzes per
     gerecht (formaat) blijven in het eigen optiepaneel hierboven. */
  window.Bestellen = {
    items: ITEMS, kaart: KAART, euro: euro, en: false,
    mand: function () { return mand; }, basis: basis, opties: optiesVan, sleutelMet: sleutelMet,
    prijs: prijsVan, wijze: function () { return 'afhalen'; },
    voeg: voeg, filter: filter, toonMand: toonMand,
  };
  document.dispatchEvent(new CustomEvent('bestel:klaar'));

  toonMand();
})();
