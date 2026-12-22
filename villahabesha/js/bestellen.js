/* Villa Habesha: online bestellen om af te halen (powered by Mettafel).
   Mandje, afhaaltijd, licht account op dit toestel met "Bestel opnieuw", en een bon. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var API = window.VH_API || 'api/';
  var ITEMS = {};
  (window.KAART || []).forEach(function (c) { c.items.forEach(function (it) { ITEMS[it.id] = it; }); });
  var euro = function (p) { return '€ ' + p.toFixed(2).replace('.', ','); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ico = function (id) { return '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; };
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var lees = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  var bewaar = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  var mand = lees('vh-mandje', {});
  Object.keys(mand).forEach(function (id) { if (!ITEMS[id]) delete mand[id]; });
  var keuze = { datum: null, tijd: null };

  /* afhaaltijden: vanaf 16.30, tot een half uur voor sluiten, per kwartier, minstens 30 min vooruit */
  function tijden(datum) {
    var d = new Date(datum + 'T12:00:00');
    var eind = (d.getDay() === 0 || d.getDay() === 6) ? 22 * 60 + 30 : 21 * 60 + 30;
    var nu = new Date();
    var grens = datum === iso(nu) ? nu.getHours() * 60 + nu.getMinutes() + 30 : -1;
    var lijst = [];
    for (var m = 16 * 60 + 30; m <= eind; m += 15) if (m >= grens) lijst.push(pad2(Math.floor(m / 60)) + ':' + pad2(m % 60));
    return lijst;
  }

  /* tellers in de kaart */
  function tekenRegel(rij) {
    var id = rij.getAttribute('data-item'), n = mand[id] || 0;
    var min = $('[data-min]', rij), out = $('[data-aantal]', rij);
    min.hidden = n === 0; out.hidden = n === 0; out.textContent = n;
  }
  $$('[data-item]').forEach(function (rij) {
    var id = rij.getAttribute('data-item');
    if (!ITEMS[id] || ITEMS[id].prijs == null) { var t = $('.teller', rij); if (t) t.remove(); return; }
    $('[data-plus]', rij).addEventListener('click', function () { mand[id] = (mand[id] || 0) + 1; wijzig(); });
    $('[data-min]', rij).addEventListener('click', function () { mand[id] = Math.max(0, (mand[id] || 0) - 1); if (!mand[id]) delete mand[id]; wijzig(); });
  });

  function totaal() { return Object.keys(mand).reduce(function (s, id) { return s + ITEMS[id].prijs * mand[id]; }, 0); }
  function aantal() { return Object.keys(mand).reduce(function (s, id) { return s + mand[id]; }, 0); }

  function wijzig() {
    bewaar('vh-mandje', mand);
    $$('[data-item]').forEach(function (r) { if ($('[data-plus]', r)) tekenRegel(r); });
    var regels = $('[data-mandje-regels]');
    var ids = Object.keys(mand);
    regels.innerHTML = ids.length ? ids.map(function (id) {
      return '<div class="mandje-regel"><span>' + mand[id] + '× ' + esc(ITEMS[id].naam) + '</span><span>' + euro(ITEMS[id].prijs * mand[id]) + '</span>' +
        '<span class="mini"><button type="button" data-m="' + id + '" aria-label="Eén ' + esc(ITEMS[id].naam) + ' minder">' + ico('i-min') + '</button><button type="button" data-p="' + id + '" aria-label="Eén ' + esc(ITEMS[id].naam) + ' meer">' + ico('i-plus') + '</button></span></div>';
    }).join('') : '<p class="mandje-leeg">Nog leeg. Kies iets lekkers van de kaart.</p>';
    $('[data-totaal]').textContent = euro(totaal());
    var balk = $('[data-mand-balk]');
    if (balk) {
      balk.hidden = aantal() === 0;
      $('[data-mand-balk-tekst]').innerHTML = ico('i-tas') + ' Bekijk je bestelling (' + aantal() + ') · ' + euro(totaal());
    }
  }
  $('[data-mandje-regels]').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var id = b.getAttribute('data-p') || b.getAttribute('data-m');
    if (b.hasAttribute('data-p')) mand[id] = (mand[id] || 0) + 1; else { mand[id]--; if (mand[id] <= 0) delete mand[id]; }
    wijzig();
  });

  /* zoeken en filteren */
  var zoek = $('[data-bestel-zoek]'), chip = 'alles';
  function filter() {
    var q = (zoek.value || '').trim().toLowerCase(), zichtbaar = 0;
    $$('[data-groep]').forEach(function (g) {
      var gz = 0;
      $$('[data-item]', g).forEach(function (r) {
        var ok = (!q || r.getAttribute('data-zoektekst').indexOf(q) > -1) &&
          (chip === 'alles' || chip === g.getAttribute('data-groep') || (chip === 'vega' && r.getAttribute('data-zoektekst').indexOf('vegetarisch') > -1));
        r.hidden = !ok; if (ok) gz++;
      });
      g.hidden = gz === 0; zichtbaar += gz;
    });
    $('[data-zoek-leeg]').hidden = zichtbaar > 0;
  }
  zoek.addEventListener('input', filter);
  $('[data-chips]').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('button', this).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    chip = b.getAttribute('data-chip'); filter();
  });

  /* afhaalmoment */
  var dagenEl = $('[data-bestel-dagen]'), tijdenEl = $('[data-bestel-tijden]'), melding = $('[data-tijd-melding]');
  var vandaag = new Date(), morgen = new Date(); morgen.setDate(morgen.getDate() + 1);
  dagenEl.innerHTML = [[vandaag, 'Vandaag'], [morgen, 'Morgen']].map(function (x) {
    return '<button type="button" aria-pressed="false" data-d="' + iso(x[0]) + '">' + x[1] + '<small>' + DAGEN[x[0].getDay()] + ' ' + x[0].getDate() + '</small></button>';
  }).join('');
  function kiesDag(datum) {
    keuze.datum = datum; keuze.tijd = null;
    $$('button', dagenEl).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-d') === datum)); });
    var lijst = tijden(datum);
    tijdenEl.innerHTML = lijst.map(function (t, i) { return '<button type="button" data-t="' + t + '" aria-pressed="' + (i === 0) + '">' + t + '</button>'; }).join('');
    keuze.tijd = lijst[0] || null;
    melding.textContent = lijst.length ? 'Je bestelling staat om ' + keuze.tijd + ' klaar.' : 'Vandaag kun je niet meer bestellen. Kies morgen.';
  }
  dagenEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) kiesDag(b.getAttribute('data-d')); });
  tijdenEl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('button', tijdenEl).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    keuze.tijd = b.getAttribute('data-t'); melding.textContent = 'Je bestelling staat om ' + keuze.tijd + ' klaar.';
  });
  kiesDag(tijden(iso(vandaag)).length ? iso(vandaag) : iso(morgen));

  /* licht account op dit toestel */
  var form = $('[data-bestelform]');
  var onthoud = document.createElement('label');
  onthoud.className = 'vink';
  onthoud.innerHTML = '<input type="checkbox" data-onthoud checked> <span>Onthoud mijn gegevens en deze bestelling op dit toestel, voor de volgende keer</span>';
  form.insertBefore(onthoud, $('[data-bestel-fout]'));
  function tekenAccount() {
    var acc = lees('vh-account', null), el = $('[data-account]');
    if (!acc) { el.hidden = true; return; }
    el.hidden = false;
    var vorige = (acc.laatste || []).filter(function (r) { return ITEMS[r.id] && ITEMS[r.id].prijs != null; });
    el.innerHTML = '<span>Welkom terug, <b>' + esc(acc.naam) + '</b>.</span>' +
      (vorige.length ? '<span>Vorige keer: ' + vorige.map(function (r) { return r.aantal + '× ' + esc(ITEMS[r.id].naam); }).join(', ') + '</span><button class="knop knop-geel" type="button" data-opnieuw>' + ico('i-tas') + ' Bestel opnieuw</button>' : '') +
      '<button class="lijnknop" type="button" data-wis>Wis mijn gegevens van dit toestel</button>';
    var op = $('[data-opnieuw]', el);
    if (op) op.addEventListener('click', function () { vorige.forEach(function (r) { mand[r.id] = (mand[r.id] || 0) + r.aantal; }); wijzig(); });
    $('[data-wis]', el).addEventListener('click', function () { localStorage.removeItem('vh-account'); form.naam.value = ''; form.telefoon.value = ''; tekenAccount(); });
    if (!form.naam.value) form.naam.value = acc.naam || '';
    if (!form.telefoon.value) form.telefoon.value = acc.telefoon || '';
  }
  tekenAccount();

  /* plaatsen */
  var fout = $('[data-bestel-fout]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var naam = form.naam.value.trim(), tel = form.telefoon.value.trim(), opm = form.opmerking.value.trim();
    if (!aantal()) { fout.textContent = 'Je mandje is nog leeg.'; return; }
    if (!keuze.tijd) { fout.textContent = 'Kies een afhaaltijd.'; return; }
    if (!naam || !tel) { fout.textContent = 'Vul je naam en telefoonnummer in.'; return; }
    fout.textContent = '';
    var regels = Object.keys(mand).map(function (id) { return { id: id, naam: ITEMS[id].naam, prijs: ITEMS[id].prijs, aantal: mand[id] }; });
    var data = { naam: naam, telefoon: tel, opmerking: opm, datum: keuze.datum, tijd: keuze.tijd, afhaaltijd: keuze.datum + ' ' + keuze.tijd, regels: regels, totaal: Math.round(totaal() * 100) / 100, soort: 'afhalen', betalen: 'bij afhalen' };
    var knop = $('[data-plaats]'); knop.disabled = true;
    fetch(API + 'bestelling', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        knop.disabled = false;
        if (!r.ok) throw new Error(r.fout || 'fout');
        if ($('[data-onthoud]').checked) bewaar('vh-account', { naam: naam, telefoon: tel, laatste: regels.map(function (x) { return { id: x.id, aantal: x.aantal }; }) });
        bon(r.id, data);
        mand = {}; wijzig();
      })
      .catch(function () { knop.disabled = false; fout.textContent = 'Bestellen lukte niet. Probeer het opnieuw of stuur ons een WhatsApp op 06 3041 1118.'; });
  });

  function bon(nummer, d) {
    var dt = new Date(d.datum + 'T12:00:00');
    var start = d.datum.replace(/-/g, '') + 'T' + d.tijd.replace(':', '') + '00';
    var e = new Date(d.datum + 'T' + d.tijd + ':00'); e.setMinutes(e.getMinutes() + 15);
    var eind = iso(e).replace(/-/g, '') + 'T' + pad2(e.getHours()) + pad2(e.getMinutes()) + '00';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mettafel//Villa Habesha//NL', 'BEGIN:VEVENT', 'UID:' + nummer + '@villahabesha.nl',
      'DTSTART;TZID=Europe/Amsterdam:' + start, 'DTEND;TZID=Europe/Amsterdam:' + eind, 'SUMMARY:Bestelling ophalen bij Villa Habesha (' + nummer + ')',
      'LOCATION:Orthenstraat 34-36\\, 5211 SX \'s-Hertogenbosch', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var el = $('[data-bon]');
    el.innerHTML = '<div class="rw-klaar"><span class="vinkrond">' + ico('i-vink') + '</span><h3>Bedankt, ' + esc(d.naam.split(' ')[0]) + '!</h3>' +
      '<p class="nummer">Bestelnummer ' + esc(nummer) + '</p>' +
      '<p>Je bestelling staat <b>' + DAGEN[dt.getDay()] + ' om ' + d.tijd + '</b> voor je klaar aan de Orthenstraat 34-36. Je betaalt bij het afhalen.</p></div>' +
      '<div class="bon-regels">' + d.regels.map(function (r) { return '<div><span>' + r.aantal + '× ' + esc(r.naam) + '</span><span>' + euro(r.prijs * r.aantal) + '</span></div>'; }).join('') +
      '<div><b>Totaal</b><b>' + euro(d.totaal) + '</b></div></div>' +
      '<a class="knop knop-geel" href="data:text/calendar;charset=utf-8,' + encodeURIComponent(ics) + '" download="afhalen-villa-habesha.ics">' + ico('i-kalender') + ' Zet in je agenda</a>' +
      '<a class="knop knop-rand" href="https://www.google.com/maps/dir/?api=1&destination=Restaurant+Villa+Habesha&destination_place_id=ChIJG3od2uPvxkcRZEOvyOTg054" target="_blank" rel="noopener">' + ico('i-pin') + ' Plan je route</a>' +
      '<button class="lijnknop" type="button" data-nieuw style="color:var(--merk);text-decoration:underline;min-height:40px">Nog een bestelling plaatsen</button>';
    form.hidden = true; $('[data-mandje-regels]').hidden = true; $('.mandje-totaal').hidden = true; $('[data-account]').hidden = true; el.hidden = false;
    $('#mandje').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('[data-nieuw]', el).addEventListener('click', function () {
      el.hidden = true; form.hidden = false; $('[data-mandje-regels]').hidden = false; $('.mandje-totaal').hidden = false; form.opmerking.value = ''; tekenAccount(); kiesDag(keuze.datum);
    });
  }

  /* de mobiele mandjesbalk verdwijnt zodra het mandje zelf in beeld is */
  var mandInBeeld = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { mandInBeeld = e[0].isIntersecting; document.documentElement.classList.toggle('mand-in-beeld', mandInBeeld); }).observe($('#mandje'));

  wijzig();
})();
