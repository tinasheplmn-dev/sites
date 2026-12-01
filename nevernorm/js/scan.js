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

  /* ---------- de scan: een laadshow die zich vult met wat we echt vinden ---------- */
  var STAPPEN = [['google', 'Google-profiel en reviews'], ['buren', 'Concurrenten in de buurt'], ['lees', 'Je homepage lezen'], ['social', 'Social media'], ['snel', 'Snelheid en schermbeelden']];
  var wacht = function (ms) { return new Promise(function (r) { setTimeout(r, rustig ? 0 : ms); }); };
  var GAP = 1700, rij = [], speelt = false, laatste = 0, timers = [], bord, nKaart = 0, klaarStappen = {};
  var fmt = function (n) { return String(n).replace('.', ','); };
  var sterren = function (n) { var v = Math.round(n || 0); return '<span class="pk-sterren" aria-label="' + fmt(n) + ' van 5 sterren">' + '★★★★★'.slice(0, v) + '<i>' + '★★★★★'.slice(v) + '</i></span>'; };
  var duizend = function (n) { return n >= 10000 ? fmt((n / 1000).toFixed(n >= 100000 ? 0 : 1)) + 'K' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };

  function plak(fn) { rij.push(fn); speel(); }
  function speel() {
    if (speelt || !rij.length) return;
    speelt = true;
    var fn = rij.shift();
    setTimeout(function () { try { fn(); } catch (e) { /* een kaart mag de show niet stoppen */ } laatste = Date.now(); speelt = false; speel(); }, rustig ? 0 : Math.max(0, laatste + GAP - Date.now()));
  }
  function leeg() { return new Promise(function (r) { (function c() { if (!rij.length && !speelt) r(); else setTimeout(c, 150); })(); }); }
  function kaart(slot, html) {
    var k = document.createElement('article');
    k.className = 'pk pk-' + slot; k.style.zIndex = String(++nKaart); k.style.setProperty('--r', ((nKaart * 37 % 7) - 3) * 0.6 + 'deg');
    k.innerHTML = html; bord.appendChild(k);
    return k;
  }
  function stap(naam, staat, tekst) {
    var li = $('[data-stap="' + naam + '"]'); if (!li) return;
    if (staat === 'loopt' && klaarStappen[naam]) return;
    li.className = staat;
    if (staat === 'loopt') status(tekst || li.textContent + '...');
    if (staat === 'klaar' || staat === 'mis') { klaarStappen[naam] = 1; balk(); }
  }
  function status(t) { var s = $('#show-status'); if (s) s.textContent = t; }
  var kruip = 0;
  function balk() { var b = $('#show-balk'); if (b) b.style.setProperty('--p', Math.min(1, Object.keys(klaarStappen).length / STAPPEN.length + kruip).toFixed(3)); }

  function bouwShow(doel) {
    rij = []; speelt = false; laatste = 0; nKaart = 0; klaarStappen = {}; kruip = 0;
    timers.forEach(clearInterval); timers = [];
    bezig.innerHTML = '<div class="wrap show">' +
      '<div class="show-kop"><span class="sticker roze">Scan loopt</span><h2 id="bezig-naam"></h2>' +
      '<p class="show-status" id="show-status" aria-live="polite">We gaan de straat op...</p>' +
      '<div class="show-balk" id="show-balk"><i></i></div>' +
      '<ol class="show-stappen">' + STAPPEN.map(function (s) { return '<li data-stap="' + s[0] + '" class="wacht">' + s[1] + '</li>'; }).join('') + '</ol></div>' +
      '<div class="show-podium"><div class="toestel show-toestel" aria-hidden="true"><div class="scherm" id="bezig-scherm"><span class="straal"></span><span class="scherm-tekst">Je site wordt geladen zoals een bezoeker hem ziet</span></div></div>' +
      '<div class="prikbord" id="prikbord" aria-label="Wat we tot nu toe vonden"></div></div>' +
      '<p class="bezig-noot">De snelheidsmeting van Google duurt het langst, meestal 15 tot 40 seconden. Ondertussen laten we zien wat we vinden.</p></div>';
    $('#bezig-naam').textContent = doel.naam || doel.url;
    bord = $('#prikbord');
    timers.push(setInterval(function () { if (klaarStappen.snel) return; kruip = Math.min(0.17, kruip + 0.004); balk(); }, 400));
  }

  /* ---------- de kaarten ---------- */
  function kaartGoogle(p) {
    kaart('google', '<span class="pk-label">Google-profiel</span><p class="pk-score"><b>' + fmt(p.score) + '</b>' + sterren(p.score) + '</p><p class="pk-sub"><b>' + duizend(p.aantal) + ' reviews</b>' + (p.soort ? ' · ' + esc(p.soort) : '') + '</p><p class="pk-klein">' + esc(p.adres) + '</p>');
  }
  function kaartFotos(p) {
    kaart('fotos', '<span class="pk-label">Foto\'s op Google</span><div class="polaroids">' + p.fotos.slice(0, 4).map(function (f, i) { return '<figure style="--i:' + i + '"><img src="' + esc(f) + '" alt="" loading="eager" referrerpolicy="no-referrer"></figure>'; }).join('') + '</div>');
  }
  function kaartReviews(p) {
    var k = kaart('reviews', '<span class="pk-label">Wat klanten zeggen</span><div class="citaten">' + p.reviews.map(function (r, i) {
      return '<blockquote class="' + (i ? '' : 'aan') + '">' + sterren(r.score) + '<p>' + esc(r.tekst) + '</p><footer>' + esc(r.auteur) + (r.wanneer ? ' · ' + esc(r.wanneer) : '') + '</footer></blockquote>';
    }).join('') + '</div>');
    var n = 0, q = k.querySelectorAll('blockquote');
    if (q.length > 1) timers.push(setInterval(function () { q[n].classList.remove('aan'); n = (n + 1) % q.length; q[n].classList.add('aan'); }, 3400));
  }
  function mercator(lat, lng, z) {
    var s = Math.sin(lat * Math.PI / 180), w = 256 * Math.pow(2, z);
    return { x: (lng + 180) / 360 * w, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * w };
  }
  function kaartBuren(b, naam) {
    var m = mercator(b.lat, b.lng, b.zoom), verst = 0;
    var pins = b.buren.map(function (c, i) {
      var q = mercator(c.lat, c.lng, b.zoom), x = 50 + (q.x - m.x) / 640 * 100, y = 50 + (q.y - m.y) / 400 * 100;
      if (x < 4 || x > 96 || y < 6 || y > 94) return '';
      verst = Math.max(verst, c.afstand);
      return '<span class="pin" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--n:' + (i + 1) + '"><b>' + c.plek + '</b><i>' + esc(c.naam.length > 24 ? c.naam.slice(0, 23) + '...' : c.naam) + (c.score ? ' · ' + fmt(c.score) + '★' : '') + '</i></span>';
    }).join('');
    var plek = b.plek ? 'Jij staat op <b>plek ' + b.plek + '</b> in Google voor "' + esc(b.term) + '"' : 'Je staat <b>niet in de top ' + (b.totaal || 20) + '</b> in Google voor "' + esc(b.term) + '"';
    kaart('kaart', '<span class="pk-label">Concurrenten in de buurt</span><div class="kaartvlak"><img src="' + API + '?actie=kaart&lat=' + b.lat.toFixed(5) + '&lng=' + b.lng.toFixed(5) + '&zoom=' + b.zoom + '" alt="" width="640" height="400">' + pins +
      '<span class="pin eigen" style="left:50%;top:50%"><b>' + (b.plek || '?') + '</b><i>' + esc(naam || 'Jij') + '</i></span></div>' +
      '<p class="pk-sub">' + plek + '. ' + (b.buren.length ? b.buren.length + ' concurrenten binnen ' + fmt((Math.max(verst, 400) / 1000).toFixed(1)) + ' km.' : 'Geen concurrenten gevonden in de buurt.') + '</p>');
  }
  function kaartSite(i) {
    var beelden = (i.siteBeelden || []).slice(0, 4);
    kaart('site', '<span class="pk-label">Je homepage</span><p class="pk-titel">' + esc(i.titel || i.host) + '</p>' +
      (i.h1 && i.h1[0] ? '<p class="pk-klein">Hoofdkop: "' + esc(i.h1[0]) + '"</p>' : '<p class="pk-klein">Geen hoofdkop gevonden</p>') +
      (beelden.length ? '<div class="site-beelden">' + beelden.map(function (b) { return '<img src="' + esc(b) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">'; }).join('') + '</div>' : '') +
      '<ul class="pk-feiten"><li><b>' + i.knoppen + '</b> actieknoppen</li><li><b>' + (i.woorden || 0) + '</b> woorden</li><li><b>' + (i.beelden || 0) + '</b> beelden</li></ul>');
  }
  var SOC = { Instagram: 'IG', TikTok: 'TT', Facebook: 'FB', LinkedIn: 'IN', YouTube: 'YT' };
  function kaartSocial(s) {
    var lijst = (s && s.social) || [];
    if (!lijst.length) { kaart('social', '<span class="pk-label">Social media</span><p class="pk-titel">Geen kanalen gelinkt</p><p class="pk-klein">Op je site staat geen link naar Instagram, TikTok of Facebook. Bezoekers vinden je daar dus niet vanaf je site.</p>'); return; }
    var posts = [];
    lijst.forEach(function (k) { if (k.profiel && k.profiel.beelden) posts = posts.concat(k.profiel.beelden); });
    kaart('social', '<span class="pk-label">Social media</span><ul class="soc-lijst">' + lijst.map(function (k) {
      var p = k.profiel || {};
      return '<li><span class="soc-ico">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" onerror="this.remove()">' : '') + SOC[k.naam] + '</span><span><b>' + esc(k.naam) + '</b>' + esc(String(k.handle).replace(/^@?/, '@')) + '</span>' + (p.volgers ? '<em>' + duizend(p.volgers) + ' volgers</em>' : '') + '</li>';
    }).join('') + '</ul>' + (posts.length ? '<div class="soc-posts">' + posts.slice(0, 3).map(function (b) { return '<img src="' + esc(b) + '" alt="" onerror="this.remove()">'; }).join('') + '</div>' : ''));
  }
  function kaartFilm(m) {
    if (!m.film || !m.film.length) return;
    kaart('film', '<span class="pk-label">Zo bouwt je site zich op</span><ol class="film">' + m.film.map(function (f, i) { return '<li style="--i:' + i + '"><img src="' + f.beeld + '" alt=""><span>' + fmt((f.ms / 1000).toFixed(1)) + ' s</span></li>'; }).join('') + '</ol>' +
      '<p class="pk-sub">Na <b>' + esc(m.lcp || '?') + '</b> staat het belangrijkste beeld er. Google rekent tot 2,5 s als goed.</p>');
  }
  function telefoon(m) {
    var sch = $('#bezig-scherm'); if (!sch) return;
    var v = m.volledig, beeld = v ? v.beeld : m.screenshot;
    if (!beeld) return;
    sch.innerHTML = '<img class="' + (v && v.h > v.b * 2.3 ? 'rol' : '') + '" src="' + beeld + '" alt="">';
    var img = sch.firstChild;
    if (v && img.className) { var verhouding = v.h / v.b; img.style.setProperty('--duur', Math.min(22, 4 + verhouding * 2.2).toFixed(1) + 's'); img.style.setProperty('--eind', 'calc(-100% + ' + (100 * 2.04 / verhouding).toFixed(2) + '%)'); }
  }

  function scan(doel) {
    meld(''); start.hidden = true; rapport.hidden = true; aanvraag.hidden = true; bezig.hidden = false;
    bouwShow(doel);
    window.scrollTo({ top: 0, behavior: rustig ? 'auto' : 'smooth' });
    var par = doel.id ? 'id=' + encodeURIComponent(doel.id) : 'url=' + encodeURIComponent(doel.url);
    var pId = doel.id ? Promise.resolve(doel.id) : haal('actie=vindplaats&url=' + encodeURIComponent(doel.url), 9000).then(function (d) { return d.id || null; }).catch(function () { return null; });
    var pInhoud = haal('actie=inhoud&' + par, 25000);
    var pMeting = haal('actie=meting&' + par, 62000).catch(function () { return { gemeten: false }; });
    var pSocial = haal('actie=social&' + par, 16000).catch(function () { return null; });
    var goed = function (d) { return d && d._status === 200 ? d : null; };
    var pProfiel = pId.then(function (id) { return id ? haal('actie=profiel&id=' + encodeURIComponent(id), 15000).then(goed).catch(function () { return null; }) : null; });
    var pBuren = pId.then(function (id) { return id ? haal('actie=buren&id=' + encodeURIComponent(id), 15000).then(goed).catch(function () { return null; }) : null; });
    var naam = doel.naam || '';

    stap('google', 'loopt', 'Je Google-profiel opzoeken...');
    pProfiel.then(function (p) {
      if (!p) return plak(function () { stap('google', 'mis'); });
      naam = p.naam; $('#bezig-naam').textContent = p.naam;
      if (p.score) plak(function () { kaartGoogle(p); stap('buren', 'loopt', 'Concurrenten in de buurt zoeken...'); });
      if (p.fotos && p.fotos.length) plak(function () { kaartFotos(p); });
      if (p.reviews && p.reviews.length) plak(function () { kaartReviews(p); });
      plak(function () { stap('google', 'klaar'); });
    });
    pBuren.then(function (b) {
      plak(function () {
        if (b && b.lat) { stap('buren', 'loopt', 'Concurrenten op de kaart zetten...'); kaartBuren(b, naam); }
        stap('buren', b && b.lat ? 'klaar' : 'mis');
        stap('lees', 'loopt', 'Je homepage lezen...');
      });
    });
    pInhoud.then(function (i) {
      if (i._status !== 200 || i.heeftSite === false) return;
      if (i.bereikbaar) plak(function () { kaartSite(i); stap('lees', 'klaar'); stap('social', 'loopt', 'Social media zoeken...'); });
      else plak(function () { stap('lees', 'mis'); });
    }).catch(function () { /* afgehandeld hieronder */ });
    pSocial.then(function (s) { plak(function () { kaartSocial(s); stap('social', s ? 'klaar' : 'mis'); if (!klaarStappen.snel) stap('snel', 'loopt', 'Snelheid meten op een telefoon...'); }); });
    pMeting.then(function (m) {
      if (m && m.gemeten) telefoon(m);
      plak(function () { if (m && m.gemeten) kaartFilm(m); stap('snel', m && m.gemeten ? 'klaar' : 'mis'); });
    });

    Promise.all([pProfiel, pInhoud]).then(function (r) {
      var profiel = r[0], inhoud = r[1];
      if (inhoud._status === 429) throw new Error('vaak');
      if (inhoud._status !== 200) throw new Error('api');
      if (inhoud.heeftSite === false) {
        plak(function () { stap('lees', 'mis'); stap('social', 'mis'); stap('snel', 'mis'); status('Geen website gevonden bij je Google-profiel.'); });
        return pBuren.then(leeg).then(function () { return wacht(1600); }).then(function () { timers.forEach(clearInterval); toonGeenSite(doel, profiel); });
      }
      return Promise.all([pBuren, pSocial, pMeting]).then(function (x) {
        return leeg().then(function () { status('Klaar. Je rapport staat klaar.'); kruip = 1; balk(); return wacht(1500); }).then(function () { timers.forEach(clearInterval); toonRapport(doel, profiel, inhoud, x[2] || { gemeten: false }); });
      });
    }).catch(function (e) {
      timers.forEach(clearInterval); rij = [];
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
    h += '<div class="rapport-knoppen"><a class="knop groot" href="#scan-aanvraag">Vraag je gratis concept aan ' + ico('pijl') + '</a><button type="button" class="knop groot open" data-print>Bewaar als pdf</button></div></div></div>';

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
    var pr = $('[data-print]', rapport); if (pr) pr.addEventListener('click', function () { window.print(); });
    $('#opnieuw', rapport).addEventListener('click', function () { rapport.hidden = true; aanvraag.hidden = true; start.hidden = false; invoer.value = ''; invoer.focus(); window.scrollTo(0, 0); });
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('scroll'));
  }

  /* ---------- binnenkomst met ?q= vanaf de homepage ---------- */
  var zp = new URLSearchParams(location.search), q = (zp.get('q') || '').trim().slice(0, 120);
  if (/^[A-Za-z0-9_-]{10,200}$/.test(zp.get('id') || '')) { invoer.value = (zp.get('naam') || '').slice(0, 120); scan({ id: zp.get('id'), naam: invoer.value }); }
  else if (q) {
    invoer.value = q;
    if (isAdres(q)) scan({ url: q.replace(/^https?:\/\//i, '').replace(/\/$/, '') });
    else zoek(q, function () { if (suggesties.length === 1) kies(suggesties[0]); else if (suggesties.length) { lijst.hidden = false; invoer.focus(); } else meld('We vinden dit bedrijf niet op Google. Typ je webadres, bijvoorbeeld jouwzaak.nl.'); });
  }
})();
