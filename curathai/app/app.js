/* Cura Thai app: lessen en massages boeken, rittenkaarten, afspraken en facturen.
   Eén pagina met hash-routes, praat met /api/app/ (powered by Next Intelligence). Geen frameworks. */
(function () {
  'use strict';
  var TOKEN_KEY = 'ct_klant';
  var token = '';
  try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}
  var info = null, mij = null, sessies = null, sessiesTijd = 0;
  var scherm = document.querySelector('[data-scherm]');
  var paneelHouder = document.querySelector('[data-paneel]');
  var massageDagen = {}; /* per behandeling: { lijst:[{datum,vrij}], tijd } */
  var massageCode = '';
  var lesFilter = { activiteit: '', locatie: '' };
  var lesDag = '', lesAantalDagen = 14, massageAantalDagen = 14;
  var klaar = null; /* laatste bevestiging, voor #klaar */
  var alKlant = null; /* fout "je bent al klant", voor #al-klant */
  var inlogVoor = null; /* e-mailadres dat het inlogscherm meteen invult (en verstuurt) */
  var melding = null; /* eenmalige melding bovenaan het volgende scherm */
  var GEG_KEY = 'ct_gegevens';
  function leesGegevens() { try { return JSON.parse(localStorage.getItem(GEG_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function bewaarGegevens(d) { try { localStorage.setItem(GEG_KEY, JSON.stringify({ naam: d.naam || '', email: d.email || '', telefoon: d.telefoon || '' })); } catch (e) {} }

  /* ---------- hulpjes ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(id) { return '<svg class="ic" aria-hidden="true"><use href="../assets/iconen.svg#i-' + id + '"/></svg>'; }
  function euro(n) { n = Math.round(Number(n || 0) * 100) / 100; var s = n.toFixed(2).split('.'); return '€ ' + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (s[1] === '00' ? '' : ',' + s[1]); }
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function delen(d) { var p = d.split('-').map(Number); return { j: p[0], m: p[1], d: p[2] }; }
  function weekdag(d) { var p = delen(d); return new Date(Date.UTC(p.j, p.m - 1, p.d)).getUTCDay(); }
  function datumTekst(d, metJaar) { var p = delen(d); return DAGEN[weekdag(d)] + ' ' + p.d + ' ' + MAANDEN[p.m - 1] + (metJaar ? ' ' + p.j : ''); }
  function datumKort(d) { var p = delen(d); return DAGKORT[weekdag(d)] + ' ' + p.d + ' ' + MAANDEN[p.m - 1].slice(0, 3); }
  function vandaag() { var n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); }
  function urenTot(datum, tijd) { var p = delen(datum); var t = tijd.split(':').map(Number); var dt = new Date(p.j, p.m - 1, p.d, t[0], t[1]); return (dt - new Date()) / 36e5; }
  function voornaam(n) { return String(n || '').split(' ')[0]; }
  function datumLang(d) { var p = delen(d); return p.d + ' ' + MAANDEN[p.m - 1] + ' ' + p.j; }
  function plusDagen(d, n) { var p = delen(d); var x = new Date(Date.UTC(p.j, p.m - 1, p.d + n)); return x.getUTCFullYear() + '-' + String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0'); }
  /* "17 tot en met 23 april 2027" */
  function periodeTekst(van, tot) {
    if (!tot || tot === van) return datumLang(van);
    var a = delen(van), b = delen(tot);
    if (a.j === b.j && a.m === b.m) return a.d + ' tot en met ' + b.d + ' ' + MAANDEN[b.m - 1] + ' ' + b.j;
    if (a.j === b.j) return a.d + ' ' + MAANDEN[a.m - 1] + ' tot en met ' + datumLang(tot);
    return datumLang(van) + ' tot en met ' + datumLang(tot);
  }
  /* "Vandaag", "Morgen", anders "di" */
  function dagNaam(d) { var v = vandaag(); return d === v ? 'Vandaag' : d === plusDagen(v, 1) ? 'Morgen' : DAGKORT[weekdag(d)]; }
  function dagTitel(d) { var v = vandaag(); var t = datumTekst(d); t = t.charAt(0).toUpperCase() + t.slice(1); return d === v ? 'Vandaag, ' + datumTekst(d) : d === plusDagen(v, 1) ? 'Morgen, ' + datumTekst(d) : t; }
  /* terug-pijl bovenaan een subpagina, met waar je naartoe gaat */
  function terug(href, tekst) { return '<a class="knop knop-tekst terug" href="' + esc(href) + '">' + ic('links') + esc(tekst) + '</a>'; }
  /* naar een ander scherm; vervang = geen extra stap in de terug-geschiedenis */
  function ga(hash, vervang) {
    if (vervang) { history.replaceState(null, '', hash); laatsteHash = null; route(); }
    else if (location.hash === hash) { laatsteHash = null; route(); }
    else location.hash = hash;
  }
  function stilleHash(hash) { history.replaceState(null, '', hash); laatsteHash = location.hash; }
  /* horizontale dagstrip: dagen [{datum, aantal, tekst}], gekozen datum, en of er nog meer dagen zijn */
  function dagstrip(dagen, gekozen, meer, label) {
    return '<div class="stripkader"><button class="strippijl" type="button" data-strip-schuif="-1" aria-label="Eerdere dagen" tabindex="-1">' + ic('links') + '</button>' +
      '<div class="strip" data-strip role="group" aria-label="' + esc(label || 'Kies een dag') + '">' + dagen.map(function (d) {
        var p = delen(d.datum);
        return '<button class="stripdag' + (d.aantal ? '' : ' leeg') + '" type="button" data-dag="' + d.datum + '" aria-pressed="' + (d.datum === gekozen) + '" aria-label="' + esc(datumTekst(d.datum) + ', ' + d.tekst) + '">' +
          '<span class="sd-wd">' + esc(dagNaam(d.datum)) + '</span><b>' + p.d + '</b><span class="sd-m">' + MAANDEN[p.m - 1].slice(0, 3) + '</span><span class="sd-n">' + (d.aantal ? '<i aria-hidden="true"></i>' : '') + esc(d.kort) + '</span></button>';
      }).join('') + (meer ? '<button class="stripdag meer" type="button" data-meer-dagen>' + ic('plus') + '<span>Meer dagen</span></button>' : '') + '</div>' +
      '<button class="strippijl" type="button" data-strip-schuif="1" aria-label="Latere dagen" tabindex="-1">' + ic('rechts') + '</button></div>';
  }
  /* gekozen dag midden in beeld, zonder de pagina zelf te laten scrollen */
  function centreerStrip(houder, scrollLinks) {
    var strip = houder.querySelector('[data-strip]'); if (!strip) return;
    if (scrollLinks != null) { strip.scrollLeft = scrollLinks; return; }
    var sel = strip.querySelector('[aria-pressed="true"]'); if (!sel) return;
    strip.scrollLeft = Math.max(0, sel.offsetLeft - (strip.clientWidth - sel.offsetWidth) / 2);
  }
  var TEL = 'tel:+31629129753', WA = 'https://wa.me/31629129753';
  function contactKnoppen() { return '<a class="knop knop-rand knop-klein" href="' + TEL + '">' + ic('telefoon') + 'Bel Juniska</a><a class="knop knop-rand knop-klein" href="' + WA + '">' + ic('whatsapp') + 'App Juniska</a>'; }
  function retraites() { return (info.producten || []).filter(function (p) { return p.soort === 'retraite'; }).sort(function (a, b) { return String(a.van).localeCompare(String(b.van)); }); }
  function abonnementen() { return (info.producten || []).filter(function (p) { return p.soort === 'abonnement' && p.prijs > 0; }); }
  function links() { return (info.app && info.app.links) || []; }
  /* ---------- groepslessen via Omnisport Amstenrade ---------- */
  function omnisport() { return (info.lessen && info.lessen.omnisport) || { naam: 'Omnisport Amstenrade', url: '', tekst: '', prijzen: [] }; }
  function lid() { return mij && mij.lidmaatschap && mij.lidmaatschap.actief ? mij.lidmaatschap : null; }
  function perWeekTekst(n) { return Number(n) ? Number(n) + 'x per week' : 'zo vaak als je wilt'; }
  function proefMax() { return (mij && mij.proeflessen && mij.proeflessen.max) || (info.lessen && info.lessen.proeflessen) || 2; }
  function proefGebruikt() { return (mij && mij.proeflessen && mij.proeflessen.gebruikt) || 0; }
  function vanafPrijs() { var p = (omnisport().prijzen || []).map(function (x) { return Number(x.prijs) || 0; }).filter(Boolean); return p.length ? Math.min.apply(null, p) : 15; }
  /* de vaste uitlegkaart: proeflessen, prijzen bij Omnisport en de knop om je in te schrijven */
  function omnisportKaart(fout) {
    var o = omnisport();
    return '<div class="omni">' + (fout ? '<p class="melding info" role="alert">' + esc(fout) + '</p>' : '') +
      '<p>' + esc(o.tekst || 'Na je gratis proeflessen schrijf je je in bij ' + (o.naam || 'Omnisport Amstenrade') + '. Zodra Juniska je inschrijving heeft, meld je je hier aan en af.') + '</p>' +
      ((o.prijzen || []).length ? '<ul class="prijstegels" aria-label="Lidmaatschap ' + esc(o.naam || 'Omnisport') + '">' + o.prijzen.map(function (p) { return '<li><b>' + esc(euro(p.prijs)) + '</b><small>per maand</small><span>' + esc(p.label || perWeekTekst(p.perWeek)) + '</span></li>'; }).join('') + '</ul>' : '') +
      (o.url ? '<a class="knop knop-merk" href="' + esc(o.url) + '" target="_blank" rel="noopener">Schrijf je in bij ' + esc(o.naam || 'Omnisport') + ' ' + ic('pijl') + '<span class="sr-only"> (opent in een nieuw venster)</span></a>'
        : '<a class="knop knop-merk" href="' + WA + '">' + ic('whatsapp') + 'Vraag Juniska om de inschrijflink</a>') + '</div>';
  }
  function lidChip(l) { return '<span class="lidchip">' + ic('check') + 'Lid via Omnisport, ' + esc(perWeekTekst(l.perWeek)) + '</span>'; }
  function lessenUitleg() {
    var l = lid();
    if (l) return lidChip(l);
    var max = proefMax(); var over = Math.max(0, max - proefGebruikt());
    var kop = !mij || over === max ? 'Je eerste ' + max + ' lessen zijn gratis. Daarna word je lid via Omnisport Amstenrade, vanaf ' + euro(vanafPrijs()) + ' per maand.'
      : over > 0 ? 'Je hebt nog ' + over + ' gratis ' + (over === 1 ? 'proefles' : 'proeflessen') + '. Daarna word je lid via Omnisport Amstenrade, vanaf ' + euro(vanafPrijs()) + ' per maand.'
        : 'Je gratis proeflessen zijn gebruikt. Word lid via Omnisport Amstenrade, vanaf ' + euro(vanafPrijs()) + ' per maand.';
    return '<details class="omni-uitleg"' + (mij && over === 0 ? ' open' : '') + '><summary><span class="knopje klein">' + ic('yoga') + '</span><span>' + esc(kop) + '</span>' + ic('rechts') + '</summary>' + omnisportKaart() + '</details>';
  }
  /* "2 credits per maand, elk voor een massage van 90 minuten" */
  function aboCredits(p) {
    var c = (info.producten || []).filter(function (x) { return x.id === p.creditProductId; })[0];
    var voor = c ? (c.soort === 'massage' && c.duur ? 'een massage van ' + c.duur + ' minuten' : c.naam) : '';
    return p.credits + ' ' + (p.credits === 1 ? 'credit' : 'credits') + ' per maand' + (voor ? (p.credits === 1 ? ' voor ' : ', elk voor ') + voor : '');
  }

  function api(pad, body, opties) {
    var kop = { 'Content-Type': 'application/json' };
    if (token) kop['x-klant-token'] = token;
    return fetch('../api/app/' + pad, { method: body ? 'POST' : 'GET', headers: kop, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); })
      .then(function (j) { if (!j.ok) { var e = new Error(j.fout || 'Er ging iets mis.'); e.veld = j.veld; e.status = j._status; throw e; } return j; });
  }
  function zetToken(t) { token = t || ''; try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} werkAccountBij(); }
  function werkAccountBij() {
    var a = document.querySelector('[data-account]'); var tekst = document.querySelector('[data-account-tekst]');
    if (!a) return;
    a.href = token ? '#mij' : '#inloggen';
    tekst.textContent = token ? (mij && mij.klant ? 'Hoi ' + voornaam(mij.klant.naam) : 'Mijn') : 'Inloggen';
  }
  function laadMij() {
    if (!token) { mij = null; return Promise.resolve(null); }
    return api('mij').then(function (j) { mij = j; werkAccountBij(); return j; }).catch(function (e) { if (e.status === 401) { zetToken(''); mij = null; } return null; });
  }
  function credits() { return mij && mij.credits ? mij.credits : []; }
  function creditVoor(lesgroep) { return credits().filter(function (c) { return c.lesgroep === lesgroep && c.resterend > 0; })[0] || null; }
  function creditProduct(productId) { return credits().filter(function (c) { return c.productId === productId && c.resterend > 0; })[0] || null; }
  function eerdereBoekingen() { return mij && mij.boekingen ? mij.boekingen.filter(function (b) { return b.status !== 'geannuleerd'; }).length : 0; }

  /* ---------- schermen ---------- */
  function toon(html) {
    var m = '';
    if (melding) { m = '<div class="melding ' + melding.soort + '" role="status">' + esc(melding.tekst) + '</div>'; melding = null; }
    scherm.innerHTML = m + html;
    window.scrollTo({ top: 0 });
  }
  function kopje(eyebrow, icoon, titel, tekst) {
    return '<header>' + (eyebrow ? '<span class="eyebrow">' + ic(icoon) + esc(eyebrow) + '</span>' : '') + '<h1>' + esc(titel) + '</h1>' + (tekst ? '<p>' + esc(tekst) + '</p>' : '') + '</header>';
  }
  function statusTekst(b) {
    if (b.soort === 'retraite') return { aangevraagd: ['oranje', 'Juniska neemt contact met je op'], wacht_op_betaling: ['oranje', 'Nog te betalen'], bevestigd: ['groen', 'Plek bevestigd'], afgerond: ['grijs', 'Geweest'], geannuleerd: ['rood', 'Geannuleerd'] }[b.status] || ['grijs', b.status];
    return { te_bevestigen: ['oranje', 'Bevestig je e-mail (check je mail)'], verlopen: ['grijs', 'Verlopen: niet op tijd bevestigd'], aangevraagd: ['oranje', 'Wacht op bevestiging van Juniska'], wacht_op_betaling: ['oranje', 'Nog te betalen'], bevestigd: ['groen', 'Bevestigd'], afgerond: ['grijs', 'Geweest'], geannuleerd: ['rood', 'Geannuleerd'], niet_verschenen: ['grijs', 'Niet geweest'] }[b.status] || ['grijs', b.status];
  }
  function badge(b) { var s = statusTekst(b); return '<span class="badge ' + s[0] + '">' + esc(s[1]) + '</span>'; }

  /* home: drie grote keuzes, daaronder klein cadeaubon en Cura Thai Home */
  function komendeBoekingen() {
    if (!mij) return [];
    var v = mij.vandaag || vandaag();
    return mij.boekingen.filter(function (b) { return eindDatum(b) >= v && b.status !== 'geannuleerd'; }).sort(function (a, b) { return (a.datum + a.tijd).localeCompare(b.datum + b.tijd); });
  }
  /* "3 credits · Lid via Omnisport, 2x per week" */
  function tegoedRegel() {
    var delen_ = [];
    var cr = credits().reduce(function (s, c) { return s + c.resterend; }, 0);
    if (cr) delen_.push(cr + ' ' + (cr === 1 ? 'credit' : 'credits'));
    var l = lid();
    if (l) delen_.push('Lid via Omnisport, ' + perWeekTekst(l.perWeek));
    else { var over = Math.max(0, proefMax() - proefGebruikt()); if (over) delen_.push('Nog ' + over + ' gratis ' + (over === 1 ? 'proefles' : 'proeflessen')); }
    var abo = (mij.abonnementen || []).filter(function (a) { return a.actief; })[0];
    if (abo) delen_.push(abo.naam.replace(/,.*$/, ''));
    return delen_.length ? delen_.join(' · ') : 'Geen credits of lidmaatschap';
  }
  function volgendeHtml(b) {
    var wanneer = b.soort === 'retraite' ? periodeTekst(b.datum, b.tot) : dagTitel(b.datum) + ' om ' + b.tijd;
    var wat = b.soort === 'les' ? b.activiteit + ' · ' + b.locatie : b.soort === 'retraite' ? b.productNaam : b.productNaam;
    return '<div class="volgende"><span class="wanneer">' + esc(wanneer) + '</span><span class="wat">' + esc(wat) + '</span>' + badge(b) + '</div>';
  }
  function schermHome() {
    var html = '<section class="scherm home">' + kopje(null, null, mij && mij.klant ? 'Hoi ' + voornaam(mij.klant.naam) : 'Welkom bij Cura Thai', null);
    if (mij) {
      var komend = komendeBoekingen();
      html += '<div class="kaart vlak"><div class="binnen"><h2 class="klein-kop">Je volgende afspraak</h2>' +
        (komend.length ? volgendeHtml(komend[0]) : '<p>Je hebt nog niets gepland.</p>') +
        '<p class="tegoed">' + ic('cadeau') + '<span>' + esc(tegoedRegel()) + '</span></p>' +
        '<a class="knop knop-rand knop-klein" href="#mij">Al je afspraken ' + ic('pijl') + '</a></div></div>';
    } else {
      html += '<p class="eerste">' + ic('mail') + '<span>Boeken zonder account: je krijgt na je eerste boeking een persoonlijke link per mail.</span></p>';
    }
    var proefOver = Math.max(0, proefMax() - proefGebruikt());
    var lesSub = lid() ? 'Yoga en pilates, meld je aan' : !mij || proefOver === proefMax() ? 'Yoga en pilates, eerste ' + proefMax() + ' lessen gratis' : proefOver ? 'Yoga en pilates, nog ' + proefOver + ' gratis' : 'Yoga en pilates in Amstenrade en Oirsbeek';
    html += '<h2 class="vraag">Wat wil je boeken?</h2><div class="keuzes-home">' +
      '<a class="tegel keuze" href="#lessen"><img src="../assets/img/workshop-600.webp" alt="" width="600" height="903"><h2>Les</h2><span>' + esc(lesSub) + ' ' + ic('pijl') + '</span></a>' +
      '<a class="tegel keuze" href="#massage"><img src="../assets/img/stretch-zit-800.webp" alt="" width="800" height="800"><h2>Massage</h2><span>Thaise massage in Heerlen ' + ic('pijl') + '</span></a>' +
      '<a class="tegel keuze" href="#retraites"><img src="../assets/img/retraite-play-800.webp" data-terugval="../assets/img/malaga-villa-600.webp" alt="" width="800" height="600"><h2>Retraite</h2><span>Een week Málaga ' + ic('pijl') + '</span></a>' +
      '</div><div class="kleinlinks"><a href="../cadeaubon.html">' + ic('cadeau') + 'Cadeaubon</a>' +
      links().map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + ic('scherm') + esc(l.naam) + '<span class="sr-only"> (opent in een nieuw venster)</span></a>'; }).join('') + '</div>';
    if (!mij) html += '<p class="al-klant-link"><a href="#inloggen">Al klant? Stuur mij mijn link</a></p>';
    html += voet() + '</section>';
    toon(html);
  }
  function voet() { return '<p class="voet">Boeken powered by Next Intelligence · Vragen? <a class="voetlink" href="' + WA + '">App Juniska</a></p>'; }

  /* ---------- lessen: dagstrip en kaarten per dag ---------- */
  function laadSessies(klaar_) {
    if (sessies && Date.now() - sessiesTijd < 60e3) return klaar_();
    api('sessies').then(function (j) { sessies = j.sessies.filter(function (s) { return !s.voorbij; }); sessiesTijd = Date.now(); klaar_(); })
      .catch(function (e) { toon('<section class="scherm">' + terug('#home', 'Terug naar home') + '<div class="melding fout">' + esc(e.message) + '</div></section>'); });
  }
  function herlaadLessen() { sessies = null; laatsteHash = null; route(); }
  function schermLessen(datum) {
    if (/^\d{4}-\d\d-\d\d$/.test(datum || '')) lesDag = datum;
    if (!sessies) scherm.innerHTML = '<section class="scherm"><p class="laden">Rooster laden...</p></section>';
    laadSessies(tekenLessen);
  }
  function lesFilterOk(s) { return (!lesFilter.activiteit || s.activiteit === lesFilter.activiteit) && (!lesFilter.locatie || s.locatie === lesFilter.locatie); }
  function tekenLessen() {
    var l = lid(); var over = Math.max(0, proefMax() - proefGebruikt());
    var sub = l ? null : over ? (mij && over < proefMax() ? 'Je hebt nog ' + over + ' gratis ' + (over === 1 ? 'proefles' : 'proeflessen') + '.' : 'Je eerste ' + proefMax() + ' lessen zijn gratis.') : 'Je gratis proeflessen zijn gebruikt.';
    var html = '<section class="scherm">' + kopje(null, null, 'Lessen', 'Tik op een dag en kies je les.') + (l ? lidChip(l) : sub ? '<p class="gratis">' + ic('bloem') + esc(sub) + '</p>' : '') +
      '<div data-lesinhoud></div>' + lessenUitleg() + voet() + '</section>';
    toon(html);
    tekenLesInhoud();
  }
  function tekenLesInhoud(behoudScroll) {
    var houder = scherm.querySelector('[data-lesinhoud]'); if (!houder) return;
    var oudeStrip = houder.querySelector('[data-strip]'); var scroll = behoudScroll && oudeStrip ? oudeStrip.scrollLeft : null;
    var v = vandaag();
    var laatste = sessies.length ? sessies[sessies.length - 1].datum : v;
    if (lesDag && lesDag > plusDagen(v, lesAantalDagen - 1)) { while (lesDag > plusDagen(v, lesAantalDagen - 1)) lesAantalDagen += 7; }
    var perDag = {};
    sessies.forEach(function (s) { if (!s.geannuleerd && lesFilterOk(s)) perDag[s.datum] = (perDag[s.datum] || 0) + 1; });
    var dagen = [];
    for (var i = 0; i < lesAantalDagen; i++) {
      var d = plusDagen(v, i); var n = perDag[d] || 0;
      dagen.push({ datum: d, aantal: n, kort: n ? n + ' ' + (n === 1 ? 'les' : 'lessen') : 'geen', tekst: n ? n + ' ' + (n === 1 ? 'les' : 'lessen') : 'geen lessen' });
    }
    if (!lesDag || lesDag < v) {
      var eerste = dagen.filter(function (d) { return d.aantal; })[0];
      lesDag = eerste ? eerste.datum : v;
      stilleHash('#lessen/' + lesDag);
    }
    var meer = plusDagen(v, lesAantalDagen - 1) < laatste;
    /* filters: compact, onder de dagstrip */
    var acts = [], locs = [];
    sessies.forEach(function (s) { if (acts.indexOf(s.activiteit) < 0) acts.push(s.activiteit); if (locs.indexOf(s.locatie) < 0) locs.push(s.locatie); });
    var chip = function (soort, waarde, tekst) { return '<button class="chip" type="button" data-filter="' + soort + '" data-waarde="' + esc(waarde) + '" aria-pressed="' + (lesFilter[soort] === waarde) + '">' + esc(tekst) + '</button>'; };
    var filterAan = lesFilter.activiteit || lesFilter.locatie;
    var html = dagstrip(dagen, lesDag, meer, 'Kies een dag voor je les') +
      '<div class="chips" role="group" aria-label="Filter op les of plaats">' + chip('activiteit', '', 'Alle lessen') + acts.map(function (a) { return chip('activiteit', a, a); }).join('') + '<span class="chipscheid" aria-hidden="true"></span>' + locs.map(function (x) { return chip('locatie', x, x); }).join('') + '</div>';
    var lijst = sessies.filter(function (s) { return s.datum === lesDag && lesFilterOk(s); });
    html += '<h2 class="daghoofd" tabindex="-1" data-daghoofd>' + esc(dagTitel(lesDag)) + '</h2>';
    if (!lijst.length) {
      var volgende = sessies.filter(function (s) { return s.datum > lesDag && !s.geannuleerd && lesFilterOk(s); })[0];
      html += '<div class="leeg geen-dag"><p>Geen lessen op deze dag' + (filterAan ? ' met dit filter' : '') + '.</p>' +
        (volgende ? '<button class="knop knop-rand" type="button" data-dag="' + volgende.datum + '">Eerstvolgende les: ' + esc(datumKort(volgende.datum)) + ' ' + ic('pijl') + '</button>' : '') +
        (filterAan ? '<button class="knop knop-tekst" type="button" data-filter="activiteit" data-waarde="">Toon alle lessen</button>' : '') + '</div>';
    } else html += '<div class="leslijst">' + lijst.map(lesKaart).join('') + '</div>';
    houder.innerHTML = html;
    centreerStrip(houder, scroll);
  }
  function lesKaart(s) {
    var vrij = s.max - s.bezet;
    var actie, status = '';
    if (s.geannuleerd) { status = '<p class="lesstatus rood">Deze les gaat niet door' + (s.opmerking ? ': ' + esc(s.opmerking) : '') + '</p>'; actie = ''; }
    else if (s.ingeschreven) { status = '<p class="lesstatus groen">' + ic('check') + 'Je bent aangemeld</p>'; actie = '<button class="knop knop-rand" type="button" data-afmelden="' + esc(s.key) + '">Afmelden</button>'; }
    else if (s.vol && s.opWachtlijst) { status = '<p class="lesstatus">Vol · je staat op de wachtlijst</p>'; actie = '<button class="knop knop-rand" type="button" data-wacht-af="' + esc(s.key) + '">Van de wachtlijst af</button>'; }
    else if (s.vol) { status = '<p class="lesstatus rood">Vol' + (s.wachtlijst > 0 ? ', ' + s.wachtlijst + ' ' + (s.wachtlijst === 1 ? 'persoon wacht' : 'mensen wachten') : '') + '</p>'; actie = '<button class="knop knop-rand" type="button" data-wacht="' + esc(s.key) + '">Zet me op de wachtlijst</button>'; }
    else { status = '<p class="lesstatus' + (vrij <= 3 ? ' weinig' : '') + '">Nog ' + vrij + ' ' + (vrij === 1 ? 'plek' : 'plekken') + '</p>'; actie = '<a class="knop knop-merk" href="#aanmelden/' + encodeURIComponent(s.key) + '">Meld je aan ' + ic('pijl') + '</a>'; }
    return '<article class="lesk' + (s.geannuleerd ? ' geannuleerd' : '') + (s.ingeschreven ? ' mijn' : '') + '"><div class="lesk-tijd"><b>' + esc(s.tijd) + '</b><small>tot ' + esc(s.eind) + '</small></div>' +
      '<div class="lesk-info"><h3>' + esc(s.activiteit) + '</h3><p class="waar">' + ic('pin') + '<span>' + esc(s.locatie) + ', ' + esc(s.adres) + '</span></p>' + status + '</div>' +
      (actie ? '<div class="lesk-actie">' + actie + '</div>' : '') + '</article>';
  }
  function kiesLesDag(datum) {
    lesDag = datum; stilleHash('#lessen/' + datum);
    tekenLesInhoud(true);
    var strip = scherm.querySelector('[data-strip]'); var sel = strip && strip.querySelector('[aria-pressed="true"]');
    if (sel && (sel.offsetLeft < strip.scrollLeft || sel.offsetLeft + sel.offsetWidth > strip.scrollLeft + strip.clientWidth)) centreerStrip(scherm);
  }

  /* ---------- aanmelden voor een les: eigen pagina met terug-pijl ---------- */
  function schermAanmelden(key) {
    if (!sessies) scherm.innerHTML = '<section class="scherm"><p class="laden">Les laden...</p></section>';
    laadSessies(function () { tekenAanmelden(key); });
  }
  function tekenAanmelden(key) {
    var s = sessies.filter(function (x) { return x.key === key; })[0];
    if (!s || s.geannuleerd) { melding = { soort: 'info', tekst: 'Deze les staat niet (meer) open. Kies een andere les.' }; return ga('#lessen' + (s ? '/' + s.datum : ''), true); }
    lesDag = s.datum;
    var terugHtml = terug('#lessen/' + s.datum, 'Terug naar de lessen van ' + datumKort(s.datum));
    var kopHtml = '<header><span class="eyebrow">' + ic('yoga') + 'Aanmelden</span><h1>' + esc(s.activiteit) + '</h1>' +
      '<p class="wanneer-groot">' + esc(dagTitel(s.datum)) + '<br>' + esc(s.tijd + ' tot ' + s.eind) + '</p><p class="waar">' + ic('pin') + '<span>' + esc(s.locatie + ', ' + s.adres) + '</span></p></header>';
    if (s.ingeschreven) { toon('<section class="scherm">' + terugHtml + kopHtml + '<p class="melding goed">Je bent al aangemeld voor deze les.</p><a class="knop knop-merk" href="#mij">Naar mijn afspraken</a>' + voet() + '</section>'); return; }
    if (s.vol) { toon('<section class="scherm">' + terugHtml + kopHtml + '<p class="melding info">Deze les is vol.</p><button class="knop knop-merk" type="button" data-wacht="' + esc(s.key) + '">Zet me op de wachtlijst</button>' + voet() + '</section>'); return; }
    var groep = s.lesgroep === 'groep';
    var l = groep ? lid() : null;
    var credit = creditVoor(s.lesgroep);
    var max = proefMax(); var gebruikt = proefGebruikt();
    var proefOver = !mij || gebruikt < max;
    if (!l && !credit && !proefOver) {
      toon('<section class="scherm">' + terugHtml + kopHtml + '<div class="kaart"><div class="binnen"><h2>Blijf meedoen via ' + esc(omnisport().naam || 'Omnisport Amstenrade') + '</h2>' + omnisportKaart('Je ' + max + ' gratis proeflessen zijn gebruikt. Wil je blijven? Schrijf je in bij ' + (omnisport().naam || 'Omnisport Amstenrade') + '.') + '</div></div>' + voet() + '</section>');
      return;
    }
    var wijze;
    if (l) wijze = ['check', 'Met je lidmaatschap', 'Lid via Omnisport, ' + perWeekTekst(l.perWeek)];
    else if (credit) wijze = ['cadeau', 'Met je ' + credit.omschrijving, 'Je gebruikt 1 credit, daarna nog ' + (credit.resterend - 1) + ' over'];
    else if (!mij) wijze = ['bloem', 'Gratis proefles', 'Je eerste ' + max + ' lessen bij Cura Thai zijn gratis'];
    else wijze = ['bloem', gebruikt + 1 >= max ? 'Je laatste gratis proefles' : 'Proefles ' + (gebruikt + 1) + ' van ' + max, gebruikt + 1 >= max ? 'Daarna word je lid via Omnisport Amstenrade' : 'Gratis, daarna nog ' + (max - gebruikt - 1) + ' over'];
    var html = '<section class="scherm">' + terugHtml + kopHtml +
      '<div class="kaart"><div class="binnen"><form class="formulier" data-form="les" novalidate><input type="hidden" name="sessieKey" value="' + esc(key) + '"><input type="text" name="website" tabindex="-1" autocomplete="off" class="valkuil" aria-hidden="true">' +
      '<div class="wijze"><span class="knopje klein">' + ic(wijze[0]) + '</span><b>' + esc(wijze[1]) + '</b><small>' + esc(wijze[2]) + '</small>' + (l || credit ? '' : '<span class="prijs">€ 0</span>') + '</div>' +
      '<div data-omni-plek></div>' + (mij ? ingelogdAls() : gegevensVelden()) +
      extraVeld('Iets doorgeven aan Juniska?', '<div class="veld"><label for="opm">Bericht voor Juniska <small>(niet verplicht)</small></label><input id="opm" name="opmerking" maxlength="300" placeholder="Bijvoorbeeld een blessure"></div>') +
      '<div class="fout" data-fout hidden role="alert"></div><button class="knop knop-merk knop-breed knop-groot" type="submit">Meld je aan ' + ic('pijl') + '</button><p class="noot-klein">Afmelden kan tot ' + esc((info.lessen && info.lessen.annulerenUren) || 2) + ' uur voor de les.</p></form></div></div>' + voet() + '</section>';
    toon(html);
    var form = scherm.querySelector('form');
    /* fout van de server over het lidmaatschap: een nette kaart in plaats van een rode regel */
    form._omnisport = function (tekst) {
      var plek = form.querySelector('[data-omni-plek]');
      Array.prototype.forEach.call(form.querySelectorAll('.veld, .extra, .ingelogd, button[type="submit"], .noot-klein'), function (x) { x.hidden = true; });
      if (l) plek.innerHTML = '<p class="melding info" role="alert">' + esc(tekst) + '</p><a class="knop knop-rand" href="#lessen/' + s.datum + '">Kies een andere les</a>';
      else { var w = form.querySelector('.wijze'); if (w) w.remove(); plek.innerHTML = omnisportKaart(tekst); laadMij(); }
      plek.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target; var data = formData(f);
      data.soort = 'les'; delete data.kortingscode; delete data.betaalwijze; /* de server kiest: lidmaatschap, credit of proefles */
      if (!mij && !controleerGegevens(f, data)) return;
      if (!mij) bewaarGegevens(data);
      verstuur(f, 'boek', data, function (j) {
        if (j.klantToken) zetToken(j.klantToken);
        sessies = null;
        laadMij().then(function () { bevestiging('Je bent aangemeld', j.bericht, j.boeking, null, 'lessen'); });
      });
    });
  }
  function afmelden(key) {
    var b = mij && mij.boekingen.filter(function (x) { return x.sessieKey === key && x.status !== 'geannuleerd'; })[0];
    if (!b) { melding = { soort: 'info', tekst: 'Open eerst je afspraken om je af te melden.' }; ga('#mij'); return; }
    annuleer(b);
  }

  /* gegevensvelden en formulierhulp: groot, onthouden voor de volgende keer */
  function gegevensVelden() {
    var g = leesGegevens();
    return '<div class="veld"><label for="naam">Je naam</label><input id="naam" name="naam" autocomplete="name" required value="' + esc(g.naam || '') + '"></div>' +
      '<div class="veld"><label for="email">E-mailadres</label><input id="email" name="email" type="email" autocomplete="email" inputmode="email" required value="' + esc(g.email || '') + '"><small>Hier komt je bevestiging en je persoonlijke link.</small></div>' +
      '<div class="veld"><label for="telefoon">Telefoonnummer</label><input id="telefoon" name="telefoon" type="tel" autocomplete="tel" inputmode="tel" required value="' + esc(g.telefoon || '') + '"></div>';
  }
  function ingelogdAls() { return mij && mij.klant ? '<p class="ingelogd">' + ic('check') + '<span>Je boekt als <b>' + esc(mij.klant.naam) + '</b> (' + esc(mij.klant.email) + ')</span></p>' : ''; }
  /* niet-verplichte velden ingeklapt, zodat het formulier kort blijft */
  function extraVeld(titel, inhoud, open) { return '<details class="extra"' + (open ? ' open' : '') + '><summary>' + ic('plus') + esc(titel) + '</summary><div class="extra-binnen">' + inhoud + '</div></details>'; }
  /* ---------- kortingscode of cadeaubon: overal hetzelfde veld ---------- */
  function codeVeld(waarde, hint) {
    return '<div class="veld" data-codeveld><label for="code">Kortingscode of cadeaubon <small>(niet verplicht)</small></label>' +
      '<div class="code-rij"><input id="code" name="kortingscode" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(waarde || '') + '"><button class="knop knop-rand knop-klein" type="button" data-code-toepassen>Toepassen</button></div>' +
      (hint ? '<small>' + esc(hint) + '</small>' : '') +
      '<p class="code-uitkomst" data-code-uitkomst hidden role="status"></p></div>';
  }
  function kortingInfo(code) { return (info.kortingen || []).filter(function (k) { return String(k.code).toLowerCase() === String(code).toLowerCase(); })[0] || {}; }
  /* "massage van 90 minuten" */
  function kortingDoel(productIds) {
    if (!productIds || !productIds.length) return 'massage';
    var ps = (info.producten || []).filter(function (p) { return productIds.indexOf(p.id) >= 0; });
    if (ps.length && ps.every(function (p) { return p.soort === 'massage' && p.duur; })) {
      var duren = []; ps.forEach(function (p) { if (duren.indexOf(p.duur) < 0) duren.push(p.duur); });
      return 'massage van ' + duren.join(' of ') + ' minuten';
    }
    return ps.map(function (p) { return p.naam; }).join(' of ') || 'massage';
  }
  function codeOmschrijving(j) {
    if (j.soort === 'cadeaubon') return 'Cadeaubon: ' + euro(j.saldo) + ' tegoed' + (j.geldigTot ? ', geldig tot en met ' + datumLang(j.geldigTot) : '');
    return 'Korting: ' + euro(j.bedrag) + ' op je ' + (kortingInfo(j.code).alleenNieuw ? 'eerste ' : '') + kortingDoel(j.productIds);
  }
  /* dezelfde regels als de server, zodat je de fout meteen bij het veld ziet */
  function codeFout(j, ctx) {
    if (j.soort !== 'korting') return '';
    if (ctx.soort !== 'massage') return 'Deze kortingscode geldt alleen voor een massage.';
    if (j.productIds && j.productIds.length && j.productIds.indexOf(ctx.productId) < 0) return 'Deze code geldt alleen voor een ' + kortingDoel(j.productIds) + '.';
    if (kortingInfo(j.code).alleenNieuw && mij && mij.boekingen.some(function (b) { return b.soort === 'massage' && b.status !== 'geannuleerd'; })) return 'Deze code is voor je eerste massage.';
    return '';
  }
  function codeToepassen(f) {
    var inp = f.querySelector('[name="kortingscode"]'); var knop = f.querySelector('[data-code-toepassen]'); var uit = f.querySelector('[data-code-uitkomst]');
    if (!inp) return;
    var c = inp.value.trim();
    f._code = null; uit.hidden = true; veldFout(f, 'kortingscode', '');
    if (!c) { veldFout(f, 'kortingscode', 'Vul eerst een code in.'); werkSamenvatBij(f); return; }
    knop.disabled = true;
    api('code?c=' + encodeURIComponent(c)).then(function (j) {
      knop.disabled = false;
      var fout = codeFout(j, f._ctx || {});
      if (fout) { veldFout(f, 'kortingscode', fout); werkSamenvatBij(f); return; }
      f._code = j; inp.value = j.code;
      uit.innerHTML = ic('check') + '<span>' + esc(codeOmschrijving(j)) + '</span>'; uit.hidden = false;
      werkSamenvatBij(f);
    }).catch(function (e) { knop.disabled = false; veldFout(f, 'kortingscode', e.message); werkSamenvatBij(f); });
  }
  function codeGewijzigd(f) {
    if (!f._code) { veldFout(f, 'kortingscode', ''); return; }
    f._code = null; var uit = f.querySelector('[data-code-uitkomst]'); if (uit) uit.hidden = true; werkSamenvatBij(f);
  }
  function werkSamenvatBij(f) { var h = f.querySelector('[data-samenvat]'); if (h && f._samenvat) h.innerHTML = f._samenvat(f._code); }
  /* samenvatting met tegoed of korting eraf, nooit onder nul */
  function samenvatHtml(regels, basis, code, totaalLabel, noot) {
    var af = 0; var label = ''; var rest = 0;
    if (code) {
      var bedrag = code.soort === 'cadeaubon' ? code.saldo : code.bedrag;
      af = Math.min(Math.max(0, Number(bedrag) || 0), basis);
      label = (code.soort === 'cadeaubon' ? 'Cadeaubon ' : 'Korting ') + code.code;
      if (code.soort === 'cadeaubon') rest = Math.round((code.saldo - af) * 100) / 100;
    }
    var totaal = Math.max(0, Math.round((basis - af) * 100) / 100);
    return '<div class="samenvat">' + regels.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
      (af > 0 ? '<div class="aftrek"><span>' + esc(label) + '</span><b>− ' + esc(euro(af)) + '</b></div>' : '') +
      '<div class="totaal"><span>' + esc(af > 0 && totaal === 0 ? 'Te betalen' : totaalLabel) + '</span><b>' + esc(euro(totaal)) + '</b></div>' +
      (af > 0 && totaal === 0 ? '<p class="noot">Helemaal betaald met je cadeaubon.</p>' : '') +
      (rest > 0 ? '<p class="noot">Er blijft ' + esc(euro(rest)) + ' op je cadeaubon staan.</p>' : '') +
      (noot ? '<p class="noot">' + esc(noot) + '</p>' : '') + '</div>';
  }

  function formData(f) { var d = {}; new FormData(f).forEach(function (v, k) { d[k] = String(v).trim(); }); return d; }
  function veldFout(f, naam, tekst) {
    var inp = f.querySelector('[name="' + naam + '"]'); if (!inp) return false;
    var veld = inp.closest('.veld'); if (!veld) return false;
    var p = veld.querySelector('.fout'); if (!p) { p = document.createElement('p'); p.className = 'fout'; p.setAttribute('role', 'alert'); veld.appendChild(p); }
    p.textContent = tekst || ''; p.hidden = !tekst; veld.classList.toggle('mis', !!tekst);
    if (tekst) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
    if (tekst) { var det = inp.closest('details'); if (det) det.open = true; inp.focus(); }
    return true;
  }
  function controleerGegevens(f, d) {
    var ok = true;
    ['telefoon', 'email', 'naam'].forEach(function (k) {
      var t = '';
      if (!d[k]) t = { naam: 'Vul je naam in.', email: 'Vul je e-mailadres in.', telefoon: 'Vul je telefoonnummer in.' }[k];
      else if (k === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) t = 'Dit e-mailadres klopt niet helemaal.';
      else if (k === 'telefoon' && d.telefoon.replace(/\D/g, '').length < 9) t = 'Vul een telefoonnummer van minstens 9 cijfers in.';
      veldFout(f, k, t); if (t) ok = false;
    });
    return ok;
  }
  function verstuur(f, pad, data, gelukt) {
    var knop = f.querySelector('button[type="submit"]'); var fout = f.querySelector('[data-fout]');
    knop.disabled = true; if (fout) { fout.hidden = true; fout.textContent = ''; }
    api(pad, data).then(function (j) {
      if (j.betaalUrl) { if (j.klantToken) zetToken(j.klantToken); location.href = j.betaalUrl; return; }
      gelukt(j);
    }).catch(function (e) {
      knop.disabled = false;
      if (e.veld === 'inloggen') { toonAlKlant(e.message, data.email); return; }
      if (e.veld === 'lidmaatschap' && f._omnisport) { f._omnisport(e.message); return; }
      if (!veldFout(f, e.veld, e.message) && fout) { fout.textContent = e.message; fout.hidden = false; fout.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    });
  }
  /* na een boeking: altijd twee duidelijke vervolgstappen */
  function bevestiging(titel, tekst, b, extra, tab) {
    klaar = { titel: titel, tekst: tekst, b: b, extra: extra || '', tab: tab || 'home' };
    ga('#klaar', true);
  }
  function schermKlaar() {
    if (!klaar) return ga(token ? '#mij' : '#home', true);
    var b = klaar.b; var wat = '';
    if (b && b.soort === 'retraite') wat = '<p class="wat-groot"><b>' + esc(b.productNaam) + '</b><br>' + esc(periodeTekst(b.datum, b.tot) + ', ' + b.personen + ' ' + (b.personen === 1 ? 'persoon' : 'personen')) + '</p>';
    else if (b) wat = '<p class="wat-groot"><b>' + esc(b.soort === 'les' ? b.activiteit : b.productNaam) + '</b><br>' + esc(dagTitel(b.datum)) + ' om ' + esc(b.tijd) + '</p>';
    toon('<section class="scherm"><div class="kaart"><div class="binnen bevestiging"><span class="knopje">' + ic('check') + '</span><h1>' + esc(klaar.titel) + '</h1>' + wat + '<p>' + esc(klaar.tekst || '') + '</p>' + klaar.extra +
      '<div class="knoprij twee breed"><a class="knop knop-merk" href="#mij">' + ic('kalender') + 'Naar mijn afspraken</a><a class="knop knop-rand" href="#home">' + ic('plus') + 'Nog iets boeken</a></div></div></div>' + voet() + '</section>');
  }

  /* ---------- "je bent al klant": inloggen met je persoonlijke link ---------- */
  function toonAlKlant(tekst, email) {
    alKlant = { tekst: tekst, email: email || '', terug: location.hash };
    ga('#al-klant');
  }
  function schermAlKlant() {
    if (!alKlant) return ga('#inloggen', true);
    toon('<section class="scherm">' + terug(alKlant.terug || '#home', 'Terug naar je boeking') +
      '<div class="kaart"><div class="binnen bevestiging"><span class="knopje">' + ic('mail') + '</span><h1>Je bent al klant</h1>' +
      '<p>' + esc(alKlant.tekst) + '</p>' + (alKlant.email ? '<p class="wat-groot"><b>' + esc(alKlant.email) + '</b></p>' : '') +
      '<div class="knoprij breed"><button class="knop knop-merk" type="button" data-link-opnieuw>' + ic('mail') + 'Stuur mijn link opnieuw</button><a class="knop knop-rand" href="' + WA + '">' + ic('whatsapp') + 'App Juniska</a></div>' +
      '<p class="noot-klein">Open de link op deze telefoon. Daarna boek je meteen met je credits of lidmaatschap.</p></div></div>' + voet() + '</section>');
  }

  /* ---------- massage in drie stappen: behandeling, dag en tijd, gegevens ----------
     #massage, #massage/<product>, #massage/<product>/<datum>, #massage/<product>/<datum>/<tijd> */
  function massageProducten() { return (info.producten || []).filter(function (p) { return p.soort === 'massage'; }); }
  function stapBalk(stap) {
    return '<div class="stapinfo"><span>Stap ' + stap + ' van 3</span><ol class="stappen" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<li class="' + (i < stap ? 'klaar' : i === stap ? 'nu' : '') + '"></li>'; }).join('') + '</ol></div>';
  }
  function schermMassage(arg) {
    var d = String(arg || '').split('/');
    var product = d[0] ? massageProducten().filter(function (p) { return p.id === d[0]; })[0] : null;
    var datum = /^\d{4}-\d\d-\d\d$/.test(d[1] || '') ? d[1] : '';
    var tijd = /^\d\d:\d\d$/.test(d[2] || '') ? d[2] : '';
    if (d[0] && !product) return ga('#massage', true);
    if (!product) return massageStap1();
    if (!tijd || !datum) return massageStap2(product, datum);
    return massageStap3(product, datum, tijd);
  }
  function massageStap1() {
    var html = '<section class="scherm">' + terug('#home', 'Terug naar home') + stapBalk(1) + kopje(null, null, 'Kies je behandeling', 'In de praktijk aan de Oliemolenstraat 60 in Heerlen.');
    var groepen = [];
    massageProducten().forEach(function (p) { if (groepen.indexOf(p.groep) < 0) groepen.push(p.groep); });
    groepen.forEach(function (g) {
      html += '<h2 class="groepkop">' + esc(g) + '</h2><div class="opties">';
      massageProducten().filter(function (p) { return p.groep === g; }).forEach(function (p) {
        var cr = creditProduct(p.id);
        html += '<a class="optie" href="#massage/' + esc(p.id) + '"><span class="knopje">' + ic(/olie|deep/i.test(p.naam) ? 'olie' : /zwanger/i.test(p.naam) ? 'hart' : 'handen') + '</span><b>' + esc(p.naam) + '</b><span class="prijs">' + (cr ? '<small>met credit</small>' : euro(p.prijs)) + '</span>' + (String(p.naam).indexOf(String(p.duur)) < 0 ? '<small>' + esc(p.duur + ' minuten') + '</small>' : '') + '</a>';
      });
      html += '</div>';
    });
    if (abonnementen().length) html += '<p class="kleinlinks"><a href="#kaarten">' + ic('cadeau') + 'Vaker een massage? Bekijk de abonnementen</a></p>';
    html += voet() + '</section>';
    toon(html);
  }
  function massageStap2(p, datum) {
    var html = '<section class="scherm">' + terug('#massage', 'Terug naar behandelingen') + stapBalk(2) + kopje(null, null, 'Kies een dag en tijd', null) +
      '<div class="samenvat"><div><span>Behandeling</span><b>' + esc(p.naam) + '</b></div><div><span>Prijs</span><b>' + esc(creditProduct(p.id) ? 'met je credit' : euro(p.prijs)) + '</b></div></div>' +
      '<div data-massage-dag data-product="' + esc(p.id) + '" data-datum="' + esc(datum) + '"><p class="laden">Vrije dagen laden...</p></div>' + voet() + '</section>';
    toon(html);
    var c = massageDagen[p.id];
    var verder = function () { tekenMassageDag(p, datum); };
    if (c && Date.now() - c.tijd < 60e3) return verder();
    api('dagen?product=' + encodeURIComponent(p.id)).then(function (j) { massageDagen[p.id] = { lijst: j.dagen, tijd: Date.now() }; verder(); })
      .catch(function (e) { var h = scherm.querySelector('[data-massage-dag]'); if (h) h.innerHTML = '<div class="melding fout">' + esc(e.message) + '</div>'; });
  }
  function tekenMassageDag(p, datum, behoudScroll) {
    var houder = scherm.querySelector('[data-massage-dag]'); if (!houder) return;
    var oudeStrip = houder.querySelector('[data-strip]'); var scroll = behoudScroll && oudeStrip ? oudeStrip.scrollLeft : null;
    var lijst = massageDagen[p.id].lijst || [];
    if (!lijst.length) { houder.innerHTML = '<p class="leeg">Er is de komende tijd geen plek. App Juniska, dan zoekt zij een moment met je.</p><a class="knop knop-rand" href="' + WA + '">' + ic('whatsapp') + 'App Juniska</a>'; return; }
    if (!datum || !lijst.some(function (x) { return x.datum === datum; })) {
      var eerste = lijst.filter(function (x) { return x.vrij > 0; })[0];
      datum = (eerste || lijst[0]).datum;
      stilleHash('#massage/' + p.id + '/' + datum);
    }
    var idx = 0; lijst.forEach(function (x, i) { if (x.datum === datum) idx = i; });
    while (idx >= massageAantalDagen) massageAantalDagen += 7;
    var dagen = lijst.slice(0, massageAantalDagen).map(function (x) { return { datum: x.datum, aantal: x.vrij, kort: x.vrij ? 'vrij' : 'vol', tekst: x.vrij ? x.vrij + ' tijden vrij' : 'geen tijden vrij' }; });
    houder.dataset.datum = datum;
    houder.innerHTML = dagstrip(dagen, datum, lijst.length > massageAantalDagen, 'Kies een dag voor je massage') +
      '<h2 class="daghoofd" tabindex="-1" data-daghoofd>' + esc(dagTitel(datum)) + '</h2><div data-slots><p class="laden">Tijden laden...</p></div>';
    centreerStrip(houder, scroll);
    var dag = lijst.filter(function (x) { return x.datum === datum; })[0];
    var slotsHouder = houder.querySelector('[data-slots]');
    var volgendeVrij = lijst.filter(function (x) { return x.datum > datum && x.vrij > 0; })[0];
    var geenPlek = function () {
      slotsHouder.innerHTML = '<div class="leeg geen-dag"><p>Op deze dag is er geen plek meer.</p>' +
        (volgendeVrij ? '<button class="knop knop-rand" type="button" data-dag="' + volgendeVrij.datum + '">Eerstvolgende vrije dag: ' + esc(datumKort(volgendeVrij.datum)) + ' ' + ic('pijl') + '</button>' : '<a class="knop knop-rand" href="' + WA + '">' + ic('whatsapp') + 'App Juniska</a>') + '</div>';
    };
    if (!dag || !dag.vrij) return geenPlek();
    api('slots?product=' + encodeURIComponent(p.id) + '&datum=' + datum).then(function (j) {
      if (houder.dataset.datum !== datum) return; /* intussen een andere dag gekozen */
      if (!j.slots.length) return geenPlek();
      slotsHouder.innerHTML = '<p class="stapvraag">Tik op een tijd:</p><div class="slots">' + j.slots.map(function (t) { return '<a class="slot" href="#massage/' + esc(p.id) + '/' + datum + '/' + t + '" aria-label="' + esc(t + ' tot ' + eindTijd(t, p.duur)) + '">' + t + '</a>'; }).join('') + '</div>';
    }).catch(function (e) { slotsHouder.innerHTML = '<div class="melding fout">' + esc(e.message) + '</div>'; });
  }
  function massageStap3(p, datum, tijd) {
    var korting = (info.kortingen || []).filter(function (k) { return !k.productIds || k.productIds.indexOf(p.id) >= 0; })[0];
    var cr = creditProduct(p.id);
    var html = '<section class="scherm">' + terug('#massage/' + p.id + '/' + datum, 'Terug naar dag en tijd') + stapBalk(3) + kopje(null, null, mij ? 'Bevestig je afspraak' : 'Je gegevens', null) +
      '<div class="samenvat"><div><span>Behandeling</span><b>' + esc(p.naam) + '</b></div><div><span>Wanneer</span><b>' + esc(dagTitel(datum)) + '<br>' + esc(tijd + ' tot ' + eindTijd(tijd, p.duur)) + '</b></div><div><span>Waar</span><b>' + esc((info.massages && info.massages.locatie) || 'Heerlen') + '</b></div></div>' +
      '<div class="kaart"><div class="binnen"><form class="formulier" data-form="massage" novalidate><input type="text" name="website" tabindex="-1" autocomplete="off" class="valkuil" aria-hidden="true">' +
      (mij ? ingelogdAls() : gegevensVelden()) +
      (cr ? '<div class="melding info">Je gebruikt 1 credit van je ' + esc(cr.omschrijving) + ' (nog ' + cr.resterend + ' over).</div>' :
        extraVeld('Cadeaubon of kortingscode?', codeVeld(massageCode, korting ? 'Nieuw bij Cura Thai? Met ' + korting.code + ' krijg je ' + euro(korting.bedrag) + ' korting op je ' + (korting.alleenNieuw ? 'eerste ' : '') + kortingDoel(korting.productIds) + '.' : ''), !!massageCode)) +
      extraVeld('Klachten of wensen doorgeven?', '<div class="veld"><label for="opm">Klachten of wensen <small>(niet verplicht)</small></label><textarea id="opm" name="opmerking" maxlength="300" placeholder="Bijvoorbeeld: last van mijn onderrug"></textarea></div>') +
      (cr ? '<div class="samenvat"><div class="totaal"><span>Te betalen</span><b>1 credit</b></div></div>' : '<div data-samenvat></div>') +
      '<div class="fout" data-fout hidden role="alert"></div><button class="knop knop-merk knop-breed knop-groot" type="submit">' + (cr ? 'Bevestig je afspraak' : info.online ? 'Naar betalen' : 'Vraag je afspraak aan') + ' ' + ic('pijl') + '</button>' +
      '<p class="noot-klein">' + esc(cr ? 'Je afspraak staat meteen vast.' : info.online ? 'Na betaling staat je afspraak vast.' : 'Juniska bevestigt je afspraak zo snel mogelijk. Daarna krijg je de factuur en een betaalverzoek.') + '</p></form></div></div>' + voet() + '</section>';
    toon(html);
    var mf = scherm.querySelector('form');
    mf._ctx = { soort: 'massage', productId: p.id };
    mf._samenvat = function (code) { return samenvatHtml([[p.naam, euro(p.prijs)]], p.prijs, code, info.online ? 'Je betaalt nu online' : 'Te betalen na bevestiging'); };
    werkSamenvatBij(mf);
    mf.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target; var data = formData(f);
      Object.assign(data, { soort: 'massage', productId: p.id, datum: datum, tijd: tijd });
      massageCode = data.kortingscode || '';
      if (!mij && !controleerGegevens(f, data)) return;
      if (!mij) bewaarGegevens(data);
      verstuur(f, 'boek', data, function (j) {
        if (j.klantToken) zetToken(j.klantToken);
        massageCode = ''; delete massageDagen[p.id];
        laadMij().then(function () { bevestiging(j.boeking.status === 'bevestigd' ? 'Je afspraak staat vast' : 'Je aanvraag is binnen', j.bericht, j.boeking, null, 'massage'); });
      });
    });
  }
  function eindTijd(t, duur) { var q = t.split(':').map(Number); var min = q[0] * 60 + q[1] + duur; return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
  function kiesMassageDag(datum) {
    var houder = scherm.querySelector('[data-massage-dag]'); if (!houder) return;
    var p = massageProducten().filter(function (x) { return x.id === houder.dataset.product; })[0]; if (!p) return;
    stilleHash('#massage/' + p.id + '/' + datum);
    tekenMassageDag(p, datum, true);
    var strip = houder.querySelector('[data-strip]'); var sel = strip && strip.querySelector('[aria-pressed="true"]');
    if (sel && (sel.offsetLeft < strip.scrollLeft || sel.offsetLeft + sel.offsetWidth > strip.scrollLeft + strip.clientWidth)) centreerStrip(houder);
  }

  /* kaarten */
  function schermKaarten() {
    var kaarten = info.producten.filter(function (p) { return p.soort === 'kaart' && p.prijs > 0; });
    var abos = abonnementen();
    var heb = function (id) { return mij && (mij.abonnementen || []).some(function (a) { return a.productId === id && a.actief; }); };
    var html = '<section class="scherm">' + terug(kaartenTerug.href, kaartenTerug.tekst) + kopje('Kaarten en abonnementen', 'cadeau', 'Vaker komen, minder betalen', 'Je credits staan meteen na betaling in de app.');
    if (kaarten.length) {
      html += '<h2 class="groep-titel">' + (kaarten.every(function (p) { return p.lesgroep === 'prive'; }) ? 'Privé yoga' : 'Rittenkaarten') + '</h2><div class="tegels">' + kaarten.map(function (p) {
        return '<div class="kaart"><div class="binnen"><span class="knopje">' + ic(p.lesgroep === 'prive' ? 'hart' : 'yoga') + '</span><h3>' + esc(p.naam) + '</h3><p>' + esc(p.omschrijving || '') + '</p><span class="prijs">' + euro(p.prijs) + ' <small>' + esc(p.credits + ' credits · ' + p.geldigMaanden + ' mnd geldig') + '</small></span><button class="knop knop-merk" type="button" data-koop="' + esc(p.id) + '">Koop deze kaart</button></div></div>';
      }).join('') + '</div>';
    }
    if (abos.length) {
      html += '<h2 class="groep-titel">Abonnementen</h2><p class="groep-tekst">Vaste massages per maand. Maandelijks opzegbaar.</p><div class="tegels">' + abos.map(function (p) {
        return '<div class="kaart"><div class="binnen"><span class="knopje">' + ic('handen') + '</span><h3>' + esc(p.naam) + '</h3><p>' + esc(p.omschrijving || '') + '</p>' +
          '<span class="prijs">' + euro(p.prijs) + ' <small>per maand</small></span>' +
          '<ul class="punten"><li>' + ic('check') + esc(aboCredits(p)) + '</li><li>' + ic('check') + 'Maandelijks opzegbaar</li></ul>' +
          (heb(p.id) ? '<span class="badge groen">' + ic('check') + 'Dit abonnement heb je al</span>' : '<button class="knop knop-merk" type="button" data-koop="' + esc(p.id) + '">Neem dit abonnement</button>') + '</div></div>';
      }).join('') + '</div>';
    }
    /* groepslessen hebben geen kaarten meer: kort uitleggen waar die lopen */
    html += '<h2 class="groep-titel">Groepslessen</h2><div class="kaart vlak"><div class="binnen"><span class="knopje">' + ic('yoga') + '</span><h3>' + esc(lid() ? 'Je bent lid via Omnisport' : 'Lid worden via Omnisport Amstenrade') + '</h3>' +
      '<p>' + esc(lid() ? 'Je meldt je in de app aan voor je lessen, ' + perWeekTekst(lid().perWeek) + '.' : 'Je eerste ' + proefMax() + ' lessen zijn gratis. Daarna word je lid via Omnisport Amstenrade, vanaf ' + euro(vanafPrijs()) + ' per maand. Hier koop je dus geen kaart voor groepslessen.') + '</p>' +
      '<a class="knop knop-rand" href="#lessen">Naar het lesrooster ' + ic('pijl') + '</a></div></div>';
    if (links().length) {
      html += '<h2 class="groep-titel">Online</h2><div class="tegels">' + links().map(linkKaart).join('') + '</div>';
    }
    html += voet() + '</section>';
    toon(html);
  }
  function linkKaart(l) {
    return '<div class="kaart"><div class="binnen"><span class="knopje">' + ic('scherm') + '</span><h3>' + esc(l.naam) + '</h3><p>' + esc(l.omschrijving || '') + '</p>' +
      (l.prijs ? '<span class="prijs">' + euro(l.prijs) + ' <small>' + esc(l.per || '') + '</small></span>' : '') +
      '<a class="knop knop-rand" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.knop || 'Bekijk') + ' ' + ic('pijl') + '<span class="sr-only"> (opent in een nieuw venster)</span></a></div></div>';
  }
  function paneelKoop(id) {
    var p = info.producten.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var abo = p.soort === 'abonnement';
    var html = '<div class="paneel-kop"><div><span class="eyebrow">' + ic(abo ? 'handen' : 'cadeau') + (abo ? 'Abonnement' : 'Rittenkaart') + '</span><h2>' + esc(p.naam) + '</h2><p>' + esc(abo ? euro(p.prijs) + ' per maand: ' + aboCredits(p) + '. Maandelijks opzegbaar.' : p.credits + ' credits, ' + p.geldigMaanden + ' maanden geldig.') + '</p></div><button class="sluitknop" type="button" data-sluit aria-label="Sluiten">' + ic('sluit') + '</button></div>' +
      '<form class="formulier" data-form="koop" novalidate>' + (mij ? '' : gegevensVelden()) + codeVeld('') +
      '<div data-samenvat></div><div class="fout" data-fout hidden role="alert"></div>' +
      '<button class="knop knop-merk knop-breed" type="submit">' + (info.online ? 'Naar betalen' : 'Bestel en ontvang een betaalverzoek') + ' ' + ic('pijl') + '</button>' +
      (abo ? '<p class="noot-klein">Elke maand krijg je een nieuwe factuur. Na betaling staan je credits klaar. Opzeggen doe je zelf in de app, onder Mijn.</p>' : '') + '</form>';
    var pan = openPaneel(html);
    var form = pan.querySelector('form');
    form._ctx = { soort: 'koop', productId: p.id };
    form._samenvat = function (code) { return samenvatHtml([[abo ? 'Eerste maand' : p.naam, euro(p.prijs)]], p.prijs, code, 'Te betalen'); };
    werkSamenvatBij(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; var data = formData(f); data.productId = p.id;
      if (!mij && !controleerGegevens(f, data)) return;
      verstuur(f, 'koop', data, function (j) { sluitPaneel(); if (j.klantToken) zetToken(j.klantToken); laadMij().then(function () { bevestiging(abo ? 'Je abonnement is afgesloten' : 'Je bestelling is binnen', j.bericht, null); }); });
    });
  }

  /* retraites */
  function retraiteBeeld(r) { return '../assets/img/retraite-' + esc(String(r.id).split('-')[1] || '') + '-800.webp'; }
  function retraitePlekken(r) {
    if (r.vrij == null) return '';
    return '<span class="plekken-label' + (r.vrij <= 3 ? ' weinig' : '') + '">' + (r.vrij > 0 ? 'Nog ' + r.vrij + ' ' + (r.vrij === 1 ? 'plek' : 'plekken') + ' vrij' : 'Vol') + '</span>';
  }
  /* "Maximaal 10 deelnemers · nog 9 plekken vrij" */
  function retraiteGroep(r) {
    if (!r.max) return '';
    return '<p class="groepgrootte">' + ic('groep') + '<span>Maximaal ' + r.max + ' deelnemers' + (r.vrij != null ? ' · ' + (r.vrij > 0 ? 'nog ' + r.vrij + ' ' + (r.vrij === 1 ? 'plek' : 'plekken') + ' vrij' : 'vol') : '') + '</span></p>';
  }
  var MAIA = 'Na je aanmelding neemt Juniska persoonlijk contact met je op. De betaling loopt via Maia Retreats, de organisatie van de reis: zij sturen je de bevestiging, de betaalmogelijkheden en informatie over verzekering en garantie.';
  function schermRetraites(id) {
    var lijst = retraites();
    if (id) {
      var r = lijst.filter(function (x) { return x.id === id; })[0];
      if (r) return schermRetraiteForm(r);
      melding = { soort: 'info', tekst: 'Deze retraite staat niet (meer) open. Hieronder zie je wat er wel is.' };
    }
    var html = '<section class="scherm">' + terug('#home', 'Terug naar home') + kopje('Retraites', 'zon', 'Een week voor jezelf', 'Zeven dagen in de bergen boven Málaga, samen met Juniska. Yoga, massage, goed eten en tijd om bij te komen.');
    if (!lijst.length) html += '<p class="leeg">Er staan nu geen retraites gepland. App Juniska als je op de hoogte wilt blijven.</p>';
    html += lijst.map(function (r) {
      var vol = r.vrij === 0;
      return '<article class="kaart retraite"><div class="binnen"><div class="beeld"><img src="' + retraiteBeeld(r) + '" data-terugval="../assets/img/malaga-villa-600.webp" alt="" width="800" height="600" loading="lazy">' + retraitePlekken(r) + '</div>' +
        '<div class="tekst"><span class="eyebrow">' + ic('kalender') + esc(periodeTekst(r.van, r.tot)) + '</span><h2>' + esc(r.naam) + '</h2>' +
        '<p class="waar">' + ic('pin') + '<span>' + esc(r.locatie || '') + '</span></p>' +
        '<p>' + esc(r.omschrijving || '') + '</p>' +
        '<span class="prijs">vanaf ' + euro(r.prijs) + ' <small>p.p.</small></span>' + retraiteGroep(r) +
        (vol ? '<p class="melding info">Deze retraite is vol. App Juniska, dan zet zij je op de wachtlijst.</p><a class="knop knop-rand" href="' + WA + '">' + ic('whatsapp') + 'App Juniska</a>' : '<a class="knop knop-merk" href="#retraites/' + esc(r.id) + '">Meld je aan ' + ic('pijl') + '</a>') +
        '</div></div></article>';
    }).join('');
    html += '<div class="kaart vlak"><div class="binnen"><h3>Eerst even overleggen?</h3><p>Juniska vertelt je graag meer over het programma, de kamers en de reis.</p><div class="rij">' + contactKnoppen() + '</div></div></div>' + voet() + '</section>';
    toon(html);
  }
  var KAMERS = ['Gedeelde tweepersoonskamer (aparte bedden)', 'Samen met mijn reisgenoot', 'Eenpersoonskamer (prijs op aanvraag)'];
  function schermRetraiteForm(r) {
    var max = Math.max(1, Math.min(6, r.vrij == null ? 6 : r.vrij));
    if (r.vrij === 0) { melding = { soort: 'info', tekst: 'De ' + r.naam + ' is vol. App Juniska, dan zet zij je op de wachtlijst.' }; ga('#retraites', true); return; }
    var html = '<section class="scherm"><a class="knop knop-tekst terug" href="#retraites">' + ic('links') + 'Terug naar alle retraites</a>' +
      kopje('Aanmelden retraite', 'zon', r.naam, periodeTekst(r.van, r.tot) + ' · ' + (r.locatie || '')) +
      '<div class="kaart"><div class="binnen"><form class="formulier" data-form="retraite" novalidate><input type="text" name="website" tabindex="-1" autocomplete="off" class="valkuil" aria-hidden="true">' +
      '<div class="veld"><span class="label" id="personen-label">Met hoeveel personen kom je?</span><div class="stepper" role="group" aria-labelledby="personen-label">' +
      '<button type="button" data-stepper="-1" aria-label="Eén persoon minder" disabled>−</button><output data-personen-tekst aria-live="polite">1 persoon</output><button type="button" data-stepper="1" aria-label="Eén persoon meer"' + (max <= 1 ? ' disabled' : '') + '>+</button>' +
      '<input type="hidden" name="personen" value="1" data-max="' + max + '"></div>' + (r.vrij != null || r.max ? '<small>' + esc((r.max ? 'Maximaal ' + r.max + ' deelnemers. ' : '') + (r.vrij != null ? 'Er ' + (r.vrij === 1 ? 'is nog 1 plek' : 'zijn nog ' + r.vrij + ' plekken') + ' vrij.' : '')) + '</small>' : '') + '</div>' +
      '<fieldset class="veld"><legend>Kamer</legend><div class="keuzes">' + KAMERS.map(function (k, i) {
        return '<label><input type="radio" name="kamer" value="' + esc(k) + '"' + (i === 0 ? ' checked' : '') + '><span class="vak"><b>' + esc(k.replace(/ \(.*\)$/, '')) + '</b><small>' + esc(i === 0 ? 'Aparte bedden, de prijs vanaf ' + euro(r.prijs) + ' p.p.' : i === 1 ? 'Je deelt de kamer met wie je meeneemt' : 'Prijs op aanvraag, Juniska laat het je weten') + '</small></span></label>';
      }).join('') + '</div></fieldset>' +
      '<div class="veld" data-medereizigers hidden><label for="mede">Naam van je medereiziger(s)</label><input id="mede" name="medereizigers" maxlength="200" autocomplete="off"><small>Zo weet Juniska met wie je komt.</small></div>' +
      '<div class="veld"><label for="opm">Wil je Juniska iets laten weten? <small>(niet verplicht)</small></label><textarea id="opm" name="opmerking" maxlength="300" placeholder="Bijvoorbeeld een dieetwens of blessure"></textarea></div>' +
      (mij ? '' : gegevensVelden()) +
      '<div data-samenvat></div><p class="maia">' + ic('vliegtuig') + '<span>' + esc(MAIA) + '</span></p><div class="fout" data-fout hidden role="alert"></div>' +
      '<button class="knop knop-merk knop-breed" type="submit">Meld je aan ' + ic('pijl') + '</button>' +
      '<p class="noot-klein">Je betaalt nu nog niets. Annuleren of wijzigen gaat via Juniska, bel of app haar gerust.</p></form></div></div>' + voet() + '</section>';
    toon(html);
    var form = scherm.querySelector('form');
    form._ctx = { soort: 'retraite', productId: r.id };
    form._samenvat = function (code) {
      var n = Number(form.querySelector('[name="personen"]').value) || 1;
      var kamer = (form.querySelector('[name="kamer"]:checked') || {}).value || KAMERS[0];
      var regels = [['Retraite', r.naam], ['Personen', n + ' × ' + euro(r.prijs)], ['Kamer', kamer.replace(/ \(.*\)$/, '')]];
      return samenvatHtml(regels, r.prijs * n, null, 'Indicatie', (kamer === KAMERS[2] ? 'Voor een eenpersoonskamer geldt een toeslag. ' : '') + 'Indicatie, de definitieve prijs krijg je van Maia Retreats.');
    };
    werkSamenvatBij(form);
    form.addEventListener('change', function (e) { if (e.target.name === 'kamer') werkSamenvatBij(form); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target; var data = formData(f);
      data.soort = 'retraite'; data.productId = r.id; data.personen = Number(data.personen) || 1; delete data.kortingscode;
      if (data.personen < 2) delete data.medereizigers;
      if (!mij && !controleerGegevens(f, data)) return;
      verstuur(f, 'boek', data, function (j) {
        if (j.klantToken) zetToken(j.klantToken);
        laadMij().then(function () { bevestiging('Je aanmelding is binnen', j.bericht, j.boeking, '<div class="rij midden">' + contactKnoppen() + '</div>', 'home'); });
      });
    });
  }
  function stepper(knop) {
    var f = knop.closest('form'); var inp = f.querySelector('[name="personen"]');
    var max = Number(inp.dataset.max) || 6;
    var n = Math.max(1, Math.min(max, (Number(inp.value) || 1) + Number(knop.dataset.stepper)));
    inp.value = n;
    f.querySelector('[data-personen-tekst]').textContent = n + ' ' + (n === 1 ? 'persoon' : 'personen');
    f.querySelector('[data-stepper="-1"]').disabled = n <= 1;
    f.querySelector('[data-stepper="1"]').disabled = n >= max;
    f.querySelector('[data-medereizigers]').hidden = n < 2;
    veldFout(f, 'personen', '');
    werkSamenvatBij(f);
  }

  /* mij */
  function schermMij() {
    if (!token) return ga('#inloggen', true);
    scherm.innerHTML = '<section class="scherm"><p class="laden">Je gegevens laden...</p></section>';
    laadMij().then(function (j) {
      if (!j) return ga('#inloggen', true);
      var v = j.vandaag || vandaag();
      var komend = j.boekingen.filter(function (b) { return eindDatum(b) >= v && b.status !== 'geannuleerd'; }).sort(function (a, b) { return (a.datum + a.tijd).localeCompare(b.datum + b.tijd); });
      var eerder = j.boekingen.filter(function (b) { return eindDatum(b) < v || b.status === 'geannuleerd'; }).slice(0, 10);
      var abos = j.abonnementen || []; var wacht = j.wachtlijst || [];
      var open = j.facturen.filter(function (f) { return f.status === 'open'; });
      var html = '<section class="scherm">' + kopje('Mijn Cura Thai', 'hart', 'Hoi ' + voornaam(j.klant.naam), j.klant.email) +
        '<h2>Komende afspraken</h2>' + (komend.length ? komend.map(afspraakHtml).join('') : '<div class="leeg geen-dag"><p>Nog niets gepland.</p><div class="knoprij twee"><a class="knop knop-rand" href="#lessen">Les boeken</a><a class="knop knop-rand" href="#massage">Massage boeken</a></div></div>') +
        '<h2>Je credits</h2>' + (j.credits.length ? j.credits.map(function (c) { return '<div class="credit"><span class="knopje klein">' + ic(c.lesgroep ? 'yoga' : 'handen') + '</span><b>' + esc(c.omschrijving) + '</b><span class="tel">' + c.resterend + '<small>van ' + c.totaal + '</small></span><small>' + (c.geldigTot ? 'Geldig tot ' + esc(datumTekst(c.geldigTot, true)) : 'Onbeperkt geldig') + '</small></div>'; }).join('') : '<p class="leeg">Geen credits. <a class="voetlink" href="#kaarten">Bekijk de kaarten en abonnementen</a>.</p>') +
        (j.credits.length ? '<p class="kleinlinks"><a href="#kaarten">' + ic('cadeau') + 'Kaarten en abonnementen</a></p>' : '') +
        lessenBlok(j) +
        (abos.length ? '<h2>Abonnement</h2>' + abos.map(function (a) {
          return '<div class="abo"><span class="knopje klein">' + ic('handen') + '</span><b>' + esc(a.naam) + '</b>' +
            (a.actief ? '<button class="knop knop-tekst knop-klein" type="button" data-opzeggen="' + esc(a.id) + '">Opzeggen</button>' : '<span class="badge grijs">Opgezegd</span>') +
            '<small>' + esc(a.actief ? euro(a.prijs) + ' per maand · volgende factuur ' + datumTekst(a.volgende, true) : 'Loopt tot en met ' + datumTekst(a.eindigtOp, true)) + '</small></div>';
        }).join('') : '') +
        (wacht.length ? '<h2>Wachtlijst</h2>' + wacht.map(function (w) {
          return '<div class="abo"><span class="knopje klein">' + ic('klok') + '</span><b>' + esc(w.activiteit) + '</b><button class="knop knop-tekst knop-klein" type="button" data-wacht-af="' + esc(w.sessieKey) + '">Van de wachtlijst af</button>' +
            '<small>' + esc(datumTekst(w.datum) + ' om ' + w.tijd + ' · ' + w.locatie) + (w.gemeld ? ' · <a class="voetlink" href="#lessen/' + esc(w.datum) + '">Er is een plek vrij, meld je snel aan</a>' : '') + '</small></div>';
        }).join('') : '') +
        '<h2>Facturen</h2>' + (j.facturen.length ? j.facturen.map(function (f) {
          var st = { open: 'Nog te betalen', betaald: 'Betaald', vervallen: 'Vervallen' }[f.status] || f.status;
          return '<div class="factuur' + (f.status === 'vervallen' ? ' vervallen' : '') + '"><b>' + esc(f.omschrijving) + '</b><div class="acties">' + (f.status === 'open' && info.online ? '<a class="knop knop-merk knop-klein" href="../api/app/betaal/' + esc(f.id) + '">Betaal</a>' : '') + '<a class="knop knop-rand knop-klein" href="../api/app/factuur/' + esc(f.id) + '.pdf?k=' + encodeURIComponent(token) + '" target="_blank" rel="noopener">PDF</a></div><small>' + esc(f.id + ' · ' + (/^\d{4}-\d\d-\d\d$/.test(f.datum) ? datumLang(f.datum) : f.datum) + ' · ' + euro(f.totaal) + ' · ' + st) + '</small></div>';
        }).join('') : '<p class="leeg">Nog geen facturen.</p>') +
        (eerder.length ? '<h2>Eerder</h2>' + eerder.map(afspraakHtml).join('') : '') +
        '<div class="rij midden"><a class="knop knop-rand" href="https://wa.me/31629129753">' + ic('whatsapp') + 'App Juniska</a><button class="knop knop-tekst" type="button" data-uitloggen>Uitloggen</button></div>' + '<button class="installeer-link" type="button" data-installeer="Cura Thai">' + ic('plus') + 'Zet de app op je beginscherm</button>' + voet() + '</section>';
      if (open.length && !info.online && melding && melding.betaald) melding = null;
      toon(html);
    });
  }
  /* blok Lessen: lid via Omnisport, of hoeveel proeflessen je al gebruikt hebt */
  function lessenBlok(j) {
    var l = j.lidmaatschap && j.lidmaatschap.actief ? j.lidmaatschap : null;
    if (l) return '<h2>Lessen</h2><div class="abo"><span class="knopje klein">' + ic('check') + '</span><b>Lid via Omnisport Amstenrade</b><span class="badge groen">Actief</span><small>' + esc(perWeekTekst(l.perWeek) + (l.sinds ? ' · sinds ' + datumLang(l.sinds) : '')) + '</small></div>';
    var pl = j.proeflessen || { gebruikt: 0, max: proefMax() };
    var op = pl.gebruikt >= pl.max;
    return '<h2>Lessen</h2><div class="abo"><span class="knopje klein">' + ic('yoga') + '</span><b>Gratis proeflessen</b><span class="badge ' + (op ? 'oranje' : 'grijs') + '">' + Math.min(pl.gebruikt, pl.max) + ' van ' + pl.max + ' gebruikt</span><small>' +
      esc(op ? 'Je proeflessen zijn gebruikt. Blijf meedoen als lid via Omnisport Amstenrade, vanaf ' + euro(vanafPrijs()) + ' per maand.' : pl.gebruikt ? 'Je hebt er nog ' + (pl.max - pl.gebruikt) + ' over. Daarna word je lid via Omnisport Amstenrade.' : 'Je eerste ' + pl.max + ' lessen zijn gratis.') + '</small></div>' +
      (op ? '<details class="omni-uitleg"><summary><span>Zo word je lid</span>' + ic('rechts') + '</summary>' + omnisportKaart() + '</details>' : '');
  }
  function eindDatum(b) { return b.soort === 'retraite' && b.tot ? b.tot : b.datum; }
  function betaalNoot(b) {
    var n = [];
    if (b.betaalwijze === 'credit') n.push('met credit');
    else if (b.betaalwijze === 'proefles') n.push('gratis proefles');
    else if (b.betaalwijze === 'cadeaubon') n.push('Betaald met cadeaubon');
    else if (b.betaalwijze === 'lidmaatschap') n.push('met je lidmaatschap');
    return n;
  }
  function retraiteHtml(b) {
    var voorbij = eindDatum(b) < vandaag() || b.status === 'geannuleerd';
    var wat = [b.personen + ' ' + (b.personen === 1 ? 'persoon' : 'personen')];
    if (b.kamer) wat.push(String(b.kamer).replace(/ \(.*\)$/, ''));
    var noot = betaalNoot(b);
    if (b.status === 'bevestigd' && !voorbij) noot.unshift('Maia Retreats stuurt je de betaalgegevens');
    if (b.tegoedTerug) noot.push('Het tegoed staat weer op je cadeaubon');
    return '<article class="afspraak' + (voorbij ? ' voorbij' : '') + '"><div class="tussen"><span class="wanneer">' + esc(periodeTekst(b.datum, b.tot)) + '</span>' + badge(b) + '</div>' +
      '<span class="wat">' + esc(b.productNaam) + '</span><span class="waar">' + esc(wat.join(' · ') + (b.locatie ? ' · ' + b.locatie : '')) + '</span>' +
      (noot.length ? '<span class="waar">' + esc(noot.join(' · ')) + '</span>' : '') +
      (!voorbij ? '<div class="rij" style="margin-top:.3rem">' + (b.status === 'wacht_op_betaling' && b.factuurId && info.online ? '<a class="knop knop-merk knop-klein" href="../api/app/betaal/' + esc(b.factuurId) + '">Betaal nu</a>' : '') + contactKnoppen() + '</div>' : '') + '</article>';
  }
  function afspraakHtml(b) {
    if (b.soort === 'retraite') return retraiteHtml(b);
    var les = b.soort === 'les'; var voorbij = b.datum < vandaag() || b.status === 'geannuleerd';
    var uren = urenTot(b.datum, b.tijd);
    var grens = les ? ((info.lessen && info.lessen.annulerenUren) || 2) : b.annulerenUren;
    var kan = !voorbij && ['bevestigd', 'aangevraagd', 'wacht_op_betaling', 'te_bevestigen'].indexOf(b.status) >= 0;
    var actie = '';
    if (kan) {
      if (b.status === 'wacht_op_betaling' && b.factuurId && info.online) actie += '<a class="knop knop-merk knop-klein" href="../api/app/betaal/' + esc(b.factuurId) + '">Betaal nu</a>';
      if (grens == null && !les) actie += '<a class="knop knop-rand knop-klein" href="https://wa.me/31629129753">' + ic('whatsapp') + 'Verzetten? App Juniska</a>';
      else if (uren >= grens) actie += '<button class="knop knop-tekst knop-klein" type="button" data-annuleer="' + esc(b.id) + '">' + (les ? 'Afmelden' : 'Annuleren') + '</button>';
      else actie += '<a class="knop knop-rand knop-klein" href="tel:+31629129753">' + ic('telefoon') + 'Verhinderd? Bel Juniska</a>';
    }
    return '<article class="afspraak' + (voorbij ? ' voorbij' : '') + '"><div class="tussen"><span class="wanneer">' + esc(datumTekst(b.datum)) + ' om ' + esc(b.tijd) + '</span>' + badge(b) + '</div><span class="wat">' + esc(les ? b.activiteit : b.productNaam) + '</span><span class="waar">' + esc(les ? b.locatie + ' · ' + b.adres : (info.massages && info.massages.locatie) || '') + (betaalNoot(b).length ? ' · ' + betaalNoot(b).join(' · ') : '') + '</span>' + (b.tegoedTerug ? '<span class="waar">Het tegoed staat weer op je cadeaubon.</span>' : '') + (actie ? '<div class="rij" style="margin-top:.3rem">' + actie + '</div>' : '') + '</article>';
  }
  function annuleer(b) {
    var les = b.soort === 'les';
    var html = '<div class="paneel-kop"><div><h2>' + (les ? 'Afmelden voor deze les?' : 'Afspraak annuleren?') + '</h2><p>' + esc((les ? b.activiteit : b.productNaam) + ', ' + datumTekst(b.datum) + ' om ' + b.tijd) + '</p></div><button class="sluitknop" type="button" data-sluit aria-label="Sluiten">' + ic('sluit') + '</button></div>' +
      '<p>' + (b.betaalwijze === 'credit' ? 'Je credit komt terug op je kaart.' : b.betaalwijze === 'proefles' ? 'Je gratis proefles blijft beschikbaar voor een andere keer.' : b.betaalwijze === 'lidmaatschap' ? 'Deze les telt dan niet meer mee voor die week.' : 'Juniska krijgt hiervan bericht.') + '</p><div class="fout" data-fout hidden role="alert"></div>' +
      '<div class="knoprij twee"><button class="knop knop-merk" type="button" data-bevestig-annuleer="' + esc(b.id) + '">Ja, ' + (les ? 'meld me af' : 'annuleer') + '</button><button class="knop knop-rand" type="button" data-sluit>Nee, laat staan</button></div>';
    openPaneel(html);
  }

  /* wachtlijst */
  function paneelWachtlijst(key) {
    var s = (sessies || []).filter(function (x) { return x.key === key; })[0];
    if (!s) return;
    var html = '<div class="paneel-kop"><div><span class="eyebrow">' + ic('klok') + 'Wachtlijst</span><h2>' + esc(s.activiteit) + '</h2><p>' + esc(datumTekst(s.datum) + ' om ' + s.tijd + ' · ' + s.locatie) + '</p></div><button class="sluitknop" type="button" data-sluit aria-label="Sluiten">' + ic('sluit') + '</button></div>' +
      '<form class="formulier" data-form="wachtlijst" novalidate><input type="text" name="website" tabindex="-1" autocomplete="off" class="valkuil" aria-hidden="true">' +
      '<p>Deze les is vol. Komt er een plek vrij, dan krijg je meteen een mail. Wie dan het eerst reageert, heeft de plek.</p>' +
      (s.wachtlijst > 0 ? '<p class="melding info">' + esc(s.wachtlijst === 1 ? 'Er staat al 1 persoon op de wachtlijst.' : 'Er staan al ' + s.wachtlijst + ' mensen op de wachtlijst.') + '</p>' : '') +
      (mij ? '' : gegevensVelden()) +
      '<div class="fout" data-fout hidden role="alert"></div><button class="knop knop-merk knop-breed" type="submit">Zet me op de wachtlijst ' + ic('pijl') + '</button></form>';
    var p = openPaneel(html);
    p.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target; var data = formData(f); data.sessieKey = key;
      if (!mij && !controleerGegevens(f, data)) return;
      verstuur(f, 'wachtlijst', data, function (j) {
        sluitPaneel();
        if (j.klantToken) zetToken(j.klantToken);
        melding = { soort: 'goed', tekst: j.bericht || 'Je staat op de wachtlijst.' };
        laadMij().then(herlaadLessen);
      });
    });
  }
  function vanWachtlijstAf(key, knop) {
    knop.disabled = true;
    api('wachtlijst/af', { sessieKey: key }).then(function (j) {
      melding = { soort: 'goed', tekst: j.bericht || 'Je staat niet meer op de wachtlijst.' };
      if ((location.hash || '').indexOf('#lessen') === 0) herlaadLessen(); else schermMij();
    }).catch(function (err) { knop.disabled = false; melding = { soort: 'fout', tekst: err.message }; if ((location.hash || '').indexOf('#lessen') === 0) herlaadLessen(); else schermMij(); });
  }

  /* abonnement opzeggen */
  function paneelOpzeggen(id) {
    var a = mij && (mij.abonnementen || []).filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var tot = a.volgende ? plusDagen(a.volgende, -1) : '';
    var html = '<div class="paneel-kop"><div><h2>Abonnement opzeggen?</h2><p>' + esc(a.naam) + '</p></div><button class="sluitknop" type="button" data-sluit aria-label="Sluiten">' + ic('sluit') + '</button></div>' +
      '<p>' + esc((tot ? 'Je lopende maand loopt gewoon door tot en met ' + datumTekst(tot, true) + '. ' : '') + 'Daarna krijg je geen nieuwe factuur meer. Je credits blijven geldig tot hun vervaldatum.') + '</p>' +
      '<div class="fout" data-fout hidden role="alert"></div>' +
      '<div class="knoprij twee"><button class="knop knop-merk" type="button" data-bevestig-opzeggen="' + esc(a.id) + '">Ja, zeg op</button><button class="knop knop-rand" type="button" data-sluit>Nee, laat lopen</button></div>';
    openPaneel(html);
  }

  /* inloggen */
  function schermInloggen() {
    var voor = inlogVoor; inlogVoor = null;
    var email = (voor && voor.email) || leesGegevens().email || '';
    toon('<section class="scherm">' + terug('#home', 'Terug naar home') + kopje(null, null, 'Je persoonlijke link', 'Vul je e-mailadres in. Je krijgt een mail met een link waarmee je meteen in je eigen Cura Thai app zit, zonder wachtwoord.') +
      '<div class="kaart"><div class="binnen"><form class="formulier" data-form="login" novalidate><div class="veld"><label for="lemail">E-mailadres</label><input id="lemail" name="email" type="email" autocomplete="email" inputmode="email" required value="' + esc(email) + '"></div><div class="fout" data-fout hidden role="alert"></div><button class="knop knop-merk knop-breed knop-groot" type="submit">' + ic('mail') + 'Stuur mijn link</button></form></div></div>' +
      '<div class="kaart vlak"><div class="binnen"><h2 class="klein-kop">Klant van de oude app?</h2><p>Je hoeft niets opnieuw aan te maken. Juniska heeft je gegevens, credits en lidmaatschap overgezet. Je krijgt je persoonlijke link per mail; kun je die niet vinden, vraag hem dan hierboven opnieuw aan.</p></div></div>' +
      '<div class="kaart vlak"><div class="binnen"><h2 class="klein-kop">Nog nooit geboekt?</h2><p>Dan heb je geen link nodig. Je krijgt hem vanzelf na je eerste boeking.</p><div class="knoprij twee"><a class="knop knop-rand" href="#lessen">Les boeken</a><a class="knop knop-rand" href="#massage">Massage boeken</a></div></div></div>' + voet() + '</section>');
    var form = scherm.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; var d = formData(f);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { veldFout(f, 'email', 'Vul een geldig e-mailadres in.'); return; }
      veldFout(f, 'email', '');
      verstuur(f, 'login', { email: d.email }, function (j) {
        f.innerHTML = '<div class="melding ' + (j.verzonden ? 'goed' : 'info') + '" role="status">' + esc(j.bericht) + '</div>' +
          (j.verzonden ? '' : '<a class="knop knop-rand" href="' + WA + '">' + ic('whatsapp') + 'App Juniska</a>');
      });
    });
    /* vanaf "Je bent al klant": meteen versturen */
    if (voor && voor.direct && email) {
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  }

  /* ---------- paneel ---------- */
  function openPaneel(html) {
    paneelHouder.innerHTML = '<div class="paneel-achter" data-achter><div class="paneel" role="dialog" aria-modal="true"><div class="greep" aria-hidden="true"></div>' + html + '</div></div>';
    document.body.style.overflow = 'hidden';
    var eerste = paneelHouder.querySelector('input:not([type=hidden]):not([type=radio]), button[type=submit]'); if (eerste) setTimeout(function () { eerste.focus(); }, 50);
    return paneelHouder.querySelector('.paneel');
  }
  function sluitPaneel() { paneelHouder.innerHTML = ''; document.body.style.overflow = ''; }

  /* ---------- klikken ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-sluit],[data-achter],[data-afmelden],[data-filter],[data-dag],[data-meer-dagen],[data-strip-schuif],[data-link-opnieuw],[data-koop],[data-annuleer],[data-bevestig-annuleer],[data-uitloggen],[data-tip-sluit],[data-wacht],[data-wacht-af],[data-opzeggen],[data-bevestig-opzeggen],[data-code-toepassen],[data-stepper]');
    if (!t) return;
    if (t.hasAttribute('data-achter') && e.target !== t) return;
    if (t.hasAttribute('data-sluit') || t.hasAttribute('data-achter')) return sluitPaneel();
    if (t.dataset.afmelden) return afmelden(t.dataset.afmelden);
    if (t.dataset.filter) { lesFilter[t.dataset.filter] = lesFilter[t.dataset.filter] === t.dataset.waarde ? '' : t.dataset.waarde; if (t.dataset.filter === 'activiteit' && !t.dataset.waarde) lesFilter.locatie = ''; return tekenLesInhoud(true); }
    if (t.dataset.dag) return scherm.querySelector('[data-massage-dag]') ? kiesMassageDag(t.dataset.dag) : kiesLesDag(t.dataset.dag);
    if (t.hasAttribute('data-meer-dagen')) {
      var md = scherm.querySelector('[data-massage-dag]');
      if (md) { massageAantalDagen += 14; var mp = massageProducten().filter(function (x) { return x.id === md.dataset.product; })[0]; if (mp) tekenMassageDag(mp, md.dataset.datum, true); }
      else { lesAantalDagen += 14; tekenLesInhoud(true); }
      return;
    }
    if (t.dataset.stripSchuif) { var st = t.parentNode.querySelector('[data-strip]'); if (st) st.scrollBy({ left: Number(t.dataset.stripSchuif) * st.clientWidth * 0.8, behavior: 'smooth' }); return; }
    if (t.hasAttribute('data-link-opnieuw')) { inlogVoor = { email: alKlant && alKlant.email, direct: true }; return ga('#inloggen'); }
    if (t.dataset.koop) return paneelKoop(t.dataset.koop);
    if (t.dataset.annuleer) { var b = mij && mij.boekingen.filter(function (x) { return x.id === t.dataset.annuleer; })[0]; if (b) annuleer(b); return; }
    if (t.dataset.bevestigAnnuleer) {
      t.disabled = true;
      api('annuleer', { boekingId: t.dataset.bevestigAnnuleer }).then(function () { sluitPaneel(); melding = { soort: 'goed', tekst: 'Geregeld. Je afspraak is geannuleerd.' }; if ((location.hash || '').indexOf('#lessen') === 0) laadMij().then(herlaadLessen); else schermMij(); })
        .catch(function (err) { t.disabled = false; var f = paneelHouder.querySelector('[data-fout]'); if (f) { f.textContent = err.message; f.hidden = false; } });
      return;
    }
    if (t.dataset.wacht) return paneelWachtlijst(t.dataset.wacht);
    if (t.dataset.wachtAf) return vanWachtlijstAf(t.dataset.wachtAf, t);
    if (t.dataset.opzeggen) return paneelOpzeggen(t.dataset.opzeggen);
    if (t.dataset.bevestigOpzeggen) {
      t.disabled = true;
      api('abonnement/opzeggen', { abonnementId: t.dataset.bevestigOpzeggen }).then(function (j) { sluitPaneel(); melding = { soort: 'goed', tekst: j.bericht || 'Je abonnement is opgezegd.' }; schermMij(); })
        .catch(function (err) { t.disabled = false; var f = paneelHouder.querySelector('[data-fout]'); if (f) { f.textContent = err.message; f.hidden = false; } });
      return;
    }
    if (t.hasAttribute('data-code-toepassen')) return codeToepassen(t.closest('form'));
    if (t.dataset.stepper) return stepper(t);
    if (t.hasAttribute('data-uitloggen')) { zetToken(''); mij = null; sessies = null; melding = { soort: 'info', tekst: 'Je bent uitgelogd. Tot de volgende keer!' }; ga('#home'); return; }
    if (t.hasAttribute('data-tip-sluit')) { try { localStorage.setItem('ct_tip', '1'); } catch (x) {} document.querySelector('[data-tip]').innerHTML = ''; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && paneelHouder.firstChild) sluitPaneel();
    if (e.key === 'Enter' && e.target.name === 'kortingscode' && e.target.form) { e.preventDefault(); codeToepassen(e.target.form); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.name === 'kortingscode' && e.target.form) codeGewijzigd(e.target.form);
    /* foutmelding bij een veld verdwijnt zodra je het aanpast */
    var v = e.target.closest && e.target.closest('.veld.mis'); if (v && e.target.form && e.target.name !== 'kortingscode') veldFout(e.target.form, e.target.name, '');
  });
  /* foto bestaat (nog) niet: terugvallen op een vaste foto, zonder inline onerror (CSP) */
  document.addEventListener('error', function (e) { var img = e.target; if (img && img.tagName === 'IMG' && img.dataset.terugval && img.getAttribute('src') !== img.dataset.terugval) img.src = img.dataset.terugval; }, true);

  /* ---------- routing ---------- */
  var routes = { home: schermHome, lessen: schermLessen, aanmelden: schermAanmelden, massage: schermMassage, kaarten: schermKaarten, retraites: schermRetraites, mij: schermMij, inloggen: schermInloggen, klaar: schermKlaar, 'al-klant': schermAlKlant };
  /* welk tabblad oplicht: altijd het onderdeel waar je bent */
  var TAB = { home: 'home', lessen: 'lessen', aanmelden: 'lessen', massage: 'massage', retraites: 'home', mij: 'mij', inloggen: 'mij', 'al-klant': 'mij' };
  var kaartenTerug = { href: '#home', tekst: 'Terug naar home', tab: 'home' };
  var laatsteHash = null;
  function route() {
    if (location.hash === laatsteHash) return; /* dubbele hashchange na een redirect niet twee keer tekenen */
    var vorige = laatsteHash;
    laatsteHash = location.hash;
    var delen_ = (location.hash || '#home').slice(1).split('?')[0].split('/');
    var naam = delen_[0]; var arg = delen_.slice(1).join('/') ? decodeURIComponent(delen_.slice(1).join('/')) : '';
    if (!routes[naam]) { naam = 'home'; arg = ''; }
    if (naam === 'kaarten' && vorige && vorige.indexOf('#kaarten') !== 0) {
      kaartenTerug = vorige.indexOf('#massage') === 0 ? { href: '#massage', tekst: 'Terug naar massage', tab: 'massage' } : vorige.indexOf('#mij') === 0 ? { href: '#mij', tekst: 'Terug naar Mijn', tab: 'mij' } : { href: '#home', tekst: 'Terug naar home', tab: 'home' };
    }
    sluitPaneel();
    var tab = naam === 'klaar' ? (klaar && klaar.tab) || 'home' : naam === 'kaarten' ? kaartenTerug.tab : TAB[naam] || 'home';
    document.querySelectorAll('[data-tab]').forEach(function (a) { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    routes[naam](arg);
  }
  window.addEventListener('hashchange', route);
  /* tik op het tabblad waar je al bent (bijv. Lessen na een bevestiging): scherm opnieuw tekenen */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-tab]');
    if (a && a.getAttribute('href') === (location.hash || '#home')) { e.preventDefault(); laatsteHash = null; route(); }
  });

  /* ---------- start ---------- */
  var url = new URL(location.href); var verander = false;
  if (url.searchParams.get('k')) { zetToken(url.searchParams.get('k')); url.searchParams.delete('k'); verander = true; if (!location.hash) history.replaceState(null, '', '#home'); }
  var bevestigd = url.searchParams.get('bevestigd');
  if (bevestigd) { url.searchParams.delete('bevestigd'); verander = true; melding = { soort: 'goed', tekst: 'Je e-mail is bevestigd en je plek staat vast. Je bent nu ingelogd; je afspraken vind je hier.' }; }
  var bevestigfout = url.searchParams.get('bevestigfout');
  if (bevestigfout) { url.searchParams.delete('bevestigfout'); verander = true; melding = { soort: 'fout', tekst: bevestigfout === 'verlopen' ? 'Deze bevestigingslink is verlopen. Kies je les opnieuw, dan krijg je een nieuwe link.' : 'Deze bevestigingslink klopt niet. Kies je les opnieuw of app Juniska.' }; }
  var betaald = url.searchParams.get('betaald');
  if (betaald) { url.searchParams.delete('betaald'); verander = true; melding = { soort: 'goed', betaald: true, tekst: 'Betaling ontvangen, dankjewel! Je bevestiging komt per mail.' }; location.hash = '#mij'; }
  if (verander) history.replaceState(null, '', url.pathname + url.search + location.hash);

  api('info').then(function (j) { info = j; return laadMij(); }).then(function () { route(); iosTip(); })
    .catch(function () { terugval(); });

  /* Geen backend bereikbaar (statische hosting of storing): één nette melding, geen app. */
  function terugval() {
    var tabs = document.querySelector('[data-tabs]'); if (tabs) tabs.hidden = true;
    var acc = document.querySelector('[data-account]'); if (acc) acc.hidden = true;
    document.body.style.paddingBottom = '0';
    scherm.innerHTML = '<section class="scherm"><div class="kaart"><div class="binnen bevestiging"><span class="knopje">' + ic('bloem') + '</span>' +
      '<h1>Online boeken staat hier nog niet aan</h1>' +
      '<p>Een afspraak voor een massage of les maak je nu gewoon rechtstreeks met Juniska. Stuur een WhatsApp of bel even, dan plant zij een moment met je in.</p>' +
      '<div class="knoprij twee breed"><a class="knop knop-merk" href="https://wa.me/31629129753">' + ic('whatsapp') + 'Stuur een WhatsApp</a><a class="knop knop-rand" href="tel:+31629129753">' + ic('telefoon') + 'Bel 06 29129753</a></div>' +
      '<a class="knop knop-tekst" href="../">Terug naar de website</a></div></div>' + voet() + '</section>';
  }

  function iosTip() {
    /* uitnodiging om de app op het beginscherm te zetten: op elk apparaat, tot de klant hem wegklikt of de app al geïnstalleerd is */
    var inst = window.CTInstalleer;
    var standalone = inst ? inst.geinstalleerd : (window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches);
    var gezien = false; try { gezien = !!localStorage.getItem('ct_tip'); } catch (e) {}
    if (!inst || standalone || gezien) return;
    document.querySelector('[data-tip]').innerHTML = '<div class="tip" role="status" data-installeer-blok><span class="knopje klein">' + ic('plus') + '</span><span><b>Zet de app op je beginscherm.</b> Dan boek je met één tik.</span><button type="button" class="tip-hoe" data-installeer="Cura Thai">Hoe?</button><button type="button" data-tip-sluit aria-label="Tip sluiten">' + ic('sluit') + '</button></div>';
  }
  if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }
})();
