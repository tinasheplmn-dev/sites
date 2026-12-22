/* Heren Kapsalon Alanya: live open-status, chatwidget, menu en de reserveringsmodule.
   Alles fail-open: zonder JavaScript staan openingstijden, telefoon en WhatsApp gewoon op de pagina. */
(function () {
  'use strict';

  // Openingstijden volgens het Google-profiel (22 december 2026). [open, dicht] in hele uren; null = gesloten.
  var UREN = { 0: null, 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 21], 6: [9, 19] };
  // Feestdagen: tijden onbekend, dus niet reserveerbaar en in de status een belverzoek.
  var FEEST = ['2026-12-25', '2026-12-26', '2027-01-01', '2027-03-29', '2027-04-27', '2027-05-06', '2027-05-17', '2027-12-25', '2027-12-26'];
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var KORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var WA = 'https://wa.me/31610320540?text=';
  var ROUTE = 'https://www.google.com/maps/dir/?api=1&destination=Heren+Kapsalon+Alanya&destination_place_id=ChIJF94fx4DuxkcRK81sjVOs4bs';
  var SLEUTEL = 'alanya-afspraak';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function uur(h, m) { return pad(h) + '.' + pad(m || 0); }
  function isFeest(d) { return FEEST.indexOf(iso(d)) !== -1; }
  function datumZin(d) { return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]; }
  function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function zet(sel, tekst) { qsa(sel).forEach(function (el) { el.textContent = tekst; }); }

  /* ---------- live open-status ---------- */
  function volgendeOpen(nu) {
    for (var i = 1; i < 10; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      if (UREN[d.getDay()] && !isFeest(d)) return { d: d, i: i };
    }
    return null;
  }
  function status() {
    var nu = new Date();
    var u = UREN[nu.getDay()];
    var t = nu.getHours() + nu.getMinutes() / 60;
    var open = false, kort, lang, chip, chat;
    if (isFeest(nu)) {
      kort = 'Feestdag: bel even of we open zijn';
      lang = kort;
      chip = kort;
      chat = 'Feestdag, app of bel even';
    } else if (u && t >= u[0] && t < u[1]) {
      open = true;
      kort = 'Nu open tot ' + uur(u[1]);
      lang = 'Nu open tot ' + uur(u[1]) + ', loop gerust binnen';
      chip = lang;
      chat = 'Nu open tot ' + uur(u[1]);
    } else if (u && t < u[0]) {
      kort = 'Vandaag open vanaf ' + uur(u[0]);
      lang = 'Nog dicht, vandaag open van ' + uur(u[0]) + ' tot ' + uur(u[1]);
      chip = kort + ', reserveer alvast';
      chat = 'Vandaag open vanaf ' + uur(u[0]);
    } else {
      var v = volgendeOpen(nu);
      var wanneer = v ? (v.i === 1 ? 'morgen' : DAGEN[v.d.getDay()]) : 'binnenkort';
      var vanaf = v ? uur(UREN[v.d.getDay()][0]) : '';
      kort = 'Gesloten, ' + wanneer + ' open vanaf ' + vanaf;
      lang = 'Nu gesloten. ' + wanneer.charAt(0).toUpperCase() + wanneer.slice(1) + ' zijn we er weer vanaf ' + vanaf;
      chip = kort;
      chat = 'Gesloten, app gerust';
    }
    zet('[data-status-kort]', kort);
    zet('[data-status-lang]', lang);
    zet('[data-status-chip]', chip);
    zet('[data-status-chat]', chat);
    qsa('[data-stip]').forEach(function (s) { s.classList.toggle('dicht', !open); });
    qsa('[data-status]').forEach(function (s) { s.classList.toggle('dicht', !open); });
    qsa('[data-uren] li').forEach(function (li) { li.classList.toggle('vandaag', +li.getAttribute('data-dag') === nu.getDay()); });
  }
  status();
  setInterval(status, 60000);

  /* ---------- chatwidget ---------- */
  var chat = document.querySelector('[data-chat]');
  if (chat) {
    var chatKnop = chat.querySelector('[data-chatknop]');
    var kaart = chat.querySelector('.chat-kaart');
    var zetChat = function (open) {
      kaart.hidden = !open;
      chat.classList.toggle('open', open);
      chatKnop.setAttribute('aria-expanded', String(open));
      chatKnop.setAttribute('aria-label', open ? 'Chat sluiten' : 'Chat openen');
    };
    chatKnop.addEventListener('click', function () { zetChat(kaart.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kaart.hidden) { zetChat(false); chatKnop.focus(); } });
    document.addEventListener('click', function (e) { if (!kaart.hidden && !chat.contains(e.target)) zetChat(false); });
  }

  /* ---------- menu sluiten ---------- */
  var menuSluit = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (menuSluit && menuKnop) menuSluit.addEventListener('click', function () { menuKnop.click(); menuKnop.focus(); });

  /* ---------- reserveringsmodule ---------- */
  var res = document.querySelector('[data-res]');
  if (!res) return;

  var BEH = {
    knippen: { naam: 'Knippen', min: 30 },
    'knippen-baard': { naam: 'Knippen en baard', min: 60 },
    baard: { naam: 'Baard en contouren', min: 30 },
    scheren: { naam: 'Scheren met het mes', min: 30 },
    kind: { naam: 'Kinderen knippen', min: 30 },
    samen: { naam: "Met z'n tweeën knippen", min: 60 }
  };
  var staat = { beh: 'knippen', dag: null, tijd: null };
  var stappen = qsa('[data-stap]', res);
  var klaar = res.querySelector('[data-klaar]');
  var dagenEl = res.querySelector('[data-dagen]');
  var tijdenEl = res.querySelector('[data-tijden]');
  var fout2 = res.querySelector('[data-fout2]');

  function opgeslagen() {
    try {
      var a = JSON.parse(localStorage.getItem(SLEUTEL) || 'null');
      if (a && new Date(a.start) > new Date()) return a;
    } catch (e) { /* geen opslag beschikbaar */ }
    return null;
  }
  function toonMijn() {
    var a = opgeslagen();
    qsa('[data-mijn]').forEach(function (el) { el.hidden = !a; });
  }

  function momenten(d, nu) {
    var u = UREN[d.getDay()];
    if (!u || isFeest(d)) return [];
    var lijst = [];
    var grens = new Date(nu.getTime() + 60 * 60000);
    for (var m = u[0] * 60; m <= u[1] * 60 - 30; m += 30) {
      var t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60);
      if (t >= grens) lijst.push(t);
    }
    return lijst;
  }
  function dagLijst() {
    var nu = new Date();
    var lijst = [];
    for (var i = 0; i < 21 && lijst.length < 12; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      if (momenten(d, nu).length) lijst.push(d);
    }
    return lijst;
  }

  function tekenDagen() {
    var lijst = dagLijst();
    var vandaag = iso(new Date());
    var morgen = iso(new Date(Date.now() + 864e5));
    if (!staat.dag || !lijst.some(function (d) { return iso(d) === staat.dag; })) staat.dag = lijst.length ? iso(lijst[0]) : null;
    dagenEl.innerHTML = '';
    lijst.forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dag';
      var label = iso(d) === vandaag ? 'vandaag' : iso(d) === morgen ? 'morgen' : KORT[d.getDay()];
      b.innerHTML = '<span>' + label + '</span><b>' + d.getDate() + '</b><small>' + MAANDEN[d.getMonth()].slice(0, 3) + '</small>';
      b.setAttribute('aria-label', datumZin(d));
      b.setAttribute('aria-pressed', String(iso(d) === staat.dag));
      b.addEventListener('click', function () {
        staat.dag = iso(d);
        staat.tijd = null;
        qsa('.dag', dagenEl).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        tekenTijden();
      });
      dagenEl.appendChild(b);
    });
    tekenTijden();
  }

  function tekenTijden() {
    tijdenEl.innerHTML = '';
    fout2.hidden = true;
    if (!staat.dag) { tijdenEl.innerHTML = '<p class="leeg-melding">Er zijn de komende tijd geen vrije momenten. Bel of app de zaak.</p>'; return; }
    var p = staat.dag.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var groepen = [['Ochtend', 0, 12], ['Middag', 12, 17], ['Avond', 17, 24]];
    var lijst = momenten(d, new Date());
    groepen.forEach(function (g) {
      var deel = lijst.filter(function (t) { return t.getHours() >= g[1] && t.getHours() < g[2]; });
      if (!deel.length) return;
      var blok = document.createElement('div');
      blok.className = 'dagdeel';
      blok.innerHTML = '<h4>' + g[0] + '</h4>';
      var raster = document.createElement('div');
      raster.className = 'tijden';
      deel.forEach(function (t) {
        var knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'tijd';
        var tekst = uur(t.getHours(), t.getMinutes());
        knop.textContent = tekst;
        knop.setAttribute('aria-pressed', String(staat.tijd === tekst));
        knop.addEventListener('click', function () {
          staat.tijd = tekst;
          qsa('.tijd', tijdenEl).forEach(function (x) { x.setAttribute('aria-pressed', String(x === knop)); });
          fout2.hidden = true;
        });
        raster.appendChild(knop);
      });
      blok.appendChild(raster);
      tijdenEl.appendChild(blok);
    });
  }

  function startDatum() {
    var p = staat.dag.split('-');
    var t = staat.tijd.split('.');
    return new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
  }

  function naarStap(n, focus) {
    stappen.forEach(function (s) { s.hidden = +s.getAttribute('data-stap') !== n; });
    klaar.hidden = true;
    qsa('[data-stapkop]', res).forEach(function (li) {
      var k = +li.getAttribute('data-stapkop');
      li.classList.toggle('actief', k === n);
      li.classList.toggle('klaar', k < n);
    });
    if (n === 2) tekenDagen();
    if (n === 3) tekenOverzicht();
    if (focus !== false) {
      var h = res.querySelector('[data-stap="' + n + '"] h3');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      var top = res.getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * .6) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function tekenOverzicht() {
    var d = startDatum();
    res.querySelector('[data-overzicht]').innerHTML =
      '<dt>Behandeling</dt><dd>' + BEH[staat.beh].naam + '</dd>' +
      '<dt>Wanneer</dt><dd>' + datumZin(d) + ', ' + staat.tijd + '</dd>' +
      '<dt>Waar</dt><dd>Oude Vlijmenseweg 84-J</dd>';
  }

  qsa('input[name="beh"]', res).forEach(function (r) {
    r.addEventListener('change', function () { staat.beh = r.value; });
  });

  qsa('[data-naar]', res).forEach(function (b) {
    b.addEventListener('click', function () {
      var n = +b.getAttribute('data-naar');
      if (n === 3 && !staat.tijd) {
        fout2.textContent = 'Kies eerst een tijd.';
        fout2.hidden = false;
        return;
      }
      naarStap(n);
    });
  });

  // "Reserveer" bij een behandeling of de kids-kaart: kies die behandeling alvast
  qsa('[data-kies]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.getAttribute('data-kies');
      var r = res.querySelector('input[name="beh"][value="' + v + '"]');
      if (r) { r.checked = true; staat.beh = v; }
      if (!opgeslagen()) naarStap(1, false);
    });
  });

  function veldFout(naam, fout) {
    var el = res.querySelector('[data-fout="' + naam + '"]');
    el.hidden = !fout;
    el.parentNode.classList.toggle('fout', fout);
  }

  res.querySelector('[data-bevestig]').addEventListener('click', function () {
    var naam = res.querySelector('#r-naam').value.trim();
    var tel = res.querySelector('#r-tel').value.trim();
    var cijfers = tel.replace(/[^0-9]/g, '');
    var naamFout = naam.length < 2;
    var telFout = cijfers.length < 10 || cijfers.length > 13;
    veldFout('naam', naamFout);
    veldFout('tel', telFout);
    if (naamFout) { res.querySelector('#r-naam').focus(); return; }
    if (telFout) { res.querySelector('#r-tel').focus(); return; }
    var afspraak = {
      beh: staat.beh, start: startDatum().toISOString(), naam: naam, tel: tel,
      noot: res.querySelector('#r-noot').value.trim()
    };
    try { localStorage.setItem(SLEUTEL, JSON.stringify(afspraak)); } catch (e) { /* dan alleen deze sessie */ }
    toonKlaar(afspraak, true);
  });

  function waTekst(a) {
    var d = new Date(a.start);
    var t = 'Hoi, ik wil graag reserveren bij Alanya.\n' +
      BEH[a.beh].naam + ' op ' + datumZin(d) + ' om ' + uur(d.getHours(), d.getMinutes()) + '.\n' +
      'Naam: ' + a.naam + '\nTelefoon: ' + a.tel;
    if (a.noot) t += '\nOpmerking: ' + a.noot;
    return WA + encodeURIComponent(t);
  }
  function icsLink(a) {
    var s = new Date(a.start);
    var e = new Date(s.getTime() + BEH[a.beh].min * 60000);
    var f = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var regels = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Heren Kapsalon Alanya//NL', 'BEGIN:VEVENT',
      'UID:' + f(s) + '@alanya', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(s), 'DTEND:' + f(e),
      'SUMMARY:' + BEH[a.beh].naam + ' bij Heren Kapsalon Alanya',
      'LOCATION:Oude Vlijmenseweg 84-J\\, 5223 GP \'s-Hertogenbosch',
      'DESCRIPTION:Iets veranderd? Bel of app 06 10320540.',
      'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Over een uur naar de kapper', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'];
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(regels.join('\r\n'));
  }

  function toonKlaar(a, nieuw) {
    var d = new Date(a.start);
    stappen.forEach(function (s) { s.hidden = true; });
    qsa('[data-stapkop]', res).forEach(function (li) { li.classList.remove('actief'); li.classList.add('klaar'); });
    var tijd = uur(d.getHours(), d.getMinutes());
    klaar.innerHTML =
      '<div class="ticket"><div class="ticket-datum"><span>' + KORT[d.getDay()] + '</span><b>' + d.getDate() + '</b><span>' + MAANDEN[d.getMonth()].slice(0, 3) + '</span></div>' +
      '<div><h4>' + (nieuw ? 'Je tijd is gekozen' : 'Je afspraak staat genoteerd') + '</h4><p>' + BEH[a.beh].naam + ', ' + datumZin(d) + ' om ' + tijd + '<br>Op naam van ' + escapeHtml(a.naam) + '</p></div></div>' +
      '<p class="klaar-stap"><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#whatsapp"/></svg><span><b>Nog één stap:</b> stuur je reservering via WhatsApp naar de zaak. De kapper bevestigt hem daar.</span></p>' +
      '<div class="klaar-knoppen">' +
      '<a class="knop knop-wa" href="' + waTekst(a) + '" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#whatsapp"/></svg>Stuur naar de zaak</a>' +
      '<a class="knop knop-rand" href="' + icsLink(a) + '" download="alanya-afspraak.ics"><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#download"/></svg>In je agenda</a>' +
      '<a class="knop knop-rand" href="' + ROUTE + '" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#route"/></svg>Route</a>' +
      '</div>' +
      '<div class="res-acties"><button class="terug" type="button" data-verplaats><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#verplaats"/></svg>Andere tijd kiezen</button>' +
      '<button class="annuleer" type="button" data-annuleer><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#prullenbak"/></svg>Afspraak annuleren</button></div>' +
      '<p class="res-noot" data-annuleer-noot hidden></p>';
    klaar.hidden = false;
    toonMijn();
    if (nieuw) { klaar.focus({ preventScroll: true }); }

    klaar.querySelector('[data-verplaats]').addEventListener('click', function () {
      staat.beh = a.beh;
      var r = res.querySelector('input[name="beh"][value="' + a.beh + '"]');
      if (r) r.checked = true;
      res.querySelector('#r-naam').value = a.naam;
      res.querySelector('#r-tel').value = a.tel;
      res.querySelector('#r-noot').value = a.noot || '';
      staat.dag = iso(d);
      staat.tijd = null;
      naarStap(2);
    });
    var annuleer = klaar.querySelector('[data-annuleer]');
    annuleer.addEventListener('click', function () {
      if (!annuleer.dataset.zeker) {
        annuleer.dataset.zeker = '1';
        annuleer.lastChild.textContent = 'Klik nog een keer om te annuleren';
        return;
      }
      try { localStorage.removeItem(SLEUTEL); } catch (e) { /* niets op te ruimen */ }
      toonMijn();
      var noot = 'Hoi, ik kan helaas niet op ' + datumZin(d) + ' om ' + tijd + '. Mijn naam is ' + a.naam + '.';
      klaar.innerHTML = '<div class="klaar-stap"><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#vink"/></svg><span>Je afspraak is uit deze pagina gehaald. Had je hem al naar de zaak gestuurd? Laat dan even weten dat je niet komt.</span></div>' +
        '<div class="klaar-knoppen"><a class="knop knop-wa" href="' + WA + encodeURIComponent(noot) + '" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#whatsapp"/></svg>Laat het de zaak weten</a>' +
        '<button class="knop knop-rand" type="button" data-opnieuw><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg?v=2#kalender"/></svg>Nieuwe tijd kiezen</button></div>';
      klaar.querySelector('[data-opnieuw]').addEventListener('click', function () { naarStap(1); });
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  // Terugkerende bezoeker met een afspraak in de toekomst: toon die meteen
  var bestaand = opgeslagen();
  if (bestaand) toonKlaar(bestaand, false);
  toonMijn();
})();
