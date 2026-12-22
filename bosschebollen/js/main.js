/* Banketbakkerij Jan de Groot: openstatus, bestelhulp voor bollen, groepsreservering lunchroom,
   zoeken in het assortiment en een chat met snelle antwoorden.
   Alles is fail-open: zonder dit script werkt elke knop als gewone link. */
(function () {
  'use strict';
  var EN = document.documentElement.lang === 'en';
  var pre = document.body.getAttribute('data-pad') || '';
  var T = function (nl, en) { return EN ? en : nl; };
  var euro = function (n) { return '€' + (EN ? n.toFixed(2) : n.toFixed(2).replace('.', ',')); };
  var TEL = '+31736133830';
  var TELTXT = T('073 613 38 30', '+31 73 613 38 30');
  var MAIL = 'winkel@bosschebollen.nl';
  var DAG = 864e5;
  var DAGEN = T(['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  var DAGEN_LANG = T(['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'], ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
  var MAANDEN = T(['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'], ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);

  /* ---------- Tijd in Den Bosch ---------- */
  function nuNL() {
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    var p = {};
    f.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
    return { datum: d, dag: d.getUTCDay(), min: (+p.hour) * 60 + (+p.minute) };
  }
  var NU = nuNL();

  /* ---------- Feestdagen: dan zijn we dicht ---------- */
  function pasen(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      maand = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(j, maand - 1, dag);
  }
  function feestdag(d) {
    var j = d.getUTCFullYear(), m = d.getUTCMonth() + 1, n = d.getUTCDate();
    if (m === 1 && n === 1) return T('Nieuwjaarsdag', "New Year's Day");
    if (m === 12 && (n === 25 || n === 26)) return T('Kerst', 'Christmas');
    var kd = new Date(Date.UTC(j, 3, 27)).getUTCDay() === 0 ? 26 : 27;
    if (m === 4 && n === kd) return T('Koningsdag', "King's Day");
    if (m === 5 && n === 5 && j % 5 === 0) return T('Bevrijdingsdag', 'Liberation Day');
    var v = Math.round((d.getTime() - pasen(j)) / DAG);
    if (v === 0 || v === 1) return T('Pasen', 'Easter');
    if (v === 39) return T('Hemelvaartsdag', 'Ascension Day');
    if (v === 49 || v === 50) return T('Pinksteren', 'Whitsun');
    return null;
  }
  /* openingstijden in minuten: di, wo, vr 8-18, do 8-21, za 8-17; zo en ma dicht */
  var UREN = { 2: [480, 1080], 3: [480, 1080], 4: [480, 1260], 5: [480, 1080], 6: [480, 1020] };
  function open(d) { return !!UREN[d.getUTCDay()] && !feestdag(d); }
  function tijd(min) { var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + (EN ? ':' : '.') + (m < 10 ? '0' : '') + m; }
  function volgendeOpen(van) {
    for (var i = 1; i < 14; i++) { var d = new Date(van.getTime() + i * DAG); if (open(d)) return { d: d, i: i }; }
    return null;
  }

  /* ---------- Openstatus ---------- */
  function status() {
    var vandaag = NU.datum, u = UREN[NU.dag], f = feestdag(vandaag);
    if (u && !f && NU.min >= u[0] && NU.min < u[1]) {
      var lr = u[1] - 30;
      return { open: true, tekst: NU.min < lr ? T('Nu open tot ' + tijd(u[1]) + ', lunchroom tot ' + tijd(lr), 'Open now until ' + tijd(u[1]) + ', lunchroom until ' + tijd(lr)) : T('Nu open tot ' + tijd(u[1]), 'Open now until ' + tijd(u[1])) };
    }
    if (u && !f && NU.min < u[0]) return { open: false, tekst: T('Vandaag open vanaf 08.00', 'Open today from 08:00') };
    var v = volgendeOpen(vandaag);
    if (!v) return { open: false, tekst: T('Bel ' + TELTXT + ' voor de openingstijden', 'Call ' + TELTXT + ' for opening hours') };
    var wanneer = v.i === 1 ? T('morgen', 'tomorrow') : DAGEN_LANG[v.d.getUTCDay()];
    return { open: false, tekst: T('Gesloten, ' + wanneer + ' weer open vanaf 08.00', 'Closed, open ' + wanneer + ' from 08:00') };
  }
  var st = status();
  document.querySelectorAll('[data-status]').forEach(function (el) {
    var stip = el.querySelector('.stip'), tekst = el.querySelector('[data-status-tekst]');
    if (stip) stip.classList.toggle('dicht', !st.open);
    if (tekst) tekst.textContent = st.tekst;
    el.hidden = false;
  });
  document.querySelectorAll('[data-dagen]').forEach(function (rij) {
    if (rij.getAttribute('data-dagen').split(',').indexOf(String(NU.dag)) !== -1) rij.classList.add('vandaag');
  });

  function datumTekst(d, kort) {
    return (kort ? DAGEN[d.getUTCDay()] : DAGEN_LANG[d.getUTCDay()]) + ' ' + d.getUTCDate() + ' ' + MAANDEN[d.getUTCMonth()];
  }
  function openDagen(aantal, vanafMorgen) {
    var lijst = [];
    for (var i = vanafMorgen ? 1 : 0; lijst.length < aantal && i < 90; i++) {
      var d = new Date(NU.datum.getTime() + i * DAG);
      if (open(d)) lijst.push({ d: d, i: i });
    }
    return lijst;
  }
  /* aantal openingsdagen tussen vandaag (niet meegeteld) en de afhaaldag (wel meegeteld) */
  function werkdagenTot(d) {
    var n = 0;
    for (var t = NU.datum.getTime() + DAG; t <= d.getTime(); t += DAG) { if (open(new Date(t))) n++; }
    return n;
  }

  /* ---------- Bestelhulp voor bollen ---------- */
  var hulp = document.querySelector('[data-bestel]');
  if (hulp) {
    var ITEMS = {
      normaal: { naam: T('Bossche bol', 'Bossche bol'), prijs: 3.2, bol: 1 },
      mini: { naam: T('Mini Bossche bol', 'Mini Bossche bol'), prijs: 2.6, bol: 1 },
      groot: { naam: T('Grote Bossche bol', 'Large Bossche bol'), prijs: 18.5 },
      kado: { naam: T('Grote bol in kadoverpakking', 'Large bol, gift wrapped'), prijs: 20.95 },
      kus: { naam: T('Bossche Kus, 4 stuks (kado)', 'Bossche Kus, box of 4'), prijs: 7.5 },
      likeur: { naam: T('Bosschebol Likorette 50 cl', 'Bosschebol Likorette 50 cl'), prijs: 23.95 }
    };
    var s = { aantal: { normaal: 6, mini: 0, groot: 0, kado: 0, kus: 0, likeur: 0 }, dag: 0, bezorgen: false };
    var dagen = openDagen(12, false);
    if (dagen.length && dagen[0].i === 0 && NU.min >= UREN[NU.dag][1] - 60) dagen.shift();
    var dagBox = hulp.querySelector('[data-b-dagen]');
    dagBox.innerHTML = dagen.map(function (x, idx) {
      var label = x.i === 0 ? T('Vandaag', 'Today') : x.i === 1 ? T('Morgen', 'Tomorrow') : datumTekst(x.d, true);
      return '<button type="button" data-waarde="' + idx + '" aria-pressed="' + (idx === 0) + '">' + label + '</button>';
    }).join('');
    var regels = hulp.querySelector('[data-b-regels]'), totaal = hulp.querySelector('[data-b-totaal]'),
      noten = hulp.querySelector('[data-b-noten]'), mailKnop = hulp.querySelector('[data-b-mail]'), dagLabel = hulp.querySelector('[data-b-daglabel]');
    var ico = function (n) { return '<svg class="ico" aria-hidden="true"><use href="' + pre + 'assets/iconen.svg#' + n + '"/></svg>'; };

    function teken() {
      Object.keys(s.aantal).forEach(function (k) {
        var o = hulp.querySelector('[data-b-aantal="' + k + '"]');
        if (o) o.textContent = s.aantal[k];
      });
      dagBox.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-waarde') === s.dag)); });
      hulp.querySelectorAll('[data-b-wijze] button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-waarde') === 'bezorgen') === s.bezorgen)); });
      var dag = dagen[s.dag] ? dagen[s.dag].d : NU.datum;
      dagLabel.textContent = (s.bezorgen ? T('Bezorgen op ', 'Delivery on ') : T('Ophalen op ', 'Pick-up on ')) + datumTekst(dag);

      var html = '', som = 0, bollen = 0, tekst = [];
      Object.keys(ITEMS).forEach(function (k) {
        var n = s.aantal[k];
        if (!n) return;
        var it = ITEMS[k], bedrag = n * it.prijs;
        som += bedrag;
        if (it.bol) bollen += n;
        html += '<div><span>' + n + ' × ' + it.naam + '</span><span>' + euro(bedrag) + '</span></div>';
        tekst.push(n + ' x ' + it.naam + ' (' + euro(bedrag) + ')');
      });
      if (s.bezorgen && som) { som += 4; html += '<div><span>' + T('Bezorgen in \'s-Hertogenbosch', 'Delivery in \'s-Hertogenbosch') + '</span><span>' + euro(4) + '</span></div>'; tekst.push(T('Bezorgen', 'Delivery') + ' (' + euro(4) + ')'); }
      regels.innerHTML = html || '<p class="bon-leeg">' + T('Kies hiernaast wat je wilt bestellen.', 'Choose what you would like to order.') + '</p>';
      totaal.textContent = euro(som);

      var n = [];
      var minOk = werkdagenTot(dag) >= 2;
      if (s.aantal.mini && !minOk) n.push(['let-op', 'info', T('Mini-bollen bestel je minimaal 2 werkdagen vooraf. Kies een latere dag.', 'Order mini bollen at least 2 working days ahead. Pick a later day.')]);
      if (bollen > 100) n.push(['let-op', 'telefoon', T('Meer dan 100 bollen? Neem dan eerst even contact met ons op.', 'More than 100 bollen? Please contact us first.')]);
      if (s.aantal.normaal && !s.aantal.mini && !s.aantal.groot && !s.aantal.kado && bollen <= 100) n.push(['', 'vink', T('Gewone bollen hoef je niet vooraf te bestellen: we pakken ze voor je in als je komt.', 'Regular bollen need no pre-order: we box them up when you arrive.')]);
      if (dag.getUTCDay() === 6) n.push(['', 'klok', T('Op zaterdag liggen er gegarandeerd bollen tot 16.00 uur. Haal je bestelling voor 16.00 op.', 'On Saturdays bollen are guaranteed until 16:00. Collect your order before 16:00.')]);
      if (s.bezorgen) n.push(['', 'fiets', T('We bezorgen alleen in \'s-Hertogenbosch. Je betaalt met pin bij de bezorger.', 'We deliver in \'s-Hertogenbosch only. Pay by card on delivery.')]);
      else n.push(['', 'pinpas', T('Je betaalt bij het ophalen, alleen met pin.', 'You pay on collection, card only.')]);
      noten.innerHTML = n.map(function (x) { return '<li class="' + x[0] + '">' + ico(x[1]) + '<span>' + x[2] + '</span></li>'; }).join('');

      var onderwerp = T('Bestelling via de website', 'Order via the website');
      var body = T('Hallo,\n\nIk wil graag bestellen:\n', 'Hello,\n\nI would like to order:\n') + tekst.join('\n') + '\n' + T('Totaal: ', 'Total: ') + euro(som) + '\n' +
        (s.bezorgen ? T('Bezorgen op ', 'Delivery on ') : T('Ophalen op ', 'Pick-up on ')) + datumTekst(dag) + '\n\n' +
        T('Naam:\nTelefoon:\n', 'Name:\nPhone:\n') + (s.bezorgen ? T('Bezorgadres:\n', 'Delivery address:\n') : '');
      mailKnop.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(body);
      mailKnop.toggleAttribute('aria-disabled', !som || (s.aantal.mini && !minOk));
    }
    hulp.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.parentNode === dagBox) s.dag = +b.getAttribute('data-waarde');
      else if (b.closest('[data-b-wijze]')) s.bezorgen = b.getAttribute('data-waarde') === 'bezorgen';
      else if (b.hasAttribute('data-b-stap')) {
        var k = b.getAttribute('data-b-item'), max = k === 'normaal' || k === 'mini' ? 200 : 30;
        s.aantal[k] = Math.max(0, Math.min(max, s.aantal[k] + (+b.getAttribute('data-b-stap'))));
      } else return;
      teken();
    });
    mailKnop.addEventListener('click', function (e) { if (mailKnop.hasAttribute('aria-disabled')) e.preventDefault(); });
    teken();
  }

  /* ---------- Groepsreservering: springt naar hun eigen systeem op de gekozen datum ---------- */
  function middernachtAmsterdam(d) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth(), n = d.getUTCDate();
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' });
    for (var off = 1; off <= 2; off++) {
      var t = Date.UTC(y, m, n) - off * 36e5;
      if (f.format(new Date(t)) === '00') return Math.round(t / 1000);
    }
    return Math.round((Date.UTC(y, m, n) - 36e5) / 1000);
  }
  var groep = document.querySelector('[data-groep]');
  if (groep) {
    var dSel = groep.querySelector('[data-g-datum]'), pSel = groep.querySelector('[data-g-personen]'),
      gKnop = groep.querySelector('[data-g-knop]'), melding = groep.querySelector('[data-g-melding]');
    var opties = openDagen(30, true);
    dSel.innerHTML = opties.map(function (x, i) { return '<option value="' + i + '">' + datumTekst(x.d) + '</option>'; }).join('');
    var pers = '';
    for (var p = 6; p <= 20; p++) pers += '<option value="' + p + '">' + p + T(' personen', ' people') + '</option>';
    pSel.innerHTML = pers;
    function zet() {
      var x = opties[+dSel.value];
      if (!x) return;
      gKnop.href = 'https://www.bosschebollen.nl/reserveren/datum.php?d=' + middernachtAmsterdam(x.d);
      melding.textContent = T('Op de volgende pagina zie je welke tijden op ' + datumTekst(x.d) + ' nog vrij zijn voor ' + pSel.value + ' personen.',
        'On the next page you will see which times are still free on ' + datumTekst(x.d) + ' for ' + pSel.value + ' people.');
    }
    dSel.addEventListener('change', zet);
    pSel.addEventListener('change', zet);
    zet();
  }

  /* ---------- Assortiment: filteren en zoeken ---------- */
  var ass = document.querySelector('[data-assortiment]');
  if (ass) {
    var zoek = ass.querySelector('[data-zoek]'), teller = ass.querySelector('[data-zoek-aantal]'), leeg = ass.querySelector('[data-geen]');
    var groepen = Array.prototype.slice.call(ass.querySelectorAll('[data-groep-cat]'));
    var filter = 'alle';
    var norm = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    function pas(vanZoek) {
      var q = norm(zoek.value.trim()), totaal = 0;
      groepen.forEach(function (g) {
        var cat = g.getAttribute('data-groep-cat'), zicht = 0;
        g.querySelectorAll('[data-product]').forEach(function (p) {
          var ok = (!q || norm(p.getAttribute('data-product')).indexOf(q) !== -1);
          p.hidden = !ok;
          if (ok) zicht++;
        });
        var toon = (filter === 'alle' || filter === cat) && zicht > 0;
        g.hidden = !toon;
        if (toon) totaal += zicht;
        if (q && toon) g.open = true;
        else if (!q && vanZoek !== 'zoek' && filter !== 'alle') g.open = filter === cat;
      });
      teller.textContent = totaal + T(totaal === 1 ? ' product' : ' producten', totaal === 1 ? ' product' : ' products');
      leeg.hidden = totaal > 0;
    }
    ass.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-filter');
        ass.querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (filter === 'alle') groepen.forEach(function (g, i) { g.open = i === 0; });
        pas('filter');
      });
    });
    zoek.addEventListener('input', function () { pas('zoek'); });
    pas('start');
  }

  /* ---------- Sluitknop in het mobiele menu ---------- */
  var menuSluit = document.querySelector('[data-menu-sluit]');
  if (menuSluit) menuSluit.addEventListener('click', function () {
    var k = document.querySelector('[data-menuknop]');
    if (k && k.getAttribute('aria-expanded') === 'true') k.click();
  });

  /* ---------- Schuifstroken (reviews op mobiel) ---------- */
  document.querySelectorAll('[data-schuif]').forEach(function (b) {
    b.addEventListener('click', function () {
      var doel = document.getElementById(b.getAttribute('data-doel'));
      if (!doel) return;
      var kind = doel.firstElementChild;
      var stap = kind ? kind.getBoundingClientRect().width + 16 : 300;
      doel.scrollBy({ left: stap * (+b.getAttribute('data-schuif')), behavior: 'smooth' });
    });
  });

  /* ---------- Inklapbare lijsten: eerste open, de rest dicht ---------- */
  document.querySelectorAll('[data-vouwlijst]').forEach(function (lijst) {
    lijst.querySelectorAll(':scope > details').forEach(function (d, i) { d.open = i === 0; });
  });

  /* ---------- Contactformulier: opent je mailprogramma ---------- */
  var form = document.querySelector('[data-mailform]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (form.elements[n] && form.elements[n].value || '').trim(); };
      var body = v('bericht') + '\n\n' + v('naam') + '\n' + v('telefoon') + '\n' + v('email');
      window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(v('onderwerp') || T('Vraag via de website', 'Question via the website')) + '&body=' + encodeURIComponent(body);
      var ok = form.querySelector('[data-bevestiging]');
      if (ok) ok.hidden = false;
    });
  }

  /* ---------- Chat met snelle antwoorden ---------- */
  var chat = document.querySelector('[data-chat]');
  if (chat) {
    var chatKnop = chat.querySelector('[data-chat-knop]'), paneel = chat.querySelector('[data-chat-paneel]'), gesprek = chat.querySelector('[data-chat-gesprek]');
    var tel = '<a href="tel:' + TEL + '">' + TELTXT + '</a>';
    var mail = '<a href="mailto:' + MAIL + '">' + MAIL + '</a>';
    var link = function (href, tekst) { return '<a href="' + (href.charAt(0) === '#' ? '' : pre) + href + '">' + tekst + '</a>'; };
    var A = {
      bol: T('Een Bossche bol kost €3,20, een mini €2,60 en een grote bol (voor maximaal 6 personen) €18,50, als kado verpakt €20,95. Gewone bollen hoef je niet te bestellen. ' + link('bossche-bol.html#bestellen', 'Reken je bestelling uit') + '.',
        'A Bossche bol costs €3.20, a mini €2.60 and a large bol (serves up to 6) €18.50, or €20.95 gift wrapped. Regular bollen need no pre-order. ' + link('#bollen', 'See the three sizes') + '.'),
      bestellen: T('Gewone bollen pakken we in als je komt. Mini-bollen bestel je minimaal 2 werkdagen vooraf, en bij meer dan 100 bollen nemen we graag eerst even contact op. Bestellen kan via ' + tel + ' of ' + mail + '. ' + link('bossche-bol.html#bestellen', 'Naar de bestelhulp') + '.',
        'Regular bollen are boxed when you arrive. Order mini bollen at least 2 working days ahead; for more than 100 bollen, contact us first via ' + tel + ' or ' + mail + '.'),
      open: T('Dinsdag, woensdag en vrijdag 08.00-18.00, donderdag 08.00-21.00 en zaterdag 08.00-17.00. Zondag, maandag en op feestdagen zijn we dicht. De lunchroom sluit een half uur eerder.',
        'Tuesday, Wednesday and Friday 08:00-18:00, Thursday 08:00-21:00 and Saturday 08:00-17:00. Closed on Sundays, Mondays and public holidays. The lunchroom closes half an hour earlier.'),
      plek: T('De rij buiten is meestal voor de afhaal. Brandt er groen licht bij de deur, dan is er plek in de lunchroom. We hebben 100 plaatsen op twee verdiepingen. Met 6 personen of meer kun je ' + link('lunchroom.html#reserveren', 'reserveren') + '.',
        'The queue outside is usually for takeaway. A green light by the door means there is room in the lunchroom, with 100 seats on two floors. Groups of 6 or more can book ahead.'),
      reserveren: T('Reserveren is nodig vanaf 6 personen. Dat kan online of via ' + tel + '. Wil je vandaag nog met meer dan 5 personen komen? Bel dan even. ' + link('lunchroom.html#reserveren', 'Reserveer je tafel') + '.',
        'Booking is for groups of 6 or more, online or via ' + tel + '. Coming today with more than 5 people? Please call. <a href="https://www.bosschebollen.nl/reserveren/" target="_blank" rel="noopener">Book a table</a>.'),
      hightea: T('De high tea (zoet en hartig, met een potje thee) en de lunchproeverij (onbeperkt kleine lunchgerechtjes, 12.30-15.00) reserveer je voor 2 tot 10 personen via ' + tel + ' of ' + mail + '. Niet op zaterdag en niet in de schoolvakanties.',
        'High tea (sweet and savoury with a pot of tea) and the lunch tasting (unlimited small lunch dishes, 12:30-15:00) are for 2 to 10 people, booked via ' + tel + ' or ' + mail + '. Not on Saturdays or during school holidays.'),
      parkeren: T('We zitten aan de Stationsweg 24, twee minuten lopen van Centraal Station. Om de hoek bij de Oranje Nassaulaan 2 zijn een paar plekken om te laden en lossen. Blijf je langer, parkeer dan in de garage onder het station.',
        'We are at Stationsweg 24, two minutes on foot from Central Station. Around the corner at Oranje Nassaulaan 2 there are a few loading spots; for longer stays use the car park under the station.'),
      betalen: T('Bij ons betaal je alleen met pin, contant kan niet meer.', 'We are card only; cash is no longer accepted.'),
      bezorgen: T('We bezorgen in \'s-Hertogenbosch voor €4,00. Je betaalt met pin bij de bezorger. Bestellen via ' + tel + ' of ' + mail + '.',
        'We deliver within \'s-Hertogenbosch for €4.00, paid by card on delivery. Order via ' + tel + ' or ' + mail + '.'),
      kus: T('De Bossche Kus is een grote bonbon met een stevige chocoladevulling met een vleugje brandewijn, hazelnoot en chocolade, in melk of puur. Los €1,65, als kado €2,10 en in een doosje van 4 €7,50.',
        'The Bossche Kus is a large bonbon with a rich chocolate filling and a hint of brandy, hazelnut and chocolate, in milk or dark. €1.65 each, €2.10 gift wrapped, €7.50 for a box of 4.'),
      dieet: T('Het nougatientje is ons enige glutenvrije gebak, en de kokoskoek is het enige product zonder melkproducten. Suikervrij gebak (bol, slagroomsoes en bavarois) zoeten we met fructose. Andere allergieën? Vraag het in de winkel of bel ' + tel + '.',
        'The nougatientje is our only gluten-free pastry and the coconut biscuit is the only product without dairy. Our sugar-free pastries are sweetened with fructose. Other allergies? Ask in the shop or call ' + tel + '.'),
      verkoop: T('Onze bollen liggen ook bij zo\'n twintig horecazaken in de stad, van de Markt tot de Hinthamerstraat. ' + link('bossche-bol.html#verkooppunten', 'Bekijk de adressen') + '.',
        'Our bollen are also served at about twenty cafés and restaurants in town.'),
      werk: T('We zoeken een Bossche bollen vuller, een ervaren banketbakker en winkel- en lunchroommedewerkers. Stuur je cv en motivatie naar ' + mail + '. ' + link('verhaal.html#vacatures', 'Bekijk de vacatures') + '.',
        'We are hiring a bol filler, an experienced pastry chef and shop and lunchroom staff. Send your CV to ' + mail + '.')
    };
    var SLEUTELS = [
      ['bestellen', /bestel|order|vooraf|100|mini|meenemen|doos/], ['bol', /bol|prijs|kost|price|cost|groot|large/],
      ['hightea', /high ?tea|proever|tasting/], ['reserveren', /reserv|book|groep|group|personen|people/],
      ['plek', /plek|druk|rij|wacht|queue|busy|stoplicht|seat|zitten/], ['parkeren', /park|auto|car|route|station|adres|address|waar|where/],
      ['betalen', /betal|pin|contant|cash|pay|card/], ['bezorgen', /bezorg|deliver|thuis/],
      ['kus', /kus|kiss|bonbon|likeur|likorette|liqueur/], ['dieet', /allerg|gluten|lactose|melk|suiker|sugar|vegan|dairy/],
      ['verkoop', /verkoop|horeca|ook bij|elders|cafe/], ['werk', /vacature|werk|baan|job|solliciteer/],
      ['open', /open|tijd|uur|hours|dicht|closed|zondag|maandag|sunday|monday/]
    ];
    var sluitChat = function () { paneel.hidden = true; chatKnop.setAttribute('aria-expanded', 'false'); };
    function bel(html, jij) {
      var d = document.createElement('div');
      d.className = 'bel' + (jij ? ' jij' : '');
      if (jij) d.textContent = html; else d.innerHTML = html;
      gesprek.appendChild(d);
      gesprek.scrollTop = gesprek.scrollHeight;
    }
    function antwoord(sleutel, vraag) {
      bel(vraag, true);
      setTimeout(function () {
        bel(A[sleutel] || T('Dat weet ik niet zeker. Bel ons gerust op ' + tel + ' of mail ' + mail + '.', 'I am not sure about that. Call us on ' + tel + ' or email ' + mail + '.'));
      }, 260);
    }
    chatKnop.addEventListener('click', function () {
      var isOpen = !paneel.hidden;
      paneel.hidden = isOpen;
      chatKnop.setAttribute('aria-expanded', String(!isOpen));
      if (!isOpen) { var eerste = paneel.querySelector('.chat-vragen button'); if (eerste) eerste.focus({ preventScroll: true }); }
    });
    chat.querySelector('[data-chat-sluit]').addEventListener('click', sluitChat);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sluitChat(); });
    chat.querySelectorAll('[data-vraag]').forEach(function (b) {
      b.addEventListener('click', function () { antwoord(b.getAttribute('data-vraag'), b.textContent); });
    });
    var invoer = chat.querySelector('[data-chat-form]');
    invoer.addEventListener('submit', function (e) {
      e.preventDefault();
      var veld = invoer.querySelector('input'), q = veld.value.trim();
      if (!q) return;
      var laag = q.toLowerCase(), gevonden = null;
      for (var k = 0; k < SLEUTELS.length; k++) { if (SLEUTELS[k][1].test(laag)) { gevonden = SLEUTELS[k][0]; break; } }
      antwoord(gevonden, q);
      veld.value = '';
    });
  }
})();
