/* Villa Habesha: chatpaneel rechtsonder en de reserveerflow (powered by Mettafel).
   De flow staat in het paneel en, op reserveren.html, ook vast op de pagina. */
(function () {
  'use strict';
  var EN = document.documentElement.lang === 'en';
  var API = window.VH_API || 'api/';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var T = EN ? {
    personen: 'How many people?', groot: 'Coming with 9 or more? <a class="lijn" href="../contact.html#aanvraag">Send us a message</a>.',
    wanneer: 'Which day?', tijd: 'What time?', vandaag: 'Today', morgen: 'Tomorrow', ander: 'Other', anderSub: 'date',
    vrij: 'free', bijna: 'almost full', vol: 'full', geenTijd: 'No more times available today. Pick another day.',
    laden: 'Checking availability...', wacht: 'Is your time full? Tick the box and we will put you on the waiting list and call you when a table frees up.',
    wachtVink: 'Put me on the waiting list', gegevens: 'Your details', naam: 'Your name', tel: 'Phone number', mail: 'Email', nietVerplicht: '(optional)',
    opm: 'Note', opmPh: 'For example: vegetarian, allergy, high tea', knop: 'Book this table', bezig: 'One moment...',
    kiesTijd: 'Choose a time first.', vulIn: 'Fill in your name and phone number.', mislukt: 'Booking did not go through. Please try again or email info@villahabesha.nl.',
    klaar: 'Your table is booked!', klaarWacht: 'You are on the waiting list', klaarTekst: 'We look forward to seeing you. Want to change something? Send us a WhatsApp.',
    klaarWachtTekst: 'As soon as a table frees up, we will call you on ', agenda: 'Add to calendar', nieuw: 'New booking', nummer: 'Booking number', pers: 'people', per1: 'person',
    hightea: 'Habesha High Tea', dagen: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], maanden: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  } : {
    personen: 'Met hoeveel personen?', groot: 'Kom je met 9 of meer? <a class="lijn" href="contact.html#aanvraag">Stuur ons een bericht</a>.',
    wanneer: 'Welke dag?', tijd: 'Hoe laat?', vandaag: 'Vandaag', morgen: 'Morgen', ander: 'Andere', anderSub: 'datum',
    vrij: 'vrij', bijna: 'bijna vol', vol: 'vol', geenTijd: 'Vandaag kun je niet meer reserveren. Kies een andere dag.',
    laden: 'Beschikbaarheid ophalen...', wacht: 'Zit je tijd vol? Vink aan, dan zetten we je op de wachtlijst en bellen we je zodra er een tafel vrijkomt.',
    wachtVink: 'Zet me op de wachtlijst', gegevens: 'Je gegevens', naam: 'Je naam', tel: 'Telefoonnummer', mail: 'E-mail', nietVerplicht: '(niet verplicht)',
    opm: 'Opmerking', opmPh: 'Bijvoorbeeld: vegetarisch, allergie, high tea', knop: 'Reserveer deze tafel', bezig: 'Even geduld...',
    kiesTijd: 'Kies eerst een tijd.', vulIn: 'Vul je naam en telefoonnummer in.', mislukt: 'Reserveren lukte niet. Probeer het opnieuw of mail naar info@villahabesha.nl.',
    klaar: 'Je tafel is gereserveerd!', klaarWacht: 'Je staat op de wachtlijst', klaarTekst: 'We kijken ernaar uit je te ontvangen. Iets wijzigen? Stuur ons een WhatsApp.',
    klaarWachtTekst: 'Zodra er een tafel vrijkomt, bellen we je op ', agenda: 'Zet in je agenda', nieuw: 'Nieuwe reservering', nummer: 'Reserveringsnummer', pers: 'personen', per1: 'persoon',
    hightea: 'Habesha High Tea', dagen: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], maanden: ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
  };
  var ICO = (EN ? '../' : '') + 'assets/iconen.svg#';
  var ico = function (id) { return '<svg class="ico" aria-hidden="true"><use href="' + ICO + id + '"/></svg>'; };
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var highteaGevraagd = /hightea=1/.test(location.search);

  function slots(datum) {
    var d = new Date(datum + 'T12:00:00');
    var weekend = d.getDay() === 0 || d.getDay() === 6;
    var eind = weekend ? 21 * 60 + 30 : 20 * 60 + 30;
    var lijst = [];
    var nu = new Date();
    var grens = datum === iso(nu) ? nu.getHours() * 60 + nu.getMinutes() + 30 : -1;
    for (var m = 16 * 60; m <= eind; m += 30) if (m > grens) lijst.push(pad2(Math.floor(m / 60)) + ':' + pad2(m % 60));
    return lijst;
  }

  function bouw(houder) {
    if (houder.getAttribute('data-gebouwd')) return;
    houder.setAttribute('data-gebouwd', '1');
    var id = 'rw' + Math.random().toString(36).slice(2, 7);
    var staat = { personen: 2, datum: iso(new Date()), tijd: null, cap: 20, bezet: {} };
    var dagen = [0, 1, 2].map(function (i) { var d = new Date(); d.setDate(d.getDate() + i); return d; });
    houder.innerHTML =
      '<form class="rw" novalidate>' +
      '<div class="rw-stap"><b>' + ico('i-personen') + T.personen + '</b><div class="rw-personen" data-personen>' +
      [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<button type="button" aria-pressed="' + (n === 2) + '" data-p="' + n + '">' + n + '</button>'; }).join('') +
      '</div><p class="rw-melding">' + T.groot + '</p></div>' +
      '<div class="rw-stap"><b>' + ico('i-kalender') + T.wanneer + '</b><div class="rw-dagen" data-dagen>' +
      dagen.map(function (d, i) {
        var label = i === 0 ? T.vandaag : i === 1 ? T.morgen : T.dagen[d.getDay()];
        return '<button type="button" aria-pressed="' + (i === 0) + '" data-d="' + iso(d) + '">' + label + '<small>' + d.getDate() + ' ' + T.maanden[d.getMonth()] + '</small></button>';
      }).join('') +
      '<button type="button" aria-pressed="false" data-ander>' + T.ander + '<small>' + T.anderSub + '</small></button></div>' +
      '<div class="veld" data-ander-veld hidden><label for="' + id + '-datum">' + T.wanneer + '</label><input id="' + id + '-datum" type="date" min="' + iso(new Date()) + '"></div></div>' +
      '<div class="rw-stap"><b>' + ico('i-klok') + T.tijd + '</b><div class="rw-tijden" data-tijden aria-live="polite"></div><p class="rw-melding" data-tijd-info></p>' +
      '<div class="rw-wacht" data-wacht hidden><span>' + T.wacht + '</span><label class="vink"><input type="checkbox" data-wachtlijst> <span>' + T.wachtVink + '</span></label></div></div>' +
      '<div class="rw-stap"><b>' + ico('i-pen') + T.gegevens + '</b>' +
      '<div class="veld"><label for="' + id + '-naam">' + T.naam + '</label><input id="' + id + '-naam" name="naam" autocomplete="name" required></div>' +
      '<div class="veld"><label for="' + id + '-tel">' + T.tel + '</label><input id="' + id + '-tel" name="telefoon" type="tel" autocomplete="tel" required></div>' +
      '<div class="veld"><label for="' + id + '-mail">' + T.mail + ' <small>' + T.nietVerplicht + '</small></label><input id="' + id + '-mail" name="email" type="email" autocomplete="email"></div>' +
      '<div class="veld"><label for="' + id + '-opm">' + T.opm + ' <small>' + T.nietVerplicht + '</small></label><textarea id="' + id + '-opm" name="opmerking" placeholder="' + T.opmPh + '">' + (highteaGevraagd ? T.hightea : '') + '</textarea></div></div>' +
      '<p class="fout" data-fout role="alert"></p>' +
      '<button class="knop knop-geel knop-groot" type="submit" data-verstuur>' + ico('i-vink') + ' ' + T.knop + '</button>' +
      '<p class="powered">' + (EN ? 'Confirmed straight away. Powered by' : 'Direct bevestigd. Powered by') + ' <b>Mettafel</b></p>' +
      '</form><div class="rw-klaar" data-klaar hidden></div>';

    var form = $('form', houder), tijdenEl = $('[data-tijden]', houder), info = $('[data-tijd-info]', houder);
    var wachtEl = $('[data-wacht]', houder), wachtVink = $('[data-wachtlijst]', houder), fout = $('[data-fout]', houder);

    function kies(groep, knop) { $$('button', groep).forEach(function (b) { b.setAttribute('aria-pressed', String(b === knop)); }); }

    function tekenTijden() {
      var lijst = slots(staat.datum);
      if (!lijst.length) { tijdenEl.innerHTML = ''; info.textContent = T.geenTijd; wachtEl.hidden = true; return; }
      var ietsVol = false;
      tijdenEl.innerHTML = lijst.map(function (t) {
        var vrij = staat.cap - (staat.bezet[t] || 0);
        var vol = vrij < staat.personen;
        if (vol) ietsVol = true;
        var label = vol ? T.vol : vrij <= 6 ? T.bijna : T.vrij;
        var uit = vol && !wachtVink.checked;
        return '<button type="button" data-t="' + t + '" aria-pressed="' + (staat.tijd === t) + '"' + (uit ? ' disabled' : '') + '>' + t + '<small>' + label + '</small></button>';
      }).join('');
      if (staat.tijd && !lijst.some(function (t) { return t === staat.tijd; })) staat.tijd = null;
      info.textContent = '';
      wachtEl.hidden = !ietsVol;
    }

    function haal() {
      tijdenEl.innerHTML = ''; info.textContent = T.laden;
      fetch(API + 'beschikbaarheid?datum=' + staat.datum)
        .then(function (r) { return r.json(); })
        .then(function (r) { staat.cap = r.capaciteitPerSlot || 20; staat.bezet = r.bezet || {}; tekenTijden(); })
        .catch(function () { staat.bezet = {}; tekenTijden(); });
    }

    $('[data-personen]', houder).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      kies(this, b); staat.personen = +b.getAttribute('data-p'); tekenTijden();
    });
    $('[data-dagen]', houder).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      kies(this, b);
      var veld = $('[data-ander-veld]', houder);
      if (b.hasAttribute('data-ander')) { veld.hidden = false; $('input', veld).focus(); return; }
      veld.hidden = true; staat.datum = b.getAttribute('data-d'); staat.tijd = null; haal();
    });
    $('[data-ander-veld] input', houder).addEventListener('change', function () {
      if (!this.value) return; staat.datum = this.value; staat.tijd = null; haal();
    });
    tijdenEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      kies(tijdenEl, b); staat.tijd = b.getAttribute('data-t'); fout.textContent = '';
    });
    wachtVink.addEventListener('change', tekenTijden);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (!staat.tijd) { fout.textContent = T.kiesTijd; return; }
      if (!data.naam || !data.telefoon) { fout.textContent = T.vulIn; return; }
      fout.textContent = '';
      data.datum = staat.datum; data.tijd = staat.tijd; data.personen = staat.personen; data.wachtlijst = wachtVink.checked; data.taal = EN ? 'en' : 'nl';
      var knop = $('[data-verstuur]', houder); knop.disabled = true; knop.lastChild.textContent = ' ' + T.bezig;
      fetch(API + 'reservering', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (res) {
          knop.disabled = false; knop.lastChild.textContent = ' ' + T.knop;
          if (!res.j.ok) { fout.textContent = res.j.fout || T.mislukt; if (res.j.vol) haal(); return; }
          klaar(res.j, data);
        })
        .catch(function () { knop.disabled = false; knop.lastChild.textContent = ' ' + T.knop; fout.textContent = T.mislukt; });
    });

    function klaar(res, data) {
      var d = new Date(data.datum + 'T12:00:00');
      var wacht = res.status === 'wachtlijst';
      var wanneer = T.dagen[d.getDay()] + ' ' + d.getDate() + ' ' + T.maanden[d.getMonth()] + ', ' + data.tijd;
      var start = data.datum.replace(/-/g, '') + 'T' + data.tijd.replace(':', '') + '00';
      var e = new Date(data.datum + 'T' + data.tijd + ':00'); e.setHours(e.getHours() + 2);
      var eind = iso(e).replace(/-/g, '') + 'T' + pad2(e.getHours()) + pad2(e.getMinutes()) + '00';
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mettafel//Villa Habesha//NL', 'BEGIN:VEVENT', 'UID:' + res.id + '@villahabesha.nl',
        'DTSTART;TZID=Europe/Amsterdam:' + start, 'DTEND;TZID=Europe/Amsterdam:' + eind, 'SUMMARY:Villa Habesha (' + data.personen + ' ' + T.pers + ')',
        'LOCATION:Orthenstraat 34-36\\, 5211 SX \'s-Hertogenbosch', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
      var box = $('[data-klaar]', houder);
      box.innerHTML = '<span class="vinkrond">' + ico('i-vink') + '</span>' +
        '<h3>' + (wacht ? T.klaarWacht : T.klaar) + '</h3>' +
        '<p><b>' + wanneer + '</b> · ' + data.personen + ' ' + (data.personen === 1 ? T.per1 : T.pers) + '</p>' +
        '<p class="nummer">' + T.nummer + ': ' + esc(res.id) + '</p>' +
        '<p>' + (wacht ? T.klaarWachtTekst + esc(data.telefoon) + '.' : T.klaarTekst) + '</p>' +
        (wacht ? '' : '<a class="knop knop-geel" href="' + href + '" download="villa-habesha.ics">' + ico('i-kalender') + ' ' + T.agenda + '</a>') +
        '<button class="terugknop" type="button" data-opnieuw>' + ico('i-plus') + ' ' + T.nieuw + '</button>';
      form.hidden = true; box.hidden = false;
      $('[data-opnieuw]', box).addEventListener('click', function () { form.reset(); staat.tijd = null; wachtVink.checked = false; box.hidden = true; form.hidden = false; haal(); });
    }
    haal();
  }

  /* het paneel */
  var paneel = $('[data-widget]'), zwever = $('[data-widget-open]');
  var start = $('[data-widget-start]'), resDeel = $('[data-widget-res]');
  function toonStart() { if (start) start.hidden = false; if (resDeel) resDeel.hidden = true; }
  function toonRes() {
    if (!resDeel) return;
    start.hidden = true; resDeel.hidden = false;
    bouw($('[data-reserveer-widget]', resDeel));
  }
  function open(metRes) {
    if (!paneel) return;
    paneel.classList.add('open'); zwever.setAttribute('aria-expanded', 'true');
    if (metRes) toonRes(); else toonStart();
    var f = paneel.querySelector('button, a'); if (f && !metRes) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function sluit() { if (!paneel) return; paneel.classList.remove('open'); zwever.setAttribute('aria-expanded', 'false'); }
  if (zwever) zwever.addEventListener('click', function () { paneel.classList.contains('open') ? sluit() : open(false); });
  $$('[data-widget-sluit]').forEach(function (b) { b.addEventListener('click', sluit); });
  $$('[data-widget-reserveer]').forEach(function (b) { b.addEventListener('click', toonRes); });
  $$('[data-widget-terug]').forEach(function (b) { b.addEventListener('click', toonStart); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sluit(); });

  var vast = $('[data-reserveer-widget][data-vast]');
  if (vast) bouw(vast);
  $$('[data-reserveer-open]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (a.hasAttribute('data-hightea')) highteaGevraagd = true;
      if (vast) { vast.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      open(true);
      var opm = paneel && $('textarea[name=opmerking]', paneel);
      if (opm && a.hasAttribute('data-hightea') && !opm.value) opm.value = T.hightea;
    });
  });
})();
