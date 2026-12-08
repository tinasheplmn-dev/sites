/* De proeflesplanner. Alleen front-end: het account en de proefles staan in localStorage
   van deze browser, er gaat nog niets naar een server en er gaan geen mails uit.
   De achterkant (account, mails, lijst voor de club) sluit later aan op dezelfde gegevens: zie README.
   Alle teksten, lessen en tijden komen uit window.PLANNER (gezet in _bouw/bouw.mjs). */
(function () {
  'use strict';
  var planner = document.querySelector('[data-planner]');
  var C = window.PLANNER || {};
  var SLEUTEL = C.sleutel || 'proefles';

  function lees() { try { return JSON.parse(localStorage.getItem(SLEUTEL)) || null; } catch (e) { return null; } }
  function bewaar(d) { try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); } catch (e) {} }
  var staat = lees() || { account: null, boeking: null };

  /* de knoppen op elke pagina: wie al een proefles heeft, ziet "Mijn proefles" */
  function knopBijwerken() {
    var heeft = !!(staat.account && staat.boeking);
    document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = heeft ? C.knopMijn : C.knop; });
  }
  knopBijwerken();
  if (!planner) return;

  var LES = C.lessen || {};
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var KORT = ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var club = planner.dataset;

  var $ = function (s, el) { return (el || planner).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || planner).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var twee = function (n) { return (n < 10 ? '0' : '') + n; };
  var ik = function (id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; };

  var concept = { account: staat.account || {}, les: C.standaard, moment: null, plus1: false };

  /* ---------- momenten: de komende twee weken, minstens twee uur vooruit ---------- */
  function momenten(les) {
    var nu = new Date(), lijst = [], rooster = (LES[les] || {}).rooster || {};
    for (var i = 0; i < 15 && lijst.length < 12; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      var tijd = rooster[d.getDay()];
      if (!tijd) continue;
      var van = tijd.split('-')[0].split('.'), tot = tijd.split('-')[1];
      var start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +van[0], +van[1]);
      if (start.getTime() - nu.getTime() < 2 * 3600 * 1000) continue;
      lijst.push({ iso: d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()), van: tijd.split('-')[0], tot: tot, dag: d.getDay(), nr: d.getDate(), maand: d.getMonth(), over: i });
    }
    return lijst;
  }
  function vanIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function datumTekst(m) { var d = vanIso(m.iso); return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]; }
  function tijdVan(m, veld) { var d = vanIso(m.iso), v = m[veld].split('.'); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +v[0], +v[1]); }

  function tekenMomenten(doel, naam, gekozen, les) {
    var lijst = momenten(les);
    if (!lijst.length) { doel.innerHTML = '<p class="planner-melding">Hiervoor staat de komende twee weken niets gepland. Bel ' + esc(club.tel) + ', dan zoeken we samen een moment.</p>'; return lijst; }
    doel.innerHTML = lijst.map(function (m, i) {
      var wanneer = m.over === 0 ? 'Vandaag' : m.over === 1 ? 'Morgen' : KORT[m.dag];
      var aan = gekozen && gekozen.iso === m.iso && gekozen.van === m.van;
      return '<label class="moment"><input type="radio" name="' + naam + '" value="' + i + '"' + (aan ? ' checked' : '') + '>' +
        '<span><span class="moment-dag">' + wanneer + '</span><strong class="moment-nr">' + m.nr + ' ' + MAANDEN[m.maand].slice(0, 3) + '</strong><span class="moment-tijd">' + m.van + ' tot ' + m.tot + '</span></span></label>';
    }).join('');
    return lijst;
  }

  /* ---------- stappen ---------- */
  function toon(stap) {
    $$('[data-stap]').forEach(function (el) { el.hidden = el.dataset.stap !== String(stap); });
    var nr = stap === 'klaar' ? 4 : +stap;
    $$('[data-stapknop]').forEach(function (li) {
      var n = +li.dataset.stapknop;
      li.classList.toggle('actief', n === nr);
      li.classList.toggle('gedaan', n < nr);
    });
    planner.classList.toggle('is-klaar', stap === 'klaar');
    if (planner.getBoundingClientRect().top < 0) planner.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function meld(form, tekst) {
    var m = $('[data-melding]', form);
    if (!m) return;
    m.hidden = !tekst; m.textContent = tekst || '';
  }

  var f1 = $('[data-stap="1"]'), f2 = $('[data-stap="2"]'), f3 = $('[data-stap="3"]');
  var lijst2 = [];

  /* stap 1: gegevens. Het account ontstaat hier, ook als iemand daarna afhaakt. */
  f1.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f1);
    var naam = String(d.get('naam') || '').trim(), mail = String(d.get('mail') || '').trim();
    if (!naam) { meld(f1, 'Vul je voornaam in, dan weet de trainer wie er komt.'); $('#pl-naam').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { meld(f1, 'Vul een geldig e-mailadres in. Daar sturen we je bevestiging naartoe.'); $('#pl-mail').focus(); return; }
    meld(f1, '');
    concept.account = { naam: naam, mail: mail, tel: String(d.get('tel') || '').trim(), ervaring: String(d.get('ervaring') || ''), extra: String(d.get('extra') || ''), sinds: new Date().toISOString() };
    staat.account = concept.account; bewaar(staat);
    tekenLes();
    toon(2);
  });

  /* stap 2: de gekozen les bepaalt welke momenten je ziet */
  function gekozenLes() { var r = $('input[name="les"]:checked', f2); return r ? r.value : C.standaard; }
  function tekenLes() {
    var les = gekozenLes();
    if (concept.les !== les) concept.moment = null;
    concept.les = les;
    $('[data-lesuitleg]').textContent = (LES[les] || {}).uitleg || '';
    lijst2 = tekenMomenten($('[data-momenten]'), 'moment', concept.moment, les);
    meld(f2, '');
  }
  $$('input[name="les"]', f2).forEach(function (r) { r.addEventListener('change', tekenLes); });

  f2.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f2);
    if (d.get('moment') === null || !lijst2[+d.get('moment')]) { meld(f2, 'Kies eerst een moment.'); return; }
    meld(f2, '');
    concept.les = gekozenLes();
    concept.moment = lijst2[+d.get('moment')];
    concept.plus1 = d.get('plus1') === 'on';
    var a = concept.account, l = LES[concept.les];
    $('[data-samenvatting]').innerHTML = [
      ['Wie', esc(a.naam) + (concept.plus1 ? ', met iemand erbij' : '')],
      ['Wat', esc(l.naam) + ' (' + esc(l.prijs) + ')'],
      ['Wanneer', datumTekst(concept.moment) + ', ' + concept.moment.van + ' tot ' + concept.moment.tot + ' uur'],
      ['Waar', esc(club.adres)],
      ['Bevestiging naar', esc(a.mail)]
    ].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    toon(3);
  });

  f3.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f3.elements.akkoord.checked) { meld(f3, 'Vink aan dat je fit genoeg bent om te sporten.'); return; }
    meld(f3, '');
    staat.boeking = { les: concept.les, moment: concept.moment, plus1: concept.plus1, gemaakt: new Date().toISOString(), verplaatst: 0 };
    bewaar(staat);
    tekenKlaar('Gelukt. Je bevestiging is onderweg naar ' + staat.account.mail + '.');
  });

  $$('[data-terug]').forEach(function (k) { k.addEventListener('click', function () { toon(k.dataset.terug); }); });

  /* ---------- inloggen (voor wie al een proefles heeft) ---------- */
  var inlog = $('[data-inlog]');
  $('[data-inlogknop]').addEventListener('click', function () { inlog.hidden = !inlog.hidden; if (!inlog.hidden) $('#pl-inlog').focus(); });
  $('[data-inlogstuur]').addEventListener('click', function () {
    var mail = $('#pl-inlog').value.trim().toLowerCase(), m = $('[data-inlogmelding]');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { m.hidden = false; m.textContent = 'Vul het e-mailadres in waarmee je de proefles hebt gepland.'; return; }
    if (staat.account && staat.boeking && staat.account.mail.toLowerCase() === mail) { tekenKlaar('Welkom terug, ' + staat.account.naam + '.'); return; }
    m.hidden = false; m.textContent = 'Staat er een proefles op dit adres, dan krijg je binnen een minuut een inloglink in je mail.';
  });

  /* ---------- mijn proefles ---------- */
  function mails(a, b) {
    var m = b.moment, l = LES[b.les], naam = esc(a.naam);
    return [
      { moment: 'Direct', onderwerp: 'Je proefles staat vast, ' + naam, tekst: '<p>Hoi ' + naam + ',</p><p>Je ' + esc(l.mailnaam) + ' is op <strong>' + datumTekst(m) + ' om ' + m.van + ' uur</strong>, ' + esc(C.waarZin) + '.</p><p>Neem ' + esc(C.meenemen) + ' mee, en kom tien minuten eerder.</p><p class="mail-knoppen"><span>Zet in agenda</span><span>Verplaats</span><span>Annuleer</span></p><p>Tot dan,<br>' + esc(C.afzender) + '</p>' },
      { moment: '24 uur vooraf', onderwerp: 'Morgen train je bij ' + esc(C.club), tekst: '<p>Hoi ' + naam + ',</p><p>Morgen om ' + m.van + ' uur is je proefles. We verwachten je.</p><p class="mail-knoppen"><span>Route</span><span>Verplaats</span></p>' },
      { moment: '2 uur vooraf', onderwerp: 'Tot straks, ' + naam, tekst: '<p>Over twee uur begint je proefles. Kun je toch niet? Laat het even weten, dan geven we je plek aan een ander.</p><p class="mail-knoppen"><span>Bel ' + esc(C.club) + '</span></p>' },
      { moment: 'De dag erna', onderwerp: 'Hoe was je eerste training?', tekst: '<p>Hoi ' + naam + ',</p><p>Goed dat je er was. Smaakt het naar meer? ' + C.vervolg + '</p><p class="mail-knoppen"><span>' + esc(C.vervolgKnop) + '</span><span>Stel een vraag</span></p>' }
    ];
  }

  function tekenKlaar(melding) {
    var a = staat.account, b = staat.boeking;
    if (!a || !b) { toon(1); return; }
    var m = b.moment, l = LES[b.les] || {}, d = vanIso(m.iso), geweest = tijdVan(m, 'tot').getTime() < Date.now();
    $('[data-k-weekdag]').textContent = DAGEN[d.getDay()];
    $('[data-k-dagnr]').textContent = d.getDate();
    $('[data-k-maand]').textContent = MAANDEN[d.getMonth()];
    $('[data-k-label]').textContent = geweest ? 'Je proefles is geweest' : 'Je proefles staat vast';
    $('[data-k-titel]').textContent = geweest ? 'Smaakt het naar meer?' : 'Tot ' + DAGEN[d.getDay()];
    $('[data-k-tijd]').textContent = m.van + ' tot ' + m.tot + ' uur, ' + (l.naam || '').toLowerCase();
    $('[data-k-wie]').textContent = b.plus1 ? 'Voor jou en je gast' : 'Voor ' + a.naam + (a.ervaring ? ', ' + a.ervaring.toLowerCase() : '');
    $('[data-k-maillink]').href = 'mailto:' + club.mail + '?subject=' + encodeURIComponent('Vraag over mijn proefles op ' + datumTekst(m));
    $('[data-verplaats]').hidden = geweest; $('[data-annuleer]').hidden = geweest; $('[data-agenda]').hidden = geweest;
    $('[data-verplaatspaneel]').hidden = true;
    var km = $('[data-k-melding]');
    if (geweest) melding = C.naAfloop;
    km.hidden = !melding; km.textContent = melding || '';
    $('[data-mails]').innerHTML = mails(a, b).map(function (ml, i) {
      return '<li><details' + (i === 0 ? ' open' : '') + '><summary><span class="mail-moment">' + ml.moment + '</span><span class="mail-onderwerp">' + ml.onderwerp + '</span>' + ik('i-plus') + '</summary><div class="mail-tekst">' + ml.tekst + '</div></details></li>';
    }).join('');
    toon('klaar');
    knopBijwerken();
  }

  /* agenda: een echt .ics-bestand */
  $('[data-agenda]').addEventListener('click', function () {
    var b = staat.boeking; if (!b) return;
    var f = function (d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + C.club + '//Proefles//NL', 'BEGIN:VEVENT', 'UID:proefles-' + b.moment.iso + '@' + SLEUTEL, 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(tijdVan(b.moment, 'van')), 'DTEND:' + f(tijdVan(b.moment, 'tot')), 'SUMMARY:Proefles bij ' + C.club, 'LOCATION:' + club.adres.replace(/,/g, '\\,'), 'DESCRIPTION:Neem ' + C.meenemen.replace(/,/g, '\\,') + ' mee. Kom tien minuten eerder. Vragen: ' + club.tel, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Proefles bij ' + C.club, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'proefles-' + SLEUTEL + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* verplaatsen: alleen naar momenten van dezelfde les */
  var paneel = $('[data-verplaatspaneel]'), lijstV = [];
  $('[data-verplaats]').addEventListener('click', function () {
    paneel.hidden = !paneel.hidden;
    if (!paneel.hidden) lijstV = tekenMomenten($('[data-momenten-verplaats]'), 'nieuw', staat.boeking.moment, staat.boeking.les);
  });
  paneel.addEventListener('change', function (e) {
    if (e.target.name !== 'nieuw') return;
    var m = lijstV[+e.target.value];
    if (m.iso === staat.boeking.moment.iso && m.van === staat.boeking.moment.van) return;
    staat.boeking.moment = m; staat.boeking.verplaatst = (staat.boeking.verplaatst || 0) + 1; bewaar(staat);
    tekenKlaar('Verplaatst naar ' + datumTekst(m) + ' om ' + m.van + ' uur. Je krijgt een nieuwe bevestiging per mail.');
  });

  /* annuleren: daarna mag je opnieuw plannen */
  $('[data-annuleer]').addEventListener('click', function () {
    var k = this;
    if (k.dataset.zeker !== 'ja') { k.dataset.zeker = 'ja'; k.innerHTML = ik('i-sluit') + ' Zeker weten? Klik nog eens'; return; }
    k.dataset.zeker = ''; k.innerHTML = ik('i-sluit') + ' Annuleer';
    staat.boeking = null; bewaar(staat);
    concept.moment = null;
    $('#pl-naam').value = staat.account.naam; $('#pl-mail').value = staat.account.mail; $('#pl-tel').value = staat.account.tel || '';
    toon(1);
    meld(f1, 'Je proefles is geannuleerd. Je kunt meteen een nieuw moment kiezen.');
    knopBijwerken();
  });

  /* ---------- start ---------- */
  if (staat.account && staat.boeking) tekenKlaar('');
  else if (staat.account) {
    $('#pl-naam').value = staat.account.naam || ''; $('#pl-mail').value = staat.account.mail || ''; $('#pl-tel').value = staat.account.tel || '';
  }
})();
