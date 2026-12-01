/* De Nevernorm-websitescan: zoekt het bedrijf of het webadres, laat de server meten
   en bouwt het rapport. Alle cijfers komen uit de meting; er wordt niets verzonnen. */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ico = function (n) { return '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"/></svg>'; };
  var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var API = 'api/scan';
  var form = $('#scan-form'); if (!form) return;
  var invoer = $('#scan-invoer'), lijst = $('#scan-suggesties'), fout = $('#scan-fout');
  var start = $('#scan-start'), bezig = $('#scan-bezig'), rapport = $('#scan-rapport'), aanvraag = $('#scan-aanvraag');
  var suggesties = [], actief = -1, timer = null, volg = 0;

  var isAdres = function (t) { return /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}(\/\S*)?$/i.test(t.trim()); };
  function haal(par, ms) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, ms || 20000);
    return fetch(API + '?' + par, { signal: stop.signal }).then(function (r) {
      clearTimeout(t);
      return r.json().then(function (d) { d._status = r.status; return d; });
    });
  }
  function meld(tekst) { fout.innerHTML = tekst; fout.hidden = !tekst; }

  /* ---------- suggesties ---------- */
  function toonSuggesties() {
    lijst.innerHTML = '';
    suggesties.forEach(function (s, i) {
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = 'sug-' + i;
      li.innerHTML = '<b>' + esc(s.naam) + '</b><span>' + esc(s.adres) + '</span>';
      li.addEventListener('mousedown', function (e) { e.preventDefault(); kies(s); });
      lijst.appendChild(li);
    });
    lijst.hidden = !suggesties.length; actief = -1;
  }
  function zoek(q, daarna) {
    var nr = ++volg;
    haal('actie=suggest&q=' + encodeURIComponent(q), 7000).then(function (d) {
      if (nr !== volg) return;
      suggesties = d.suggesties || []; toonSuggesties(); if (daarna) daarna();
    }).catch(function () { suggesties = []; toonSuggesties(); if (daarna) daarna(true); });
  }
  invoer.addEventListener('input', function () {
    meld(''); clearTimeout(timer);
    var q = invoer.value.trim();
    if (q.length < 3 || isAdres(q)) { suggesties = []; toonSuggesties(); return; }
    timer = setTimeout(function () { zoek(q); }, 260);
  });
  invoer.addEventListener('keydown', function (e) {
    if (lijst.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      actief = (actief + (e.key === 'ArrowDown' ? 1 : -1) + suggesties.length) % suggesties.length;
      [].forEach.call(lijst.children, function (li, i) { li.classList.toggle('actief', i === actief); });
      invoer.setAttribute('aria-activedescendant', 'sug-' + actief);
    } else if (e.key === 'Escape') { lijst.hidden = true; }
  });
  invoer.addEventListener('blur', function () { setTimeout(function () { lijst.hidden = true; }, 150); });
  invoer.addEventListener('focus', function () { if (suggesties.length) lijst.hidden = false; });
  function kies(s) { invoer.value = s.naam; lijst.hidden = true; scan({ id: s.id, naam: s.naam, adres: s.adres }); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = invoer.value.trim(); if (!q) return;
    if (isAdres(q)) return scan({ url: q.replace(/^https?:\/\//i, '').replace(/\/$/, '') });
    if (actief >= 0 && suggesties[actief]) return kies(suggesties[actief]);
    if (suggesties.length === 1) return kies(suggesties[0]);
    if (suggesties.length) { lijst.hidden = false; return meld('Kies je bedrijf uit de lijst, of typ je webadres (bijvoorbeeld jouwzaak.nl).'); }
    zoek(q, function (mis) {
      if (suggesties.length === 1) return kies(suggesties[0]);
      if (suggesties.length) { lijst.hidden = false; return meld('Kies je bedrijf uit de lijst.'); }
      meld(mis ? 'De scan is nu niet bereikbaar. Typ je webadres (bijvoorbeeld jouwzaak.nl) of probeer het zo nog eens.' : 'We vinden dit bedrijf niet op Google. Typ je webadres, bijvoorbeeld jouwzaak.nl.');
    });
  });

  /* ---------- de scan ---------- */
  var STAPPEN = [['vind', 'Je website opzoeken'], ['lees', 'Homepage lezen'], ['zoek', 'Vindbaarheid in Google en AI'], ['klik', 'Knoppen, contact en vertrouwen'], ['snel', 'Snelheid meten op mobiel']];
  function zetStap(naam, staat, tekst) {
    var li = $('[data-stap="' + naam + '"]'); if (!li) return;
    li.className = staat; if (tekst) $('span', li).textContent = tekst;
  }
  var wacht = function (ms) { return new Promise(function (r) { setTimeout(r, rustig ? 0 : ms); }); };

  function scan(doel) {
    meld(''); start.hidden = true; rapport.hidden = true; aanvraag.hidden = true; bezig.hidden = false;
    $('#bezig-naam').textContent = doel.naam || doel.url;
    $('#bezig-scherm').innerHTML = '<span class="straal"></span>';
    $('#bezig-lijst').innerHTML = STAPPEN.map(function (s) { return '<li data-stap="' + s[0] + '" class="wacht"><i aria-hidden="true">' + ico('vink') + '</i><span>' + s[1] + '</span></li>'; }).join('');
    window.scrollTo({ top: 0, behavior: rustig ? 'auto' : 'smooth' });
    zetStap('vind', 'loopt');
    var par = doel.id ? 'id=' + encodeURIComponent(doel.id) : 'url=' + encodeURIComponent(doel.url);
    var pProfiel = doel.id ? haal('actie=profiel&' + par, 12000).catch(function () { return null; }) : Promise.resolve(null);
    var pInhoud = haal('actie=inhoud&' + par, 25000);
    var pMeting = haal('actie=meting&' + par, 62000).catch(function () { return { gemeten: false }; });
    pMeting.then(function (m) { if (m && m.screenshot) $('#bezig-scherm').innerHTML = '<img src="' + m.screenshot + '" alt=""><span class="straal"></span>'; });

    Promise.all([pProfiel, pInhoud, wacht(900)]).then(function (r) {
      var profiel = r[0] && r[0]._status === 200 ? r[0] : null, inhoud = r[1];
      if (inhoud._status === 429) throw new Error('vaak');
      if (inhoud._status !== 200) throw new Error('api');
      if (inhoud.heeftSite === false) {
        zetStap('vind', 'mis', 'Geen website gevonden');
        return wacht(700).then(function () { toonGeenSite(doel, profiel); });
      }
      zetStap('vind', 'klaar', 'Website gevonden: ' + (inhoud.host || '')); zetStap('lees', 'loopt');
      return wacht(700).then(function () {
        zetStap('lees', inhoud.bereikbaar ? 'klaar' : 'mis', inhoud.bereikbaar ? 'Homepage gelezen' : 'Homepage niet te lezen'); zetStap('zoek', 'loopt');
        return wacht(800);
      }).then(function () { zetStap('zoek', 'klaar'); zetStap('klik', 'loopt'); return wacht(800); })
        .then(function () { zetStap('klik', 'klaar'); zetStap('snel', 'loopt'); return pMeting; })
        .then(function (meting) {
          zetStap('snel', meting && meting.gemeten ? 'klaar' : 'mis', meting && meting.gemeten ? 'Snelheid gemeten' : 'Snelheid niet te meten');
          return wacht(600).then(function () { toonRapport(doel, profiel, inhoud, meting || { gemeten: false }); });
        });
    }).catch(function (e) {
      bezig.hidden = true; start.hidden = false;
      meld(e && e.message === 'vaak' ? 'Je hebt net veel scans gedaan. Wacht een paar minuten en probeer het opnieuw.'
        : 'De scan is nu niet bereikbaar. Probeer het zo nog eens, of <a href="contact.html">vraag direct je gratis concept aan</a>.');
    });
  }

  /* ---------- scores en bevindingen ---------- */
  function beoordeel(i, m) {
    var b = [], zet = function (pijler, staat, titel, uitleg, gewicht) { b.push({ pijler: pijler, staat: staat, titel: titel, uitleg: uitleg, gewicht: gewicht || 1 }); };
    var s = (m && m.scores) || {}, lees = i && i.bereikbaar;

    /* snelheid */
    var snel = m.gemeten ? s.snelheid : null;
    if (m.gemeten) {
      if (snel >= 90) zet('snel', 'goed', 'Je site laadt snel op mobiel', 'Google geeft ' + snel + ' van de 100. Bezoekers hoeven niet te wachten.');
      else if (snel >= 50) zet('snel', 'matig', 'Je site laadt matig op mobiel', 'Google geeft ' + snel + ' van de 100. Elke seconde wachten kost je bezoekers.', 6);
      else zet('snel', 'mis', 'Je site laadt traag op mobiel', 'Google geeft ' + snel + ' van de 100. Een groot deel van je bezoekers haakt af voordat de pagina er staat.', 10);
      if (m.lcpMs != null) {
        if (m.lcpMs <= 2500) zet('snel', 'goed', 'Het belangrijkste beeld staat er in ' + m.lcp, 'Google rekent tot 2,5 seconde als goed.');
        else zet('snel', m.lcpMs > 4000 ? 'mis' : 'matig', 'Het duurt ' + m.lcp + ' voor je pagina er staat', 'Google rekent tot 2,5 seconde als goed. Daarboven klikt men weg.', m.lcpMs > 4000 ? 7 : 4);
      }
      if (m.clsWaarde != null) zet('snel', m.clsWaarde <= 0.1 ? 'goed' : 'matig', m.clsWaarde <= 0.1 ? 'De pagina blijft rustig staan' : 'De pagina verspringt tijdens het laden', m.clsWaarde <= 0.1 ? 'Niets schuift weg terwijl je leest of klikt.' : 'Knoppen en tekst schuiven weg terwijl de bezoeker wil klikken. Dat voelt slordig.', 2);
      if (m.gewichtKb) zet('snel', m.gewichtKb <= 1600 ? 'goed' : m.gewichtKb <= 4000 ? 'matig' : 'mis', 'Je homepage weegt ' + (m.gewichtKb / 1024).toFixed(1).replace('.', ',') + ' MB', m.gewichtKb <= 1600 ? 'Licht genoeg voor een trage verbinding.' : 'Dat is zwaar voor mobiel internet. Meestal zijn het foto\'s die te groot zijn opgeslagen.', m.gewichtKb > 4000 ? 5 : 3);
      if (m.beeldformaat === false) zet('snel', 'matig', 'Je foto\'s staan in een oud formaat', 'Moderne formaten zijn tot de helft lichter, zonder zichtbaar verschil.', 2);
    } else zet('snel', 'matig', 'Snelheid niet gemeten', 'Google kon je site nu niet doormeten. Dat gebeurt soms bij een trage of afgeschermde site.', 1);

    /* vindbaarheid */
    var vind = null;
    if (lees) {
      var p = 0;
      if (i.noindex) zet('zoek', 'mis', 'Je site vraagt Google om hem niet te tonen', 'Er staat een noindex-instelling op je homepage. Zo kom je niet in de zoekresultaten.', 10);
      if (i.titelLengte >= 15 && i.titelLengte <= 65) { p += 13; zet('zoek', 'goed', 'Je paginatitel is in orde', '"' + i.titel + '"'); }
      else if (!i.titelLengte) zet('zoek', 'mis', 'Je homepage heeft geen titel', 'De titel is de blauwe regel in Google. Zonder titel weet Google niet waar je voor gevonden wilt worden.', 8);
      else { p += 6; zet('zoek', 'matig', i.titelLengte > 65 ? 'Je paginatitel is te lang' : 'Je paginatitel is erg kort', '"' + i.titel + '" (' + i.titelLengte + ' tekens). Ideaal: wat je doet en waar, in 50 tot 60 tekens.', 3); }
      if (i.beschrijvingLengte >= 50 && i.beschrijvingLengte <= 175) { p += 12; zet('zoek', 'goed', 'Je omschrijving voor Google staat er', 'Dit is de tekst onder je titel in de zoekresultaten.'); }
      else if (!i.beschrijvingLengte) zet('zoek', 'mis', 'Geen omschrijving voor Google', 'Google verzint nu zelf de tekst onder je titel. Je mist de kans om de zoeker te overtuigen.', 6);
      else { p += 6; zet('zoek', 'matig', 'Je omschrijving heeft niet de goede lengte', i.beschrijvingLengte + ' tekens. Ideaal is 120 tot 160.', 2); }
      if (i.h1Aantal === 1) { p += 10; zet('zoek', 'goed', 'Eén duidelijke hoofdkop', '"' + i.h1[0] + '"'); }
      else if (!i.h1Aantal) zet('zoek', 'mis', 'Je homepage heeft geen hoofdkop', 'Zoekmachines en bezoekers zien niet in één oogopslag wat je doet.', 5);
      else { p += 5; zet('zoek', 'matig', i.h1Aantal + ' hoofdkoppen op één pagina', 'Eén hoofdkop vertelt Google waar de pagina over gaat. Meer maakt het onduidelijk.', 2); }
      if (i.bedrijfsdata) { p += 13; zet('zoek', 'goed', 'Je bedrijfsgegevens zijn leesbaar voor zoekmachines', 'Google en AI-zoekmachines kunnen je adres en aanbod herkennen.'); }
      else zet('zoek', 'mis', 'Je bedrijfsgegevens zijn onzichtbaar voor Google en AI', 'Er staat geen gestructureerde bedrijfsinformatie in je site. Daardoor kom je minder snel naar voren in Google en in antwoorden van ChatGPT.', 6);
      if (i.sitemap) { p += 8; zet('zoek', 'goed', 'Je site heeft een sitemap', 'Zoekmachines vinden al je pagina\'s.'); } else zet('zoek', 'matig', 'Geen sitemap gevonden', 'Een sitemap helpt Google om al je pagina\'s te vinden.', 2);
      if (i.woorden >= 250) { p += 9; zet('zoek', 'goed', 'Genoeg tekst op je homepage', 'Ongeveer ' + i.woorden + ' woorden. Google heeft iets om te lezen.'); }
      else zet('zoek', i.woorden < 100 ? 'mis' : 'matig', 'Weinig tekst op je homepage', 'Ongeveer ' + i.woorden + ' woorden. Google en AI-zoekmachines begrijpen dan slecht wat je aanbiedt.', i.woorden < 100 ? 5 : 3);
      if (i.beelden) { var deel = 1 - i.zonderAlt / i.beelden; p += Math.round(7 * deel); if (deel < 0.6) zet('zoek', 'matig', i.zonderAlt + ' van je ' + i.beelden + ' beelden hebben geen omschrijving', 'Zonder omschrijving zien zoekmachines niet wat er op je foto\'s staat.', 2); } else p += 4;
      if (i.deelbeeld) { p += 6; } else zet('zoek', 'matig', 'Geen deelbeeld ingesteld', 'Deel je je site in WhatsApp of op social, dan verschijnt er geen foto bij de link.', 2);
      if (i.taal) p += 4;
      if (i.aiGeblokkeerd) zet('zoek', 'mis', 'Je site blokkeert AI-zoekmachines', 'In je robots.txt staat dat ChatGPT of andere AI-zoekers je site niet mogen lezen. Zo noemen ze je ook niet.', 5); else { p += 7; if (i.robots) zet('zoek', 'goed', 'AI-zoekmachines mogen je site lezen', 'ChatGPT en vergelijkbare zoekers worden niet geblokkeerd.'); }
      if (i.faqdata) p += 4; if (i.llms) p += 2;
      p = Math.min(100, Math.round(p * 100 / 95));
      if (i.noindex) p = Math.min(p, 20);
      vind = s.seo != null ? Math.round(p * 0.65 + s.seo * 0.35) : p;
    }

    /* conversie */
    var conv = null;
    if (lees) {
      var c = 0;
      if (i.knoppen >= 3) { c += 25; zet('klik', 'goed', i.knoppen + ' actieknoppen op je homepage', 'Bezoekers weten wat de volgende stap is' + (i.knopVoorbeelden.length ? ', zoals "' + i.knopVoorbeelden[0] + '".' : '.')); }
      else if (i.knoppen) { c += 12; zet('klik', 'matig', 'Maar ' + i.knoppen + ' actieknop' + (i.knoppen > 1 ? 'pen' : '') + ' op je homepage', 'Wie verder scrolt, komt geen knop meer tegen om contact op te nemen of te bestellen.', 5); }
      else zet('klik', 'mis', 'Geen enkele actieknop op je homepage', 'Je site vertelt wat je doet, maar vraagt de bezoeker nergens om iets te doen. Dat kost direct klanten.', 10);
      if (i.formulier) { c += 15; zet('klik', 'goed', 'Er staat een formulier op je homepage', 'Bezoekers kunnen direct iets aanvragen.'); } else zet('klik', 'matig', 'Geen formulier op je homepage', 'Wie niet wil bellen, kan niets achterlaten.', 3);
      if (i.bellen) { c += 15; zet('klik', 'goed', 'Je telefoonnummer is klikbaar', 'Op mobiel belt een bezoeker je met één tik.'); } else zet('klik', 'mis', 'Je telefoonnummer is niet klikbaar', 'Op mobiel moet een bezoeker je nummer overtypen. De meesten doen dat niet.', 6);
      if (i.whatsapp) { c += 12; zet('klik', 'goed', 'WhatsApp-knop aanwezig', 'De laagste drempel om contact op te nemen.'); } else zet('klik', 'matig', 'Geen WhatsApp-knop', 'Veel klanten appen liever dan dat ze bellen.', 4);
      if (i.reviews) { c += 15; zet('klik', 'goed', 'Je laat reviews zien', 'Nieuwe bezoekers zien dat anderen je vertrouwen.'); } else zet('klik', 'mis', 'Geen reviews op je homepage', 'Je bewijs staat op Google, maar niet op je eigen site. Daar moet het overtuigen.', 7);
      if (i.meten) { c += 8; } else zet('klik', 'matig', 'Je meet je bezoekers niet', 'Er staat geen statistiekentool op je site. Je weet dus niet wat werkt.', 3);
      if (i.mail) c += 5; if (i.socials.length) c += 5;
      conv = Math.min(100, c);
    }

    /* mobiel en techniek */
    var mob = null;
    if (i && (lees || i.https != null)) {
      var t = 0, max = 0;
      max += 22; if (i.https) { t += 22; zet('mobiel', 'goed', 'Je site is beveiligd (https)', 'Bezoekers krijgen geen waarschuwing in hun browser.'); } else zet('mobiel', 'mis', 'Je site is niet beveiligd', 'Browsers tonen "niet veilig" naast je adres. Dat jaagt bezoekers weg.', 9);
      if (lees) {
        max += 22; if (i.viewport) { t += 22; zet('mobiel', 'goed', 'Je site past zich aan op mobiel', 'De pagina schaalt mee met het scherm.'); } else zet('mobiel', 'mis', 'Je site is niet gemaakt voor mobiel', 'Op een telefoon moet je inzoomen om iets te lezen. De meeste bezoekers komen juist via mobiel.', 9);
        max += 6; if (i.favicon) t += 6;
        max += 10; if (i.privacy) t += 10; else zet('mobiel', 'matig', 'Geen privacyverklaring gevonden', 'Die is verplicht zodra je gegevens vraagt, bijvoorbeeld via een formulier.', 2);
        if (i.jaar && i.jaar < new Date().getFullYear() - 1) zet('mobiel', 'matig', 'Onderaan je site staat nog ' + i.jaar, 'Een oud jaartal geeft de indruk dat de zaak stilstaat.', 3);
        if (i.bouwer && /Wix|Jimdo|Webnode|Weebly|GoDaddy|Squarespace/.test(i.bouwer)) zet('mobiel', 'matig', 'Gebouwd met ' + i.bouwer, 'Een bouwpakket werkt, maar je deelt je ontwerp met duizenden andere sites.', 3);
      }
      if (m.gemeten) {
        if (s.toegankelijk != null) { max += 20; t += s.toegankelijk * 0.2; if (s.toegankelijk < 80) zet('mobiel', 'matig', 'Niet iedereen kan je site goed gebruiken', 'Google geeft ' + s.toegankelijk + ' van de 100 voor toegankelijkheid.', 3); }
        if (s.techniek != null) { max += 20; t += s.techniek * 0.2; if (s.techniek < 80) zet('mobiel', 'matig', 'Technische slordigheden gevonden', 'Google geeft ' + s.techniek + ' van de 100 voor techniek.', 3); }
        if (m.contrast === false) zet('mobiel', 'matig', 'Tekst is op plekken slecht leesbaar', 'Het contrast tussen tekst en achtergrond is te laag.', 3);
        if (m.tikdoelen === false) zet('mobiel', 'matig', 'Knoppen zijn te klein voor een duim', 'Op mobiel tikken bezoekers ernaast.', 3);
      }
      mob = max ? Math.round(t * 100 / max) : null;
    }

    var delen = [[snel, 0.3], [vind, 0.25], [conv, 0.3], [mob, 0.15]].filter(function (x) { return x[0] != null; });
    var som = delen.reduce(function (a, x) { return a + x[1]; }, 0);
    var totaal = delen.length ? Math.round(delen.reduce(function (a, x) { return a + x[0] * x[1]; }, 0) / som) : null;
    return { totaal: totaal, snel: snel, zoek: vind, klik: conv, mobiel: mob, bevindingen: b };
  }

  var PIJLERS = [['snel', 'Snelheid', 'bliksem', 'Hoe snel staat je site er op een telefoon?'], ['zoek', 'Vindbaarheid', 'zoek', 'Vinden Google en AI-zoekmachines je?'], ['klik', 'Conversie', 'klik', 'Maakt je site van bezoekers klanten?'], ['mobiel', 'Mobiel en techniek', 'mobiel', 'Werkt het veilig en op elk scherm?']];
  function oordeel(n) {
    if (n == null) return ['Niet te meten', 'We konden je site niet lezen.'];
    if (n >= 85) return ['Never the norm.', 'Je site staat er goed voor. Dat zeggen we niet vaak.'];
    if (n >= 65) return ['Je steekt erbovenuit.', 'De basis klopt. Met een paar gerichte ingrepen haal je er meer klanten uit.'];
    if (n >= 45) return ['Je doet mee. Meer niet.', 'Je site werkt, maar valt niet op en laat klanten lopen.'];
    return ['Je verdwijnt in de massa.', 'Je site doet je zaak tekort. Offline ben je meer waard dan dit.'];
  }
  var klasse = function (n) { return n == null ? 'leeg' : n >= 75 ? 'hoog' : n >= 50 ? 'midden' : 'laag'; };
  var STAAT = { goed: ['vink', 'In orde'], matig: ['plus', 'Kan beter'], mis: ['kruis', 'Kost je klanten'] };

  function toonRapport(doel, profiel, inhoud, meting) {
    var u = beoordeel(inhoud, meting), o = oordeel(u.totaal);
    var naam = (profiel && profiel.naam) || doel.naam || inhoud.host || doel.url, host = inhoud.host || (profiel && profiel.siteHost) || doel.url || '';
    var missers = u.bevindingen.filter(function (x) { return x.staat !== 'goed'; }).sort(function (a, c) { return c.gewicht - a.gewicht; });
    var top = missers.slice(0, 3);
    var datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
    var h = '<div class="wrap">';
    h += '<div class="rapport-kop"><div class="toestel"><div class="scherm">' + (meting.screenshot ? '<img src="' + meting.screenshot + '" alt="Je homepage op een telefoon">' : '<span class="geen-beeld">Geen beeld van je site beschikbaar</span>') + '</div></div>';
    h += '<div class="rapport-uitslag"><span class="sticker roze">Scanrapport · ' + esc(datum) + '</span><p class="wie"><b>' + esc(naam) + '</b>' + (host && host !== naam ? ' <span>' + esc(host) + '</span>' : '') + '</p>';
    h += '<p class="score ' + klasse(u.totaal) + '"><b data-score="' + (u.totaal == null ? '' : u.totaal) + '">' + (u.totaal == null ? '?' : u.totaal) + '</b><span>van de 100</span></p>';
    h += '<h1>' + esc(o[0]) + '</h1><p class="lead">' + esc(o[1]) + '</p>';
    if (profiel && profiel.score) h += '<p class="reputatie">' + ico('ster') + '<b>' + String(profiel.score).replace('.', ',') + '</b> op Google, uit ' + profiel.aantal + ' reviews' + (inhoud.bereikbaar && !inhoud.reviews ? '. <em>Op je site zie je daar niets van terug.</em>' : '.') + '</p>';
    h += '<a class="knop groot" href="#scan-aanvraag">Vraag je gratis concept aan ' + ico('pijl') + '</a></div></div>';

    h += '<ul class="pijlers">' + PIJLERS.map(function (p) {
      var n = u[p[0]];
      return '<li class="' + klasse(n) + '"><a href="#b-' + p[0] + '"><span class="pijler-kop">' + ico(p[2]) + '<span class="label">' + p[1] + '</span></span><b>' + (n == null ? 'n.b.' : n) + '</b><i style="--w:' + (n || 0) + '%"></i><span class="vraagregel">' + p[3] + '</span></a></li>';
    }).join('') + '</ul>';

    var waarden = [];
    if (meting.gemeten) { if (meting.lcp) waarden.push(['Grootste beeld zichtbaar', meting.lcp]); if (meting.fcp) waarden.push(['Eerste beeld', meting.fcp]); if (meting.tbt) waarden.push(['Geblokkeerd', meting.tbt]); if (meting.gewichtKb) waarden.push(['Gewicht', (meting.gewichtKb / 1024).toFixed(1).replace('.', ',') + ' MB']); }
    if (inhoud.bouwer) waarden.push(['Gebouwd met', inhoud.bouwer]);
    if (inhoud.woorden) waarden.push(['Woorden op home', String(inhoud.woorden)]);
    if (waarden.length) h += '<dl class="waardenrij">' + waarden.map(function (w) { return '<div><dt>' + esc(w[0]) + '</dt><dd>' + esc(w[1]) + '</dd></div>'; }).join('') + '</dl>';

    if (top.length) {
      h += '<div class="lekken"><div class="sectiekop"><span class="sticker papier">De grootste lekken</span><h2>Hier laat je <span class="roze">klanten lopen.</span></h2></div><ol>' + top.map(function (x, i) {
        return '<li><span class="nr" aria-hidden="true">0' + (i + 1) + '</span><h3>' + esc(x.titel) + '</h3><p>' + esc(x.uitleg) + '</p></li>';
      }).join('') + '</ol></div>';
    }

    h += '<div class="bevindingen"><div class="sectiekop"><span class="sticker roze">Het hele rapport</span><h2>Alles wat we <span class="roze">vonden.</span></h2></div>';
    PIJLERS.forEach(function (p, i) {
      var eigen = u.bevindingen.filter(function (x) { return x.pijler === p[0]; }).sort(function (a, c) { return (a.staat === 'goed') - (c.staat === 'goed') || c.gewicht - a.gewicht; });
      if (!eigen.length) return;
      var mis = eigen.filter(function (x) { return x.staat !== 'goed'; }).length;
      h += '<details class="groep" id="b-' + p[0] + '"' + (i === 0 || window.innerWidth > 860 ? ' open' : '') + '><summary><span class="groep-naam">' + ico(p[2]) + p[1] + '</span><span class="groep-stand">' + (mis ? mis + ' verbeterpunt' + (mis > 1 ? 'en' : '') : 'Alles in orde') + '</span><span class="wissel">' + ico('plus') + '</span></summary><ul>' + eigen.map(function (x) {
        return '<li class="' + x.staat + '"><span class="staat" title="' + STAAT[x.staat][1] + '">' + ico(STAAT[x.staat][0]) + '<span class="sr">' + STAAT[x.staat][1] + ': </span></span><div><b>' + esc(x.titel) + '</b><p>' + esc(x.uitleg) + '</p></div></li>';
      }).join('') + '</ul></details>';
    });
    h += '<p class="bron">Snelheid, toegankelijkheid en techniek zijn gemeten met Google PageSpeed Insights (mobiel). De rest is uitgelezen van je homepage op ' + esc(datum) + '. Een scan is een momentopname. <button type="button" class="tekstlink" id="opnieuw">Scan een andere site</button></p></div></div>';

    klaar(h, naam, host);
    var regels = ['Bedrijf: ' + naam, 'Website: ' + host, 'Totaalscore: ' + (u.totaal == null ? 'n.b.' : u.totaal) + '/100 (' + o[0] + ')'];
    PIJLERS.forEach(function (p) { regels.push(p[1] + ': ' + (u[p[0]] == null ? 'n.b.' : u[p[0]])); });
    if (profiel && profiel.score) regels.push('Google: ' + profiel.score + ' uit ' + profiel.aantal + ' reviews');
    top.forEach(function (x, i) { regels.push('Lek ' + (i + 1) + ': ' + x.titel); });
    window.NevernormScan = regels.join('\n');
    var b = $('[data-score]', rapport), doelScore = u.totaal;
    if (b && doelScore != null && !rustig) {
      var t0 = null; b.textContent = '0';
      requestAnimationFrame(function stap(t) { if (!t0) t0 = t; var q = Math.min(1, (t - t0) / 1500); b.textContent = Math.round(doelScore * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(stap); });
    }
  }

  function toonGeenSite(doel, profiel) {
    var naam = (profiel && profiel.naam) || doel.naam || '';
    var h = '<div class="wrap"><div class="rapport-kop geen"><div class="rapport-uitslag"><span class="sticker roze">Scanrapport</span><p class="wie"><b>' + esc(naam) + '</b></p>';
    h += '<p class="score laag"><b>0</b><span>van de 100</span></p><h1>Online besta je nog niet.</h1><p class="lead">Bij je Google-profiel staat geen eigen website. Wie je zoekt, komt uit bij een concurrent die er wel een heeft.</p>';
    if (profiel && profiel.score) h += '<p class="reputatie">' + ico('ster') + '<b>' + String(profiel.score).replace('.', ',') + '</b> op Google, uit ' + profiel.aantal + ' reviews. <em>Offline maak je het dus al waar.</em></p>';
    h += '<a class="knop groot" href="#scan-aanvraag">Vraag je gratis concept aan ' + ico('pijl') + '</a><p class="bron">Heb je wel een site? <button type="button" class="tekstlink" id="opnieuw">Scan hem via je webadres</button></p></div></div></div>';
    klaar(h, naam, '');
    window.NevernormScan = 'Bedrijf: ' + naam + '\nGeen website gevonden bij het Google-profiel.' + (profiel && profiel.score ? '\nGoogle: ' + profiel.score + ' uit ' + profiel.aantal + ' reviews' : '');
  }

  function klaar(html, naam, host) {
    rapport.innerHTML = html; bezig.hidden = true; rapport.hidden = false; aanvraag.hidden = false;
    var f = $('form', aanvraag);
    if (f) { if (naam && !f.elements.bedrijf.value) f.elements.bedrijf.value = naam; if (host && !f.elements.site.value) f.elements.site.value = host; }
    $('#opnieuw', rapport).addEventListener('click', function () { rapport.hidden = true; aanvraag.hidden = true; start.hidden = false; invoer.value = ''; invoer.focus(); window.scrollTo(0, 0); });
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('scroll'));
  }

  /* ---------- binnenkomst met ?q= vanaf de homepage ---------- */
  var q = (new URLSearchParams(location.search).get('q') || '').trim().slice(0, 120);
  if (q) {
    invoer.value = q;
    if (isAdres(q)) scan({ url: q.replace(/^https?:\/\//i, '').replace(/\/$/, '') });
    else zoek(q, function () { if (suggesties.length === 1) kies(suggesties[0]); else if (suggesties.length) { lijst.hidden = false; invoer.focus(); } else meld('We vinden dit bedrijf niet op Google. Typ je webadres, bijvoorbeeld jouwzaak.nl.'); });
  }
})();
