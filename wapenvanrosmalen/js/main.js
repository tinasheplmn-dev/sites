/* Wapen van Rosmalen: reserveren (Guestplan), openstatus, prijsrekenaar, chat met snelle antwoorden.
   Alles is fail-open: elke knop is ook zonder dit script een werkende link. */
(function () {
  'use strict';
  var EN = document.documentElement.lang === 'en';
  var pre = document.body.getAttribute('data-pad') || '';
  var T = function (nl, en) { return EN ? en : nl; };
  var euro = function (n) {
    return '€' + n.toFixed(2).replace('.', ',');
  };

  /* ---------- Tijd in Rosmalen ---------- */
  function nuNL() {
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    var p = {};
    f.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
    return { datum: d, dag: d.getUTCDay(), min: (+p.hour) * 60 + (+p.minute), maand: +p.month, dagNr: +p.day };
  }
  var NU = nuNL();

  /* ---------- Guestplan: hun eigen widget, zonder dubbele zwevende knop ---------- */
  function gp(fn) {
    var g = window._gstpln;
    if (g && typeof g[fn] === 'function') {
      var host = document.getElementById('gstpln-widget-host');
      if (host) host.setAttribute('data-wvr-open', '');
      try { if (EN && typeof g.setLocale === 'function') g.setLocale('en'); } catch (e) {}
      g[fn]();
      return true;
    }
    return false;
  }
  function verbergFab() {
    var host = document.getElementById('gstpln-widget-host');
    if (!host || !host.shadowRoot) return false;
    if (!host.shadowRoot.querySelector('[data-wvr]')) {
      var st = document.createElement('style');
      st.setAttribute('data-wvr', '');
      st.textContent = '.gp-widget--fab{display:none!important}:host(:not([data-wvr-open])) .gp-widget--body{display:none!important}';
      host.shadowRoot.appendChild(st);
    }
    return true;
  }
  if (!verbergFab() && 'MutationObserver' in window) {
    var mo = new MutationObserver(function () { if (verbergFab()) mo.disconnect(); });
    mo.observe(document.body, { childList: true });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-reserveer]');
    if (r && gp('openBookingWidget')) { e.preventDefault(); sluitChat(); return; }
    var c = e.target.closest('[data-cadeaubon]');
    if (c && gp('openGiftCardWidget')) { e.preventDefault(); sluitChat(); }
  });

  /* ---------- Feestdagen en tarief per datum ---------- */
  function pasen(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      maand = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(j, maand - 1, dag);
  }
  var DAG = 864e5;
  function feestdag(d) {
    var j = d.getUTCFullYear(), m = d.getUTCMonth() + 1, n = d.getUTCDate(), t = d.getTime();
    if (m === 12 && (n === 25 || n === 26)) return { soort: 'kerst', naam: T(n === 25 ? 'Eerste kerstdag' : 'Tweede kerstdag', n === 25 ? 'Christmas Day' : 'Boxing Day') };
    if (m === 12 && n === 24) return { soort: 'weekend', naam: T('Kerstavond', 'Christmas Eve') };
    if (m === 12 && n === 31) return { soort: 'weekend', naam: T('Oudejaarsdag', "New Year's Eve") };
    if (m === 1 && n === 1) return { soort: 'weekend', naam: T('Nieuwjaarsdag', "New Year's Day") };
    if (m === 2 && n === 14) return { soort: 'weekend', naam: T('Valentijnsdag', "Valentine's Day") };
    if (m === 12 && n === 5) return { soort: 'weekend', naam: 'Sinterklaas' };
    var kd = new Date(Date.UTC(j, 3, 27)).getUTCDay() === 0 ? 26 : 27;
    if (m === 4 && n === kd) return { soort: 'weekend', naam: T('Koningsdag', "King's Day") };
    if (m === 5 && n === 5 && j % 5 === 0) return { soort: 'weekend', naam: T('Bevrijdingsdag', 'Liberation Day') };
    var p = pasen(j), v = Math.round((t - p) / DAG);
    if (v >= -49 && v <= -47) return { soort: 'weekend', naam: T('Carnaval', 'Carnival') };
    if (v === 0 || v === 1) return { soort: 'pasen', naam: T('Pasen', 'Easter') };
    if (v === 39) return { soort: 'weekend', naam: T('Hemelvaartsdag', 'Ascension Day') };
    if (v === 49 || v === 50) return { soort: 'weekend', naam: T('Pinksteren', 'Whitsun') };
    return null;
  }
  function tarief(d) {
    var f = feestdag(d);
    if (f) return f;
    var w = d.getUTCDay();
    return { soort: (w === 0 || w === 5 || w === 6) ? 'weekend' : 'doordeweeks', naam: '' };
  }

  /* ---------- Openstatus ---------- */
  function status() {
    var w = NU.dag, m = NU.min, start = (w === 0 || w === 6) ? 960 : 990;
    var startTxt = start === 960 ? '16.00' : '16.30';
    if (NU.maand === 12 && (NU.dagNr === 25 || NU.dagNr === 26) && m < 1320) {
      return { open: m >= (NU.dagNr === 25 ? 720 : 930), tekst: T('Kerst: reserveren via 073 522 22 38', 'Christmas: book by phone, 073 522 22 38') };
    }
    if (m < 720) return { open: false, tekst: T('Vandaag open vanaf 12.00', 'Open today from 12:00') };
    if (m < 900) return { open: true, tekst: T('Nu open voor lunch, tot 15.00', 'Open now for lunch, until 15:00') };
    if (m < start) return { open: false, tekst: T('Buffet opent vandaag om ' + startTxt, 'Buffet opens today at ' + startTxt.replace('.', ':')) };
    if (m < 1320) return { open: true, tekst: T('Nu open, buffet tot 22.00', 'Open now, buffet until 22:00') };
    return { open: false, tekst: T('Morgen open vanaf 12.00', 'Open tomorrow from 12:00') };
  }
  var st = status();
  document.querySelectorAll('[data-status]').forEach(function (el) {
    var stip = el.querySelector('.stip');
    var tekst = el.querySelector('[data-status-tekst]');
    if (stip) stip.classList.toggle('dicht', !st.open);
    if (tekst) tekst.textContent = st.tekst;
    el.hidden = false;
  });
  document.querySelectorAll('[data-dagen]').forEach(function (rij) {
    if (rij.getAttribute('data-dagen').split(',').indexOf(String(NU.dag)) !== -1) rij.classList.add('vandaag');
  });
  /* seizoensband en kerstvragen alleen tot en met 26 december */
  var kerstTijd = NU.maand === 12 && NU.dagNr <= 26 && NU.dagNr >= 1;
  document.querySelectorAll('[data-kerst]').forEach(function (el) { el.hidden = !kerstTijd; });

  /* ---------- Prijzen: doordeweeks of weekend ---------- */
  document.querySelectorAll('[data-schakel]').forEach(function (groep) {
    var knoppen = groep.querySelectorAll('button[data-waarde]');
    function zet(w) {
      knoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(k.getAttribute('data-waarde') === w)); });
      document.querySelectorAll('[data-prijs-' + 'dw]').forEach(function (el) {
        el.textContent = w === 'weekend' ? el.getAttribute('data-prijs-we') : el.getAttribute('data-prijs-dw');
      });
      document.querySelectorAll('[data-dagtekst]').forEach(function (el) {
        el.textContent = w === 'weekend' ? el.getAttribute('data-we') : el.getAttribute('data-dw');
      });
    }
    knoppen.forEach(function (k) { k.addEventListener('click', function () { zet(k.getAttribute('data-waarde')); }); });
    var vandaag = tarief(NU.datum).soort;
    zet(vandaag === 'doordeweeks' ? 'doordeweeks' : 'weekend');
  });

  /* ---------- Prijsrekenaar ---------- */
  var P = {
    buffet: { doordeweeks: [35.5, 36.5, 37.5], weekend: [37.5, 38.5, 39.5], kind: 2.8 },
    allin: { doordeweeks: [43, 46, 49], weekend: [46, 49, 52], kind: 3.6 },
    diner: { prijs: 60.5, kind: 4.75 },
    brunch: { prijs: 50.5, kind: 3.75 }
  };
  var DUUR = [T('1,5 uur', '1.5 hours'), T('2 uur', '2 hours'), T('2,5 uur', '2.5 hours')];
  var DAGEN = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDEN = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  var rek = document.querySelector('[data-rekenaar]');
  if (rek) {
    var s = { dag: 0, arr: 'allin', duur: 1, volw: 2, kids: [] };
    var dagLijst = [];
    for (var i = 0; i < 14; i++) dagLijst.push(new Date(NU.datum.getTime() + i * DAG));
    /* na 22.00 heeft vandaag geen zin meer */
    if (NU.min >= 1290) { dagLijst.shift(); dagLijst.push(new Date(dagLijst[dagLijst.length - 1].getTime() + DAG)); }

    var dagBox = rek.querySelector('[data-r-dagen]');
    dagLijst.forEach(function (d, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-waarde', idx);
      var verschil = Math.round((d.getTime() - NU.datum.getTime()) / DAG);
      var naam = verschil === 0 ? T('Vandaag', 'Today') : verschil === 1 ? T('Morgen', 'Tomorrow') : DAGEN[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MAANDEN[d.getUTCMonth()];
      b.textContent = naam;
      var f = feestdag(d);
      if (f) b.title = f.naam;
      dagBox.appendChild(b);
    });

    var arrBox = rek.querySelector('[data-r-arr]');
    var duurBox = rek.querySelector('[data-r-duur]');
    var volwOut = rek.querySelector('[data-r-volw]');
    var kidBox = rek.querySelector('[data-r-kinderen]');
    var regels = rek.querySelector('[data-r-regels]');
    var totaal = rek.querySelector('[data-r-totaal]');
    var noot = rek.querySelector('[data-r-noot]');
    var knop = rek.querySelector('[data-r-knop]');
    var dagLabel = rek.querySelector('[data-r-daglabel]');
    var knopTekst = knop ? knop.querySelector('span') : null;
    var knopOrig = knop ? { href: knop.getAttribute('href'), tekst: knopTekst ? knopTekst.textContent : '' } : null;

    function arrOpties(t) {
      if (t.soort === 'kerst') {
        var d = dagLijst[s.dag];
        return d.getUTCDate() === 25
          ? [['brunch', T('Kerstbrunch', 'Christmas brunch')], ['diner', T('Kerstdiner', 'Christmas dinner')]]
          : [['diner', T('Kerstdiner', 'Christmas dinner')]];
      }
      return [['allin', T('All-in met drank', 'All-in with drinks')], ['buffet', T('Buffet zonder drank', 'Buffet, drinks extra')]];
    }

    function teken() {
      var d = dagLijst[s.dag], t = tarief(d);
      dagBox.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-waarde') === s.dag)); });
      var opties = arrOpties(t);
      if (!opties.some(function (o) { return o[0] === s.arr; })) s.arr = opties[0][0];
      arrBox.innerHTML = '';
      opties.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = o[1]; b.setAttribute('data-waarde', o[0]);
        b.setAttribute('aria-pressed', String(o[0] === s.arr));
        arrBox.appendChild(b);
      });
      var kerst = t.soort === 'kerst';
      duurBox.querySelectorAll('button').forEach(function (b) {
        var w = +b.getAttribute('data-waarde');
        b.disabled = kerst && w !== 2;
        b.setAttribute('aria-pressed', String(kerst ? w === 2 : w === s.duur));
      });
      volwOut.textContent = s.volw;

      var lijst = [], som = 0, pp, kind;
      if (kerst) { pp = P[s.arr].prijs; kind = P[s.arr].kind; }
      else {
        var soort = t.soort === 'pasen' ? 'weekend' : t.soort;
        pp = P[s.arr][soort][s.duur]; kind = P[s.arr].kind;
      }
      var volwNaam = s.volw === 1 ? T('volwassene', 'adult') : T('volwassenen', 'adults');
      lijst.push([s.volw + ' ' + volwNaam + ' × ' + euro(pp), s.volw * pp]);
      som += s.volw * pp;
      s.kids.forEach(function (leeftijd) {
        var bedrag = leeftijd < 2 ? 0 : leeftijd * kind;
        lijst.push([T('Kind van ' + leeftijd + ' jaar', 'Child aged ' + leeftijd), bedrag]);
        som += bedrag;
      });
      regels.innerHTML = lijst.map(function (r) {
        return '<div><span>' + r[0] + '</span><span>' + (r[1] === 0 ? T('gratis', 'free') : euro(r[1])) + '</span></div>';
      }).join('');
      totaal.textContent = euro(som);

      var naam = t.naam ? t.naam + ', ' : '';
      var soortNaam = kerst ? T('kersttarief', 'Christmas rate') : t.soort === 'doordeweeks' ? T('doordeweeks tarief', 'weekday rate') : t.soort === 'pasen' ? T('weekendtarief als indicatie', 'weekend rate as a guide') : T('weekendtarief', 'weekend rate');
      if (dagLabel) dagLabel.textContent = naam + soortNaam + ', ' + (kerst ? T('2,5 uur all-in', '2.5 hours all-in') : DUUR[s.duur]);

      var n = [];
      if (kerst) n.push(T('Reserveren voor kerst kan alleen telefonisch: 073 522 22 38.', 'Christmas bookings by phone only: +31 73 522 22 38.'));
      else if (s.arr === 'buffet') n.push(T('Drankjes reken je apart af, minimaal 1 consumptie per persoon.', 'Drinks are paid separately, at least 1 drink per person.'));
      else n.push(T('Frisdrank, koffie, thee, huiswijn, Hugo en tapbier zijn inbegrepen.', 'Soft drinks, coffee, tea, house wine, Hugo and draught beer included.'));
      if (t.soort === 'pasen') n.push(T('Het paastarief wordt eind januari bekend.', 'The Easter rate is announced in late January.'));
      if (!kerst && Math.round((d.getTime() - NU.datum.getTime()) / DAG) === 0) n.push(T('Vandaag nog komen? Bel even: 073 220 40 42.', 'Coming today? Please call: +31 73 220 40 42.'));
      if (s.volw + s.kids.length > 10) n.push(T('Met meer dan 10 personen reserveer je telefonisch: 073 220 40 42.', 'Groups over 10 book by phone: +31 73 220 40 42.'));
      noot.textContent = n.join(' ');

      if (knop) {
        if (kerst) {
          knop.setAttribute('href', 'tel:+31735222238');
          knop.removeAttribute('data-reserveer');
          if (knopTekst) knopTekst.textContent = T('Bel 073 522 22 38', 'Call +31 73 522 22 38');
        } else {
          knop.setAttribute('href', knopOrig.href);
          knop.setAttribute('data-reserveer', '');
          if (knopTekst) knopTekst.textContent = knopOrig.tekst;
        }
      }
    }

    function tekenKids() {
      kidBox.innerHTML = '';
      s.kids.forEach(function (leeftijd, idx) {
        var div = document.createElement('div');
        div.className = 'kind';
        var id = 'kind-' + idx;
        var opts = '';
        for (var a = 0; a <= 11; a++) opts += '<option value="' + a + '"' + (a === leeftijd ? ' selected' : '') + '>' + a + ' ' + T('jaar', a === 1 ? 'year' : 'years') + '</option>';
        div.innerHTML = '<label for="' + id + '">' + T('Kind', 'Child') + ' ' + (idx + 1) + '</label><select id="' + id + '" data-idx="' + idx + '">' + opts + '</select>' +
          '<button type="button" data-weg="' + idx + '" aria-label="' + T('Kind verwijderen', 'Remove child') + '"><svg class="ico" aria-hidden="true"><use href="' + pre + 'assets/iconen.svg#kruis"/></svg></button>';
        kidBox.appendChild(div);
      });
    }

    rek.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.parentNode === dagBox) s.dag = +b.getAttribute('data-waarde');
      else if (b.parentNode === arrBox) s.arr = b.getAttribute('data-waarde');
      else if (b.parentNode === duurBox) s.duur = +b.getAttribute('data-waarde');
      else if (b.hasAttribute('data-r-stap')) s.volw = Math.max(1, Math.min(30, s.volw + (+b.getAttribute('data-r-stap'))));
      else if (b.hasAttribute('data-r-kind-erbij')) { if (s.kids.length < 12) s.kids.push(6); tekenKids(); }
      else if (b.hasAttribute('data-weg')) { s.kids.splice(+b.getAttribute('data-weg'), 1); tekenKids(); }
      else return;
      teken();
    });
    rek.addEventListener('change', function (e) {
      if (e.target.matches('select[data-idx]')) { s.kids[+e.target.getAttribute('data-idx')] = +e.target.value; teken(); }
    });
    teken();
  }

  /* ---------- Schuifstroken (stations, reviews op mobiel) ---------- */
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
    lijst.querySelectorAll('details').forEach(function (d, i) { d.open = i === 0; });
  });

  /* ---------- Contactformulier: opent je mailprogramma ---------- */
  var form = document.querySelector('[data-mailform]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (form.elements[n] && form.elements[n].value || '').trim(); };
      var body = v('bericht') + '\n\n' + v('naam') + '\n' + v('telefoon') + '\n' + v('email');
      window.location.href = 'mailto:receptie@wapenvanrosmalen.nl?subject=' + encodeURIComponent(T('Vraag via de website', 'Question via the website')) + '&body=' + encodeURIComponent(body);
      var ok = form.querySelector('[data-bevestiging]');
      if (ok) ok.hidden = false;
    });
  }

  /* ---------- Chat met snelle antwoorden ---------- */
  var chat = document.querySelector('[data-chat]');
  var chatKnop = chat && chat.querySelector('[data-chat-knop]');
  var paneel = chat && chat.querySelector('[data-chat-paneel]');
  var gesprek = chat && chat.querySelector('[data-chat-gesprek]');
  function sluitChat() {
    if (!paneel) return;
    paneel.hidden = true;
    chatKnop.setAttribute('aria-expanded', 'false');
  }
  if (chat) {
    var tel1 = '<a href="tel:+31732204042">073 220 40 42</a>';
    var A = {
      prijs: T('Het buffet kost doordeweeks vanaf €35,50 en in het weekend vanaf €37,50 per persoon (1,5 uur, drank apart). All-in met drank kost €43,00 tot €52,00. Kinderen van 2 t/m 11 jaar betalen per levensjaar. <a href="' + pre + 'arrangementen.html#rekenaar">Reken je avond uit</a>.',
        'The buffet costs from €35.50 on weekdays and from €37.50 at weekends per person (1.5 hours, drinks extra). All-in with drinks costs €43.00 to €52.00. Children aged 2 to 11 pay per year of age. <a href="#prices">See all prices</a>.'),
      vanavond: T('Vandaag nog komen? Bel even op ' + tel1 + ', dan kijken we meteen of er een tafel vrij is. Voor een andere dag reserveer je online.',
        'Coming today? Call us on <a href="tel:+31732204042">+31 73 220 40 42</a> and we will check for a free table straight away. For another day, book online.'),
      kinderen: T('Kinderen van 0 en 1 jaar eten gratis. Van 2 t/m 11 jaar betaal je per levensjaar: €2,80 zonder drank, €3,60 all-in. In de Kidsclub is elke dag een medewerker van ons aanwezig. <a href="' + pre + 'kidsclub.html">Over de Kidsclub</a>.',
        'Children aged 0 and 1 eat free. From 2 to 11 you pay per year of age: €2.80 without drinks, €3.60 all-in. A member of our team is in the Kidsclub every day.'),
      allergie: T('Geef je allergie door bij het reserveren, dan houden we er rekening mee. Bij elk gerecht op het buffet staat welke allergenen erin zitten. Kruisbesmetting kunnen we niet volledig uitsluiten.',
        'Mention your allergy when you book and we will take it into account. Every buffet dish shows its allergens. We cannot fully rule out cross-contamination.'),
      parkeren: T('Je parkeert gratis op het terrein voor de deur, aan de Graafsebaan 52 in Rosmalen. Bij grote drukte kan het ook bij Heijmans aan de Graafsebaan. We liggen vlak bij de A59. <a href="https://maps.google.com/?q=Graafsebaan+52+Rosmalen" target="_blank" rel="noopener">Route plannen</a>.',
        'Free parking right outside, at Graafsebaan 52 in Rosmalen. When it is busy you can also park at Heijmans on the Graafsebaan. We are right by the A59. <a href="https://maps.google.com/?q=Graafsebaan+52+Rosmalen" target="_blank" rel="noopener">Plan your route</a>.'),
      lunch: T('Elke dag van 12.00 tot 15.00 uur bestel je van de lunchkaart, bijvoorbeeld de uitsmijter Wapen van Rosmalen. Het buffet opent \'s avonds. <a href="' + pre + 'buffet.html#lunch">Bekijk de lunchkaart</a>.',
        'Every day from 12:00 to 15:00 you order from the lunch menu. The buffet opens in the evening.'),
      groep: T('Met meer dan 10 personen? Bel ons op ' + tel1 + ', dan regelen we de tafel samen. Zakelijk op rekening betalen kan ook: vraag het vooraf aan via <a href="mailto:info@wapenvanrosmalen.nl">info@wapenvanrosmalen.nl</a>.',
        'More than 10 people? Call us on <a href="tel:+31732204042">+31 73 220 40 42</a> and we will arrange your table together.'),
      kerst: T('Kerstbrunch op 25 december kost €50,50 en het kerstdiner op 25 en 26 december €60,50 per persoon, beide 2,5 uur all-in. Reserveren voor kerst kan alleen nog telefonisch: <a href="tel:+31735222238">073 522 22 38</a>.',
        'Christmas brunch on 25 December is €50.50 and Christmas dinner on 25 and 26 December is €60.50 per person, both 2.5 hours all-in. Christmas bookings by phone only: <a href="tel:+31735222238">+31 73 522 22 38</a>.'),
      cadeau: T('De Gift Card bestel je online en hij is onbeperkt geldig. <a href="' + pre + 'vip-cadeaukaart.html" data-cadeaubon>Gift Card bestellen</a>.',
        'Order the Gift Card online; it never expires. <a href="#gift" data-cadeaubon>Order a Gift Card</a>.'),
      betalen: T('Je betaalt met pin, creditcard (Visa, Mastercard), contant of met onze eigen cadeaubon. Apart afrekenen per persoon kan niet, zo blijft het rustig bij de kassa.',
        'You can pay by debit card, credit card (Visa, Mastercard), cash or our own gift card. Separate bills per person are not possible.'),
      open: T('We zijn elke dag open. Lunch van 12.00 tot 15.00 uur, het buffet ma t/m vr vanaf 16.30 en za en zo vanaf 16.00, tot 22.00 uur. Laatste bestelling bij live cooking om 21.45.',
        'Open every day. Lunch 12:00 to 15:00, buffet Mon to Fri from 16:30 and Sat and Sun from 16:00, until 22:00. Last live cooking order at 21:45.')
    };
    var SLEUTELS = [
      ['kerst', /kerst|christmas|xmas/], ['vanavond', /vanavond|vandaag|tonight|today|plek|vrij|table/],
      ['prijs', /prijs|kost|tarief|euro|price|cost|duur/], ['kinderen', /kind|kids|child|baby|speel/],
      ['allergie', /allerg|gluten|vegan|vegetar|lactose|noot|nut/], ['parkeren', /park|auto|route|a59|adres|address|waar/],
      ['lunch', /lunch|middag|uitsmijter/], ['groep', /groep|personen|bedrijf|zakelijk|group|business|feest/],
      ['cadeau', /cadeau|gift|bon|voucher/], ['betalen', /betal|pin|creditcard|pay|card|contant|split|apart/],
      ['open', /open|tijd|uur|hours|laat|time/]
    ];
    function bel(html, jij) {
      var d = document.createElement('div');
      d.className = 'bel' + (jij ? ' jij' : '');
      if (jij) d.textContent = html; else d.innerHTML = html;
      gesprek.appendChild(d);
      gesprek.scrollTop = gesprek.scrollHeight;
    }
    function antwoord(sleutel, vraagTekst) {
      bel(vraagTekst, true);
      setTimeout(function () {
        bel(A[sleutel] || T('Dat weet ik niet zeker. Bel ons gerust op ' + tel1 + ' (dagelijks 12.00-22.00) of mail <a href="mailto:receptie@wapenvanrosmalen.nl">receptie@wapenvanrosmalen.nl</a>.',
          'I am not sure about that. Call us on <a href="tel:+31732204042">+31 73 220 40 42</a> (daily 12:00-22:00) or email <a href="mailto:receptie@wapenvanrosmalen.nl">receptie@wapenvanrosmalen.nl</a>.'));
      }, 260);
    }
    chatKnop.addEventListener('click', function () {
      var open = !paneel.hidden;
      paneel.hidden = open;
      chatKnop.setAttribute('aria-expanded', String(!open));
      if (!open) { var eerste = paneel.querySelector('.chat-vragen button:not([hidden])'); if (eerste) eerste.focus({ preventScroll: true }); }
    });
    chat.querySelector('[data-chat-sluit]').addEventListener('click', sluitChat);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sluitChat(); });
    chat.querySelectorAll('[data-vraag]').forEach(function (b) {
      b.addEventListener('click', function () { antwoord(b.getAttribute('data-vraag'), b.textContent); });
    });
    var invoer = chat.querySelector('[data-chat-form]');
    if (invoer) {
      invoer.addEventListener('submit', function (e) {
        e.preventDefault();
        var veld = invoer.querySelector('input');
        var q = veld.value.trim();
        if (!q) return;
        var laag = q.toLowerCase(), gevonden = null;
        for (var k = 0; k < SLEUTELS.length; k++) { if (SLEUTELS[k][1].test(laag)) { gevonden = SLEUTELS[k][0]; break; } }
        antwoord(gevonden, q);
        veld.value = '';
      });
    }
  }
})();
