/* Peri Peri Pepperz: het online bestelsysteem, powered by Mettafel.
   Gebouwd op de Mettafel-motor (Il Brigantino/Lai Thai), uitgebreid met
   keuzegroepen per gerecht (sauskeuze op de Pepperz-schaal, formaten,
   menudrankjes) via een opties-dialoog, en met tijdslots die over
   middernacht heen lopen (open tot 02.00, laatste slot 01.30).
   Bezorgen is gratis en zonder minimum (de echte regels van de zaak).
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar.
   Demo-afspraak: geen online betaling, betalen bij ontvangst.
   Bestelsysteem-plus (js/bestel-plus.js) haakt in via window.Bestellen en de
   events bestel:mand, bestel:tijden, bestel:gefilterd en bestel:geplaatst;
   de keuzes blijven in de eigen opties-dialoog hieronder. */
(function () {
  'use strict';

  var EN = (document.documentElement.lang || 'nl').indexOf('en') === 0;
  var T = EN ? {
    leeg: 'Still empty. Pick something tasty from the menu.',
    naamFout: 'Please fill in your name, so we know who the order is for.',
    telFout: 'Please fill in a phone number we can reach you on.',
    adresFout: 'Please fill in your street and number.',
    postcodeFout: 'Please fill in your postcode and town.',
    mandLeegFout: 'Your order is still empty.',
    verstuurFout: function (m) { return 'Sending failed (' + m + '). Please try again, or walk in at Torenstraat 6.'; },
    versturen: 'Sending...', plaats: 'Place order',
    zsmAfhaal: 'As soon as possible (± 20 minutes)', zsmBezorg: 'As soon as possible (± 45 minutes)',
    vandaag: 'Today', vannacht: 'Tonight', tijdAfhaal: 'Collection time', tijdBezorg: 'Delivery time',
    bevestigBezorg: function (naam, n, tot, tijd, adres) { return 'Thank you, ' + naam + '! The grill is on for you. Your order (' + n + ' items, ' + tot + ') is on its way: ' + tijd + ', to ' + adres + '. You pay at the door, by card or cash.'; },
    bevestigAfhaal: function (naam, n, tot, tijd) { return 'Thank you, ' + naam + '! The grill is on for you. Your order (' + n + ' items, ' + tot + ') will be ready: ' + tijd + ', at Torenstraat 6. You pay on collection, by card or cash.'; },
    bekijk: function (n, tot) { return 'View your order (' + n + ') · ' + tot; },
    accountMaak: 'Create an account',
    accountNoot: 'Stored on this device only, no password needed.',
    accountNaam: 'Your name', accountTel: 'Phone number', accountOpslaan: 'Save',
    accountHoi: function (naam) { return 'Hi ' + naam + '!'; },
    accountWissen: 'clear details',
    opnieuw: function (n, tot) { return 'Order again: ' + n + ' items · ' + tot; },
    accountKlaarNoot: 'Save your details and this order on this device, and next time it is one tap.',
    accountKlaarKnop: 'Create an account for next time',
    accountKlaarGelukt: 'Saved! Next time your details and "order again" will be waiting for you.',
    gratis: 'free', geenSaus: 'No sauce',
    dagen: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  } : {
    leeg: 'Nog leeg. Kies iets lekkers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    adresFout: 'Vul je straat en huisnummer in.',
    postcodeFout: 'Vul je postcode en plaats in.',
    mandLeegFout: 'Je mandje is leeg.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het opnieuw, of loop even binnen aan de Torenstraat 6.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsmAfhaal: 'Zo snel mogelijk (± 20 minuten)', zsmBezorg: 'Zo snel mogelijk (± 45 minuten)',
    vandaag: 'Vandaag', vannacht: 'Vannacht', tijdAfhaal: 'Afhaaltijd', tijdBezorg: 'Bezorgtijd',
    bevestigBezorg: function (naam, n, tot, tijd, adres) { return 'Dank je, ' + naam + '! De grill gaat voor je aan. Je bestelling (' + n + ' gerechten, ' + tot + ') komt eraan: ' + tijd + ', op ' + adres + '. Betalen doe je aan de deur, met pin of contant.'; },
    bevestigAfhaal: function (naam, n, tot, tijd) { return 'Dank je, ' + naam + '! De grill gaat voor je aan. Je bestelling (' + n + ' gerechten, ' + tot + ') staat klaar: ' + tijd + ', Torenstraat 6. Betalen doe je bij het afhalen, met pin of contant.'; },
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
    gratis: 'gratis', geenSaus: 'Geen saus',
    dagen: ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'],
  };

  var KAART = window.KAART || [];
  var GROEPEN = window.GROEPEN || {};
  var ITEMS = {};
  KAART.forEach(function (c) { c.items.forEach(function (i) { ITEMS[i.id] = i; }); });
  var iNaam = function (i) { return EN ? (i.naam_en || i.naam) : i.naam; };
  var gLabel = function (g) { return EN ? (g.label_en || g.label) : g.label; };
  var kNaam = function (k) { return EN ? (k.en || k.naam) : k.naam; };

  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
  function bewaarBlok(sleutel, waarde) {
    try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) { /* geen opslag, geen ramp */ }
  }
  function leesBlok(sleutel) {
    try { return JSON.parse(localStorage.getItem(sleutel) || 'null'); } catch (e) { return null; }
  }

  /* het mandje: regels van {id, opties: [tekst], toeslag, aantal} */
  var mand = (leesBlok('ppp-mand') || []).filter(function (r) {
    return r && ITEMS[r.id] && r.aantal > 0;
  }).map(function (r) {
    return { id: r.id, opties: (r.opties || []).slice(0, 12), toeslag: Number(r.toeslag) || 0, aantal: Math.min(20, r.aantal | 0) };
  }).slice(0, 40);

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

  var cats = document.querySelectorAll('.bestel-menu .menu-categorie');
  cats.forEach(function (d, i) { d.open = i === 0; });

  var wijze = 'afhalen';

  function regelPrijs(r) { return (ITEMS[r.id].prijs + r.toeslag) * r.aantal; }
  function totaal() { return mand.reduce(function (s, r) { return s + regelPrijs(r); }, 0); }
  function aantalStuks() { return mand.reduce(function (s, r) { return s + r.aantal; }, 0); }
  function aantalVan(id) { return mand.reduce(function (s, r) { return s + (r.id === id ? r.aantal : 0); }, 0); }
  function bewaar() { bewaarBlok('ppp-mand', mand); }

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
  function toonAlleRegels() { document.querySelectorAll('.bestel-regel').forEach(toonRegel); }

  function toonMand() {
    var leeg = !mand.length;
    if (leeg) {
      regelsEl.innerHTML = '<p class="mandje-leeg">' + T.leeg + '</p>';
    } else {
      regelsEl.innerHTML = mand.map(function (r, i) {
        var it = ITEMS[r.id];
        return '<div class="mandje-regel"><span class="n">' + r.aantal + '× ' + iNaam(it) +
          (r.opties.length ? '<span class="opties">' + r.opties.join(' · ') + '</span>' : '') +
          ' <button type="button" class="account-wis" data-regel-weg="' + i + '" aria-label="' + (EN ? 'Remove this line' : 'Deze regel weghalen') + '">' + (EN ? 'remove' : 'weghalen') + '</button></span><span>' + euro(regelPrijs(r)) + '</span></div>';
      }).join('');
    }
    var t = euro(totaal());
    document.querySelectorAll('#mandje-stap-kiezen [data-totaal]').forEach(function (el) { el.textContent = t; });
    totaalWrap.hidden = leeg;
    naarAfronden.disabled = leeg;
    if (zwever) {
      zwever.hidden = leeg || !stapAfronden.hidden || !stapKlaar.hidden;
      zweverTekst.textContent = T.bekijk(aantalStuks(), t);
    }
    document.dispatchEvent(new CustomEvent('bestel:mand', { detail: { mand: mandObject() } }));
  }

  /* het contract voor Bestelsysteem-plus: sleutels "id" of "id|<opties>",
     waarbij <opties> de geëncodeerde keuzetekst is (bijv. "Mild · Groot (+€ 1,50)") */
  function sleutelVan(r) { return r.opties.length ? r.id + '|' + encodeURIComponent(r.opties.join(' · ')) : r.id; }
  function basis(k) { return String(k).split('|')[0]; }
  function optiesVan(k) { var i = String(k).indexOf('|'); return i === -1 ? '' : decodeURIComponent(String(k).slice(i + 1)); }
  function sleutelMet(id, tekst) { return tekst ? id + '|' + encodeURIComponent(tekst) : id; }
  function mandObject() {
    var o = {};
    mand.forEach(function (r) { var k = sleutelVan(r); o[k] = (o[k] || 0) + r.aantal; });
    return o;
  }
  /* voeg(sleutel, n): een gerecht met keuzegroepen zonder gekozen opties opent de eigen dialoog */
  function voeg(k, n) {
    var id = basis(k), item = ITEMS[id];
    if (!item) return;
    var tekst = optiesVan(k);
    if (!tekst && item.groepen && item.groepen.length && dlg && typeof dlg.showModal === 'function') { openDialoog(item); return; }
    var opties = tekst ? tekst.split(' · ') : [];
    var toeslag = 0;
    opties.forEach(function (o) { var m = o.match(/\(\+\s*€\s*([\d.,]+)\)/); if (m) toeslag += parseFloat(m[1].replace(',', '.')) || 0; });
    for (var i = 0; i < (n || 1); i++) voegToe(id, opties, Math.round(toeslag * 100) / 100);
  }

  regelsEl.addEventListener('click', function (e) {
    var weg = e.target.closest('[data-regel-weg]');
    if (!weg) return;
    mand.splice(parseInt(weg.getAttribute('data-regel-weg'), 10), 1);
    toonAlleRegels(); toonMand(); bewaar();
  });

  function voegToe(id, opties, toeslag) {
    var sleutel = opties.join('|');
    var bestaand = mand.find(function (r) { return r.id === id && r.opties.join('|') === sleutel; });
    if (bestaand) bestaand.aantal = Math.min(20, bestaand.aantal + 1);
    else mand.push({ id: id, opties: opties, toeslag: toeslag, aantal: 1 });
    toonAlleRegels(); toonMand(); bewaar();
    if (zwever && !zwever.hidden) { zwever.classList.remove('puls'); void zwever.offsetWidth; zwever.classList.add('puls'); }
  }

  /* ---------- de opties-dialoog (sauskeuze en meer) ---------- */
  var dlg = document.querySelector('[data-opties-dialoog]');
  var dlgTitel = dlg ? dlg.querySelector('[data-od-titel]') : null;
  var dlgBody = dlg ? dlg.querySelector('[data-od-body]') : null;
  var dlgPrijs = dlg ? dlg.querySelector('[data-od-prijs]') : null;
  var dlgToevoegen = dlg ? dlg.querySelector('[data-od-toevoegen]') : null;
  var dlgItem = null;

  function chiliHtml(n) {
    if (!n) return '';
    var kleur = ['', 'var(--schaal-1)', 'var(--schaal-2)', 'var(--schaal-3)', 'var(--schaal-4)'][n];
    var s = '<span class="chili-rij" aria-hidden="true" style="color:' + kleur + '">';
    for (var i = 1; i <= 4; i++) s += '<svg class="ikoon" style="' + (i > n ? 'opacity:.22' : '') + '"><use href="assets/iconen.svg#i-chili"/></svg>';
    return s + '</span>';
  }

  function openDialoog(item) {
    dlgItem = item;
    dlgTitel.textContent = iNaam(item);
    var html = '';
    item.groepen.forEach(function (gk, gi) {
      var g = GROEPEN[gk];
      if (!g) return;
      var naam = 'g' + gi;
      html += '<fieldset class="opties-groep" style="border:none;padding:0;margin:0 0 1.1rem" data-groep="' + gk + '">' +
        '<legend><strong>' + gLabel(g) + (item.groepen.length > 1 && item.groepen.filter(function (x) { return x === gk; }).length > 1 ? ' (' + (item.groepen.slice(0, gi + 1).filter(function (x) { return x === gk; }).length) + ')' : '') + '</strong></legend>';
      var type = g.type === 'een' ? 'radio' : 'checkbox';
      g.keuzes.forEach(function (k, ki) {
        var meer = k.toeslag ? '+ ' + euro(k.toeslag) : '';
        html += '<label class="optie"><input type="' + type + '" name="' + naam + '" value="' + ki + '"' +
          (type === 'radio' && ki === 0 ? ' checked' : '') + ' data-toeslag="' + (k.toeslag || 0) + '">' +
          '<span>' + kNaam(k) + '</span>' + (k.schaal ? chiliHtml(k.schaal) : '') +
          (meer ? '<span class="meer">' + meer + '</span>' : '') + '</label>';
      });
      html += '</fieldset>';
    });
    dlgBody.innerHTML = html;
    dlgToets();
    dlg.showModal();
  }
  function dlgToets() {
    var toeslag = 0;
    dlgBody.querySelectorAll('input:checked').forEach(function (i) { toeslag += Number(i.getAttribute('data-toeslag')) || 0; });
    /* type 'twee': maximaal 2 aankruisen per groep */
    dlgBody.querySelectorAll('[data-groep]').forEach(function (fs) {
      var g = GROEPEN[fs.getAttribute('data-groep')];
      if (!g || g.type !== 'twee') return;
      var aan = fs.querySelectorAll('input:checked');
      fs.querySelectorAll('input:not(:checked)').forEach(function (i) { i.disabled = aan.length >= 2; });
    });
    dlgPrijs.textContent = euro(dlgItem.prijs + toeslag);
    return toeslag;
  }
  if (dlg) {
    dlgBody.addEventListener('change', dlgToets);
    dlgToevoegen.addEventListener('click', function () {
      var toeslag = dlgToets();
      var opties = [];
      dlgBody.querySelectorAll('[data-groep]').forEach(function (fs) {
        var g = GROEPEN[fs.getAttribute('data-groep')];
        fs.querySelectorAll('input:checked').forEach(function (i) {
          var k = g.keuzes[parseInt(i.value, 10)];
          /* standaardkeuzes zonder betekenis (eerste radio zonder toeslag bij 'aanpassen') slaan we niet plat op als ze niets zeggen */
          opties.push(kNaam(k) + (k.toeslag ? ' (+' + euro(k.toeslag).replace('€ ', '€ ') + ')' : ''));
        });
      });
      voegToe(dlgItem.id, opties, toeslag);
      dlg.close();
    });
    dlg.addEventListener('click', function (e) {
      var r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
  }

  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    var item = ITEMS[id];
    if (!item) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      var k = this;
      k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop');
      if (item.groepen && item.groepen.length && dlg && typeof dlg.showModal === 'function') openDialoog(item);
      else voegToe(id, [], 0);
    });
    regel.querySelector('[data-min]').addEventListener('click', function () {
      /* haal er één af, van de laatst toegevoegde variant van dit gerecht */
      for (var i = mand.length - 1; i >= 0; i--) {
        if (mand[i].id === id) {
          mand[i].aantal -= 1;
          if (!mand[i].aantal) mand.splice(i, 1);
          break;
        }
      }
      toonAlleRegels(); toonMand(); bewaar();
    });
    toonRegel(regel);
  });

  /* ---------- zoeken en categoriechips ---------- */
  var zoek = document.querySelector('[data-bestel-zoek]');
  var zoekLeeg = document.querySelector('[data-zoek-leeg]');
  /* zoeken en de filters van Bestelsysteem-plus werken samen */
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
  /* toppers op de home linken met #bestel-categorie: open die categorie */
  if (location.hash && location.hash.indexOf('#bestel-') === 0) {
    var doelCat = document.getElementById(location.hash.slice(1));
    if (doelCat) { cats.forEach(function (d) { d.open = d === doelCat; }); }
  }

  /* ---------- tijden: elke dag behalve dinsdag, tot over middernacht ---------- */
  /* bezorgen vanaf 15.30, afhalen vanaf 16.00; laatste slot 01.30 (de nacht
     hoort bij de openingsdag ervoor); kwartierstappen */
  function openDag(d) { return d !== 2; }
  function isoDag(x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var voorbereiding = wijze === 'bezorgen' ? 45 : 20;
    /* begin bij de openingsdag van gisteren: de nacht loopt nog */
    var dag = new Date(nu); dag.setDate(dag.getDate() - 1); dag.setHours(0, 0, 0, 0);
    var DAGEN = (window.BestelPlus && window.BestelPlus.dagen) || 1;
    var gevonden = 0;
    for (var d = 0; d < 9 && gevonden < DAGEN; d++) {
      if (openDag(dag.getDay())) {
        var van = new Date(dag);
        if (wijze === 'bezorgen') van.setHours(15, 30, 0, 0); else van.setHours(16, 0, 0, 0);
        var tot = new Date(dag); tot.setDate(tot.getDate() + 1); tot.setHours(1, 30, 0, 0);
        var vroegst = new Date(Math.max(van.getTime() + voorbereiding * 60000, nu.getTime() + voorbereiding * 60000));
        vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
        if (vroegst <= tot) {
          gevonden++;
          /* data-dag = de openingsdag (de nacht hoort erbij), data-datum = de echte kalenderdag */
          var dienst = isoDag(dag);
          var nuOpen = nu >= van && nu <= tot;
          if (nuOpen && gevonden === 1) lijst.push({ w: 'zsm', t: wijze === 'bezorgen' ? T.zsmBezorg : T.zsmAfhaal, dag: dienst, datum: isoDag(nu), tijd: '' });
          for (var s = new Date(vroegst); s <= tot; s = new Date(s.getTime() + 15 * 60000)) {
            var hh = String(s.getHours()).padStart(2, '0') + ':' + String(s.getMinutes()).padStart(2, '0');
            var slotVandaag = s.toDateString() === nu.toDateString();
            var naMiddernacht = s.getDate() !== dag.getDate();
            var dienstVanVandaag = dag.toDateString() === nu.toDateString();
            var label;
            if (slotVandaag) label = T.vandaag + ' ' + hh;
            else if (naMiddernacht && dienstVanVandaag) label = T.vannacht + ' ' + hh;   /* de nacht hoort bij vandaag */
            else label = s.toLocaleDateString(EN ? 'en-GB' : 'nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + hh;
            lijst.push({ w: s.getFullYear() + '-' + String(s.getMonth() + 1).padStart(2, '0') + '-' + String(s.getDate()).padStart(2, '0') + ' ' + hh, t: label, dag: dienst, datum: isoDag(s), tijd: hh });
          }
        }
      }
      dag.setDate(dag.getDate() + 1);
    }
    return lijst;
  }

  var select = document.getElementById('afhaaltijd');
  function vulTijden() {
    select.innerHTML = tijden().map(function (o) {
      return '<option value="' + o.w + '" data-dag="' + o.dag + '" data-datum="' + o.datum + '" data-tijd="' + o.tijd + '">' + o.t + '</option>';
    }).join('');
    document.dispatchEvent(new CustomEvent('bestel:tijden', { detail: { select: select, wijze: wijze } }));
  }

  /* ---------- afhalen of bezorgen ---------- */
  var wijzeWrap = document.getElementById('wijze');
  var bezorgVelden = document.getElementById('bezorg-velden');
  var tijdLabel = document.querySelector('[data-tijd-label]');

  function toonAfrondenTotaal() {
    var t = euro(totaal());
    document.querySelectorAll('#mandje-stap-afronden [data-totaal]').forEach(function (el) { el.textContent = t; });
  }

  if (wijzeWrap) {
    wijzeWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wijze]');
      if (!b) return;
      wijze = b.dataset.wijze;
      wijzeWrap.querySelectorAll('.slot').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b)); });
      bezorgVelden.hidden = wijze !== 'bezorgen';
      if (tijdLabel) tijdLabel.textContent = wijze === 'bezorgen' ? T.tijdBezorg : T.tijdAfhaal;
      vulTijden();
      toonAfrondenTotaal();
    });
  }

  /* ---------- account op dit toestel + bestel opnieuw ---------- */
  var accountPlek = document.querySelector('[data-account-plek]');
  function profiel() { return leesBlok('ppp-profiel'); }
  function laatste() { return leesBlok('ppp-laatste'); }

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
      if (l && Array.isArray(l.regels)) {
        var geldig = l.regels.filter(function (r) { return r && ITEMS[r.id] && r.aantal > 0; });
        if (geldig.length) {
          var n = geldig.reduce(function (s, r) { return s + r.aantal; }, 0);
          var tot = geldig.reduce(function (s, r) { return s + (ITEMS[r.id].prijs + (Number(r.toeslag) || 0)) * r.aantal; }, 0);
          knop = '<button type="button" class="knop knop-lijn account-opnieuw" data-opnieuw style="width:100%;margin-top:.6rem">' + T.opnieuw(n, euro(tot)) + '</button>';
        }
      }
      accountPlek.innerHTML = '<div class="account-blok"><p class="nootje" style="text-align:left;margin-top:.8rem"><strong>' + T.accountHoi(p.naam || '') + '</strong> <button type="button" class="account-wis" data-account-wis>' + T.accountWissen + '</button></p>' + knop + '</div>';
    } else {
      /* let op: dit blok staat bínnen het mandje-formulier, dus geen genest <form> (de parser gooit dat weg) */
      accountPlek.innerHTML = '<div class="account-blok"><button type="button" class="account-maak" data-account-maak>' + T.accountMaak + '</button>' +
        '<div class="account-form" data-account-form hidden>' +
        '<label class="veld" style="margin:0">' + T.accountNaam + '<input name="account-naam" autocomplete="name"></label>' +
        '<label class="veld" style="margin:0">' + T.accountTel + '<input name="account-telefoon" type="tel" autocomplete="tel" inputmode="tel"></label>' +
        '<button class="knop knop-donker" type="button" data-account-opslaan>' + T.accountOpslaan + '</button>' +
        '<p class="nootje" style="text-align:left;margin:0">' + T.accountNoot + '</p>' +
        '</div></div>';
    }
  }
  if (accountPlek) {
    accountPlek.addEventListener('click', function (e) {
      if (e.target.closest('[data-account-maak]')) {
        var f = accountPlek.querySelector('[data-account-form]');
        f.hidden = !f.hidden;
        if (!f.hidden) f.querySelector('[name="account-naam"]').focus();
      }
      if (e.target.closest('[data-account-opslaan]')) {
        var vorm = accountPlek.querySelector('[data-account-form]');
        var an = vorm.querySelector('[name="account-naam"]').value.trim();
        var at = vorm.querySelector('[name="account-telefoon"]').value.trim();
        if (!an || !at) return;
        bewaarBlok('ppp-profiel', { naam: an, telefoon: at });
        toonAccount();
      }
      if (e.target.closest('[data-account-wis]')) {
        try { localStorage.removeItem('ppp-profiel'); localStorage.removeItem('ppp-laatste'); } catch (err) {}
        toonAccount();
      }
      var op = e.target.closest('[data-opnieuw]');
      if (op) {
        var l = laatste();
        if (!l) return;
        mand = (l.regels || []).filter(function (r) { return r && ITEMS[r.id] && r.aantal > 0; }).slice(0, 40);
        toonAlleRegels(); toonMand(); bewaar();
        op.classList.add('vol');
      }
    });
  }
  toonAccount();

  /* ---------- stappen ---------- */
  naarAfronden.addEventListener('click', function () {
    vulTijden();
    vulProfielIn();
    toonAfrondenTotaal();
    stapKiezen.hidden = true;
    stapAfronden.hidden = false;
    if (zwever) zwever.hidden = true;
    document.getElementById('mandje').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  if (zwever) {
    zwever.querySelector('[data-zwever-knop]').addEventListener('click', function () {
      document.getElementById('mandje').scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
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
    if (!mand.length) { fout('algemeen', T.mandLeegFout); ok = false; }
    if (!ok) return;

    var knop = stapAfronden.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = T.versturen;

    var regels = mand.map(function (r) {
      var it = ITEMS[r.id];
      return { id: r.id, naam: it.naam + (r.opties.length ? ' (' + r.opties.join(', ') + ')' : ''), aantal: r.aantal, prijs: Math.round((it.prijs + r.toeslag) * 100) / 100, opties: r.opties.join(' · ') };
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
          taal: EN ? 'en' : 'nl',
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
        adres: wijze === 'bezorgen' ? adres + ', ' + postcode : '', tijdWaarde: select.value, tijdTekst: gekozen.textContent,
        dag: gekozen.getAttribute('data-datum') || '', tijd: gekozen.getAttribute('data-tijd') || '' };
      document.querySelector('[data-bevestig-nummer]').textContent = (EN ? 'Order ' : 'Bestelling ') + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent = wijze === 'bezorgen'
        ? T.bevestigBezorg(naam, n, tot, tijdTekst, adres)
        : T.bevestigAfhaal(naam, n, tot, tijdTekst);

      bewaarBlok('ppp-laatste', { regels: mand, wanneer: new Date().toISOString() });
      if (profiel()) {
        bewaarBlok('ppp-profiel', { naam: naam, telefoon: telefoon, adres: adres, postcode: postcode });
      } else {
        var plek = document.querySelector('[data-account-plek-klaar]');
        if (plek) {
          plek.innerHTML = '<div class="account-blok"><p class="nootje" style="text-align:left">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar style="width:100%;margin-bottom:.8rem">' + T.accountKlaarKnop + '</button></div>';
          plek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('ppp-profiel', { naam: naam, telefoon: telefoon, adres: adres, postcode: postcode });
            plek.innerHTML = '<p class="nootje" style="text-align:left">✓ ' + T.accountKlaarGelukt + '</p>';
          });
        }
      }

      stapAfronden.hidden = true;
      stapKlaar.hidden = false;
      mand = []; bewaar();
      toonAlleRegels();
      toonAccount();
      document.dispatchEvent(new CustomEvent('bestel:geplaatst', { detail: geplaatst }));
    } catch (err) {
      fout('algemeen', T.verstuurFout(err.message));
      knop.disabled = false; knop.textContent = T.plaats;
    }
  });

  window.Bestellen = {
    items: ITEMS, kaart: KAART, euro: euro, en: EN,
    mand: mandObject, basis: basis, opties: optiesVan, sleutelMet: sleutelMet,
    prijs: function (k) {
      var id = basis(k), r = mand.filter(function (x) { return sleutelVan(x) === k; })[0];
      return ITEMS[id] ? ITEMS[id].prijs + (r ? r.toeslag : 0) : 0;
    },
    voeg: voeg, filter: filter, toonMand: toonMand, wijze: function () { return wijze; },
  };
  document.dispatchEvent(new CustomEvent('bestel:klaar'));

  toonMand();
})();
