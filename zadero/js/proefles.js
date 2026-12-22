/* Zadero proeflesplanner (alleen de voorkant).
   Stap 1 over jou, stap 2 les en moment (alleen momenten van die les, uit het echte rooster),
   stap 3 bevestigen, daarna Mijn proefles met agenda, route, verplaatsen, annuleren en de
   berichten die je zou krijgen. Bewaart alles alleen in localStorage; verstuurt niets. */
(function () {
  'use strict';
  var Z = window.ZADERO;
  var root = document.querySelector('[data-planner]');
  if (!Z || !root) return;

  var SLEUTEL = 'zadero-proefles';
  var DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var LES = {
    kickboxing: { voor: 'zelf', uitleg: 'Voor beginners en gevorderden: stoten en trappen op pads, zak en met een partner.' },
    boxingbag: { voor: 'zelf', uitleg: 'Cardio en kracht op de bokszak, zonder contact.' },
    ladies: { voor: 'zelf', uitleg: 'Een les alleen voor vrouwen, op pads en bokszakken. Sparren mag, hoeft niet.' },
    advanced: { voor: 'zelf', ervaring: true, uitleg: 'Voor wie al kickbokst: meer tempo en combinaties.' },
    pt: { voor: 'zelf', intake: true, duur: 45, uitleg: 'Je begint met een intake over je doel. Kies een voorstel, Zacky bevestigt het via WhatsApp.' },
    youth: { voor: 'kind', min: 7, max: 15, uitleg: 'Kickboksen voor kids van 7 t/m 15 jaar.' },
    family: { voor: 'kind', min: 3, max: 6, uitleg: 'Voor kids van 3 t/m 6 jaar. Jij als ouder doet mee, dus neem ook zelf sportkleding mee.' },
    special: { voor: 'beide', intake: true, duur: 45, uitleg: 'Persoonlijke begeleiding met een plan op maat. Je begint met een rustige intake; Zacky bevestigt het moment via WhatsApp.' }
  };
  var VOLGORDE = ['kickboxing', 'boxingbag', 'ladies', 'advanced', 'pt', 'youth', 'family', 'special'];

  var s = { voor: 'zelf', ervaring: 'geen' };
  var stappen = {};
  root.querySelectorAll('[data-stap]').forEach(function (el) { stappen[el.dataset.stap] = el; });
  var voorkeur = (location.search.match(/[?&]les=([a-z]+)/) || [])[1];

  /* ---------- hulp ---------- */
  function $(sel, ouder) { return (ouder || root).querySelector(sel); }
  function twee(n) { return ('0' + n).slice(-2); }
  function maak(datum, t) { var p = t.split(':'); return new Date(datum.getFullYear(), datum.getMonth(), datum.getDate(), +p[0], +p[1]); }
  function lokaal(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()) + 'T' + twee(d.getHours()) + ':' + twee(d.getMinutes()); }
  function lees(str) { var m = str.match(/(\d+)-(\d+)-(\d+)T(\d+):(\d+)/); return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); }
  function dagIso(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); }
  function uur(d) { return twee(d.getHours()) + '.' + twee(d.getMinutes()); }
  function datumLang(d) { return DAG[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()]; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function meld(stap, tekst) { var m = $('[data-melding]', stappen[stap]); if (!m) return; m.classList.remove('goed'); m.textContent = tekst || ''; m.hidden = !tekst; }
  function bewaar() { try { localStorage.setItem(SLEUTEL, JSON.stringify(s)); } catch (e) { /* geen opslag */ } }
  function wie() { return s.voor === 'kind' ? s.kindnaam : s.naam; }

  function toon(stap) {
    Object.keys(stappen).forEach(function (k) { stappen[k].hidden = k !== stap; });
    var nr = stap === 'klaar' ? 4 : +stap;
    root.querySelectorAll('[data-stapnr]').forEach(function (li) {
      var n = +li.dataset.stapnr;
      li.classList.toggle('actief', n === nr);
      li.classList.toggle('gedaan', n < nr);
    });
    var lijst = root.querySelector('.planner-stappen');
    if (lijst) lijst.hidden = stap === 'klaar';
    var r = root.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) window.scrollTo({ top: window.scrollY + r.top - 120, behavior: 'smooth' });
  }

  /* ---------- momenten: komende 14 dagen, minstens 2 uur vooruit, nooit op feestdagen ---------- */
  function momenten(les, max) {
    var uit = [];
    var nu = new Date();
    var grens = new Date(nu.getTime() + 2 * 3600 * 1000);
    for (var i = 0; i < 15 && uit.length < (max || 10); i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      if (Z.feestdagen.indexOf(dagIso(d)) > -1) continue;
      var tijden = LES[les].intake
        ? (Z.intake[d.getDay()] || []).map(function (t) { var b = maak(d, t); return [b, new Date(b.getTime() + LES[les].duur * 60000)]; })
        : Z.rooster.filter(function (r) { return r[0] === d.getDay() && r[3] === les; }).map(function (r) { return [maak(d, r[1]), maak(d, r[2])]; });
      tijden.sort(function (a, b) { return a[0] - b[0]; });
      tijden.forEach(function (t) { if (t[0] > grens && uit.length < (max || 10)) uit.push(t); });
    }
    return uit;
  }
  function roosterZin(les) {
    if (LES[les].intake) return LES[les].uitleg;
    var perDag = {};
    Z.rooster.filter(function (r) { return r[3] === les; }).forEach(function (r) { (perDag[r[0]] = perDag[r[0]] || []).push(r[1].replace(':', '.')); });
    var delen = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return perDag[d]; }).map(function (d) { return DAG[d] + ' ' + perDag[d].join(' en '); });
    var lijst = delen.length > 1 ? delen.slice(0, -1).join(', ') + ' en ' + delen[delen.length - 1] : delen[0];
    return Z.lesnaam[les] + ' is op ' + lijst + '. ' + LES[les].uitleg;
  }
  function momentHtml(lijst, naam, gekozen) {
    if (!lijst.length) return '<p class="planner-klein">Er is de komende twee weken geen moment voor deze les. App Zacky, dan zoeken jullie samen een tijd.</p>';
    return lijst.map(function (t) {
      var waarde = lokaal(t[0]) + '|' + lokaal(t[1]);
      return '<label class="moment"><input type="radio" name="' + naam + '" value="' + waarde + '"' + (gekozen === waarde ? ' checked' : '') + '><span><span class="moment-dag">' + DAGKORT[t[0].getDay()] + '</span><span class="moment-nr">' + t[0].getDate() + ' ' + MAAND[t[0].getMonth()].slice(0, 3) + '</span><span class="moment-tijd">' + uur(t[0]) + '</span></span></label>';
    }).join('');
  }

  /* ---------- stap 1 ---------- */
  var f1 = stappen['1'];
  function stap1Velden() {
    var kind = f1.voor.value === 'kind';
    $('[data-kindvelden]', f1).hidden = !kind;
    $('[data-ervaring]', f1).hidden = kind;
    $('[data-naamlabel]', f1).textContent = kind ? 'Jouw voornaam (ouder of verzorger)' : 'Je voornaam';
  }
  f1.addEventListener('change', stap1Velden);
  if (voorkeur && LES[voorkeur] && LES[voorkeur].voor === 'kind') { f1.voor.value = 'kind'; }
  stap1Velden();
  f1.addEventListener('submit', function (e) {
    e.preventDefault();
    s.voor = f1.voor.value;
    s.naam = f1.naam.value.trim();
    s.mail = f1.mail.value.trim();
    s.mobiel = f1.mobiel.value.trim();
    s.ervaring = f1.ervaring.value;
    s.kindnaam = f1.kindnaam.value.trim();
    s.leeftijd = +f1.leeftijd.value || 0;
    if (s.voor === 'kind' && !s.kindnaam) return meld('1', 'Vul de voornaam van je kind in.');
    if (s.voor === 'kind' && !s.leeftijd) return meld('1', 'Kies de leeftijd van je kind.');
    if (!s.naam) return meld('1', 'Vul je voornaam in.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.mail)) return meld('1', 'Vul een geldig e-mailadres in, dan krijg je de bevestiging.');
    if (s.mobiel && s.mobiel.replace(/\D/g, '').length < 10) return meld('1', 'Dit mobiele nummer lijkt niet compleet. Laat het leeg of vul het hele nummer in.');
    meld('1');
    bouwStap2();
    toon('2');
  });

  /* ---------- stap 2 ---------- */
  var f2 = stappen['2'];
  function beschikbaar() {
    return VOLGORDE.filter(function (k) {
      var l = LES[k];
      if (s.voor === 'kind') return l.voor === 'beide' || (l.voor === 'kind' && s.leeftijd >= l.min && s.leeftijd <= l.max);
      if (l.voor !== 'zelf' && l.voor !== 'beide') return false;
      if (l.ervaring && s.ervaring === 'geen') return false;
      return true;
    });
  }
  function bouwStap2() {
    var lijst = beschikbaar();
    if (!s.les || lijst.indexOf(s.les) < 0) s.les = voorkeur && lijst.indexOf(voorkeur) > -1 ? voorkeur : lijst[0];
    $('[data-lessen]', f2).innerHTML = lijst.map(function (k) {
      var sub = LES[k].intake ? 'Intake op afspraak' : Z.rooster.filter(function (r) { return r[3] === k; }).length + 'x per week';
      return '<label class="keuze"><input type="radio" name="les" value="' + k + '"' + (k === s.les ? ' checked' : '') + '><span>' + Z.lesnaam[k] + (k === 'special' || k === 'pt' ? ' (intake)' : '') + '<small>' + sub + '</small></span></label>';
    }).join('');
    bouwMomenten();
  }
  function bouwMomenten() {
    $('[data-lesuitleg]', f2).textContent = roosterZin(s.les);
    $('[data-momentlabel]', f2).textContent = LES[s.les].intake ? 'Kies een voorstel voor je intake' : 'Kies een moment voor ' + Z.lesnaam[s.les];
    $('[data-momenten]', f2).innerHTML = momentHtml(momenten(s.les, 10), 'moment', s.moment);
  }
  f2.addEventListener('change', function (e) {
    if (e.target.name === 'les') { s.les = e.target.value; s.moment = null; bouwMomenten(); meld('2'); }
    if (e.target.name === 'moment') { s.moment = e.target.value; meld('2'); }
  });
  f2.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!s.moment) return meld('2', 'Kies een moment voor je proefles.');
    var d = s.moment.split('|'); s.start = d[0]; s.eind = d[1];
    bouwStap3();
    toon('3');
  });

  /* ---------- stap 3 ---------- */
  var f3 = stappen['3'];
  var ERV = { geen: 'Nog nooit', beetje: 'Een beetje', veel: 'Veel, of wedstrijden' };
  function rij(dt, dd) { return '<div><dt>' + dt + '</dt><dd>' + esc(dd) + '</dd></div>'; }
  function bouwStap3() {
    var b = lees(s.start), e = lees(s.eind);
    $('[data-samenvatting]', f3).innerHTML =
      rij('Voor', s.voor === 'kind' ? s.kindnaam + ' (' + s.leeftijd + ' jaar)' : s.naam) +
      rij('Les', Z.lesnaam[s.les] + (LES[s.les].intake ? ', intake' : '')) +
      rij('Moment', datumLang(b) + ', ' + uur(b) + '-' + uur(e)) +
      (s.voor === 'zelf' ? rij('Ervaring', ERV[s.ervaring]) : '') +
      rij('Contact', s.mail + (s.mobiel ? ', ' + s.mobiel : ''));
    $('[data-ouder]', f3).hidden = s.voor !== 'kind';
  }
  f3.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f3.gezond.checked) return meld('3', 'Vink aan dat je gezond genoeg bent om te sporten, of overleg eerst met Zacky.');
    if (s.voor === 'kind' && !f3.ouder.checked) return meld('3', 'Vink aan dat je als ouder of verzorger toestemming geeft.');
    meld('3');
    s.geboekt = lokaal(new Date());
    bewaar();
    document.querySelectorAll('[data-mijn]').forEach(function (a) { a.hidden = false; });
    bouwKlaar('nieuw');
    toon('klaar');
  });
  root.querySelectorAll('[data-terug]').forEach(function (k) {
    k.addEventListener('click', function () { toon(k.closest('[data-stap]').dataset.stap === '3' ? '2' : '1'); });
  });

  /* ---------- klaar: Mijn proefles ---------- */
  var klaar = stappen.klaar;
  function ics() {
    var b = lees(s.start), e = lees(s.eind);
    function f(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
    var nu = new Date();
    var stamp = nu.getUTCFullYear() + twee(nu.getUTCMonth() + 1) + twee(nu.getUTCDate()) + 'T' + twee(nu.getUTCHours()) + twee(nu.getUTCMinutes()) + '00Z';
    var tekst = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zadero Training//Proefles//NL', 'BEGIN:VEVENT',
      'UID:proefles-' + f(b) + '@zaderotraining.nl', 'DTSTAMP:' + stamp, 'DTSTART:' + f(b), 'DTEND:' + f(e),
      'SUMMARY:Proefles ' + Z.lesnaam[s.les] + ' bij Zadero Training',
      'LOCATION:Zadero Training\\, Veldweg 6N\\, 5321 JE Hedel',
      'DESCRIPTION:Neem sportkleding en een flesje water mee. Vragen? App Zacky op ' + Z.tel + '.',
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Over twee uur je proefles bij Zadero', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(tekst);
  }
  function mails() {
    var b = lees(s.start);
    var les = Z.lesnaam[s.les];
    var dag = datumLang(b), t = uur(b);
    var voor = s.voor === 'kind' ? s.kindnaam : 'je';
    var lijst = [
      ['Direct', (s.voor === 'kind' ? 'De proefles van ' + s.kindnaam + ' staat: ' : 'Je proefles staat: ') + les + ' op ' + dag,
        'Hoi ' + s.naam + ', leuk dat ' + (s.voor === 'kind' ? s.kindnaam + ' komt' : 'je komt') + '! De proefles ' + les + ' is op ' + dag + ' om ' + t + ', aan de Veldweg 6N in Hedel. Zacky bevestigt het via WhatsApp.',
        ['Zet in agenda', 'Verplaatsen', 'Route']],
      ['24 uur vooraf', 'Morgen ' + (s.voor === 'kind' ? 'de proefles van ' + s.kindnaam : 'je proefles') + ' bij Zadero',
        'Morgen om ' + t + ' staat ' + les + ' klaar. Neem sportkleding en een flesje water mee. Lukt het niet? Verplaats of annuleer met één klik.',
        ['Verplaatsen', 'Annuleren']],
      [s.mobiel ? '2 uur vooraf, WhatsApp' : '2 uur vooraf', 'Over twee uur: ' + les + ' om ' + t,
        'Tot zo! Je vindt Zadero aan de Veldweg 6N in Hedel. Kom een paar minuten eerder, dan maak je rustig kennis met Zacky.',
        ['Route']],
      ['De dag erna', 'Hoe was ' + (s.voor === 'kind' ? 'de proefles van ' + s.kindnaam : 'je proefles') + '?',
        'Hopelijk smaakte het naar meer. Wil je verder? Kies een abonnement vanaf ' + (s.voor === 'kind' ? '€ 25,50' : '€ 29,50') + ' per maand. Twijfel je nog welke les past? App Zacky.',
        ['Bekijk de tarieven', 'App Zacky']]
    ];
    void voor;
    return lijst.map(function (m, i) {
      return '<details' + (i === 0 ? ' open' : '') + '><summary><span class="mail-moment">' + m[0] + '</span><span class="mail-onderwerp">' + esc(m[1]) + '</span></summary><div class="mail-tekst"><p>' + esc(m[2]) + '</p><div class="mail-knoppen">' + m[3].map(function (k) { return '<span>' + k + '</span>'; }).join('') + '</div></div></details>';
    }).join('');
  }
  function bouwKlaar(stand) {
    var b = lees(s.start), e = lees(s.eind);
    $('[data-klaarkop]', klaar).textContent = stand === 'terug' ? 'Je proefles staat al' : stand === 'verplaatst' ? 'Je proefles is verplaatst' : 'Je proefles staat';
    $('[data-t-dag]', klaar).textContent = DAG[b.getDay()];
    $('[data-t-nr]', klaar).textContent = b.getDate();
    $('[data-t-maand]', klaar).textContent = MAAND[b.getMonth()];
    $('[data-t-les]', klaar).textContent = Z.lesnaam[s.les] + (LES[s.les].intake ? ' (intake)' : '');
    $('[data-t-tijd]', klaar).textContent = uur(b) + '-' + uur(e) + ' uur';
    $('[data-t-wie]', klaar).textContent = s.voor === 'kind' ? 'Voor ' + s.kindnaam + ', ' + s.leeftijd + ' jaar' : 'Voor ' + s.naam;
    $('[data-ics]', klaar).setAttribute('href', ics());
    $('[data-wa]', klaar).setAttribute('href', Z.wa + '?text=' + encodeURIComponent('Hoi Zacky, ik heb een proefles gepland: ' + Z.lesnaam[s.les] + ' op ' + datumLang(b) + ' om ' + uur(b) + (s.voor === 'kind' ? ', voor ' + s.kindnaam + ' (' + s.leeftijd + ' jaar)' : '') + '. Groet, ' + s.naam));
    $('[data-mails]', klaar).innerHTML = mails();
    $('[data-verplaats]', klaar).hidden = true;
    var m = $('[data-klaarmelding]', klaar);
    m.hidden = stand !== 'verplaatst';
    if (stand === 'verplaatst') m.textContent = 'Verplaatst naar ' + datumLang(b) + ' om ' + uur(b) + '.';
    annuleerStand(false);
  }
  /* verplaatsen */
  var nieuw = null;
  $('[data-verplaatsknop]', klaar).addEventListener('click', function () {
    var paneel = $('[data-verplaats]', klaar);
    var lijst = momenten(s.les, 10).filter(function (t) { return lokaal(t[0]) !== s.start; });
    $('[data-verplaatsmomenten]', klaar).innerHTML = momentHtml(lijst, 'nieuwmoment', null);
    nieuw = null;
    paneel.hidden = false;
  });
  $('[data-verplaatsmomenten]', klaar).addEventListener('change', function (e) { nieuw = e.target.value; });
  $('[data-verplaatsdicht]', klaar).addEventListener('click', function () { $('[data-verplaats]', klaar).hidden = true; });
  $('[data-verplaatsok]', klaar).addEventListener('click', function () {
    if (!nieuw) return;
    var d = nieuw.split('|'); s.start = d[0]; s.eind = d[1]; s.moment = nieuw;
    bewaar();
    bouwKlaar('verplaatst');
  });
  /* annuleren in twee klikken, zonder pop-up */
  var annuleer = $('[data-annuleer]', klaar);
  var annuleerTekst = annuleer.innerHTML;
  function annuleerStand(zeker) {
    annuleer.dataset.zeker = zeker ? '1' : '';
    annuleer.innerHTML = zeker ? 'Zeker weten? Klik nog een keer' : annuleerTekst;
  }
  annuleer.addEventListener('click', function () {
    if (!annuleer.dataset.zeker) { annuleerStand(true); return; }
    try { localStorage.removeItem(SLEUTEL); } catch (e) { /* niets */ }
    document.querySelectorAll('[data-mijn]').forEach(function (a) { a.hidden = true; });
    s = { voor: s.voor, naam: s.naam, mail: s.mail, mobiel: s.mobiel, ervaring: s.ervaring, kindnaam: s.kindnaam, leeftijd: s.leeftijd };
    f3.reset();
    toon('1');
    meld('1', 'Je proefles is geannuleerd. Wil je een ander moment? Kies hieronder opnieuw.');
    $('[data-melding]', f1).classList.add('goed');
  });

  /* ---------- terugkomen: bestaande proefles tonen ---------- */
  try {
    var oud = JSON.parse(localStorage.getItem(SLEUTEL) || 'null');
    if (oud && oud.start && lees(oud.start) > new Date()) {
      s = oud;
      bouwKlaar('terug');
      Object.keys(stappen).forEach(function (k) { stappen[k].hidden = k !== 'klaar'; });
      root.querySelector('.planner-stappen').hidden = true;
    } else if (oud) {
      localStorage.removeItem(SLEUTEL);
    }
  } catch (e) { /* geen opslag beschikbaar */ }
})();
