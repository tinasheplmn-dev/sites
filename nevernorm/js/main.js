/* Nevernorm: menu, onthullen, tellers, parallax, formulieren en de chat. Geen libraries. */
(function () {
  'use strict';
  var MAIL = 'info@nevernorm.nl';
  var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var ico = function (n) { return '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"/></svg>'; };

  /* ---------- mobiel menu ---------- */
  var menu = $('#mobiel-menu'), knop = $('.menuknop');
  function zetMenu(open) {
    if (!menu) return;
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    knop.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('.sluit', menu).focus(); else knop.focus();
  }
  if (knop) {
    knop.addEventListener('click', function () { zetMenu(true); });
    $('.sluit', menu).addEventListener('click', function () { zetMenu(false); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true'); knop.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) zetMenu(false); });
  }

  /* ---------- onthullen: vier vangnetten, altijd fail-open ---------- */
  var teOnthullen = $$('.onthul');
  function toon(el) { el.classList.add('zichtbaar'); }
  function controleer() {
    var h = window.innerHeight;
    teOnthullen = teOnthullen.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < h * 0.94 && r.bottom > -40) { toon(el); return false; }
      return true;
    });
  }
  if ('IntersectionObserver' in window) {
    var kijker = new IntersectionObserver(function (items) {
      items.forEach(function (i) { if (i.isIntersecting) { toon(i.target); kijker.unobserve(i.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    teOnthullen.forEach(function (el) { kijker.observe(el); });
  }
  controleer();
  window.addEventListener('scroll', controleer, { passive: true });
  window.addEventListener('resize', controleer);
  window.addEventListener('load', controleer);
  setTimeout(function () { $$('.onthul').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < window.innerHeight) toon(el); }); }, 1200);
  if (/[?&]foto=1/.test(location.search)) $$('.onthul').forEach(toon);

  /* ---------- tellers: de eindwaarde staat al in de HTML ---------- */
  function tel(el) {
    var doel = parseFloat(el.getAttribute('data-tel')), voor = el.getAttribute('data-voor') || '', na = el.getAttribute('data-na') || '';
    var deci = doel % 1 ? 1 : 0, start = null, eind = el.textContent;
    function stap(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / 1300), e = 1 - Math.pow(1 - p, 3);
      el.textContent = voor + (doel * e).toFixed(deci).replace('.', ',') + na;
      if (p < 1) requestAnimationFrame(stap); else el.textContent = eind;
    }
    requestAnimationFrame(stap);
  }
  var tellers = $$('[data-tel]');
  if (tellers.length && !rustig && 'IntersectionObserver' in window) {
    var telKijker = new IntersectionObserver(function (items) {
      items.forEach(function (i) { if (i.isIntersecting) { tel(i.target); telKijker.unobserve(i.target); } });
    }, { threshold: 0.6 });
    tellers.forEach(function (el) { telKijker.observe(el); });
  }

  /* ---------- scroll: parallax in de hero, verfstreep in de werkwijze, actiebalk ---------- */
  var hero = $('.hero'), route = $('[data-route]'), balk = $('.actiebalk'), voet = $('.voet'), bezig = false;
  var kopEl = $('.kop');
  function opScroll() {
    bezig = false;
    var y = window.scrollY, h = window.innerHeight;
    if (kopEl) kopEl.style.setProperty('--lees', Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - h)).toFixed(4));
    if (hero && !rustig && y < hero.offsetHeight * 1.2) hero.style.setProperty('--scroll', (y / hero.offsetHeight).toFixed(3));
    if (route) {
      var r = route.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (h * 0.78 - r.top) / (r.height * (window.innerWidth <= 640 ? 0.95 : 0.6) + 1)));
      route.style.setProperty('--voortgang', rustig ? 1 : p.toFixed(3));
      var stappen = $$('.stap', route);
      stappen.forEach(function (s, i) { s.classList.toggle('aan', rustig || p >= (i + 0.35) / stappen.length); });
    }
    if (balk) {
      var voorbij = y > (hero ? hero.offsetHeight * 0.7 : 240);
      var bijVoet = voet && voet.getBoundingClientRect().top < h - 40;
      balk.classList.toggle('toon', voorbij && !bijVoet);
    }
  }
  window.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(opScroll); } }, { passive: true });
  window.addEventListener('resize', opScroll);
  opScroll();

  /* diepte in de hero: de rebel volgt de muis een beetje, de massa beweegt tegengesteld */
  if (hero && !rustig && window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener('pointerleave', function () { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); });
  }

  /* zoeken op bedrijfsnaam vanaf de homepage: kies je zaak en de scan start direct */
  $$('form[data-scan-zoek]').forEach(function (f) {
    var inv = $('input', f), lijst = $('.suggesties', f), sug = [], t = null, nr = 0;
    function toonLijst() {
      lijst.innerHTML = '';
      sug.forEach(function (x) {
        var li = document.createElement('li'); li.setAttribute('role', 'option');
        var b = document.createElement('b'); b.textContent = x.naam; var sp = document.createElement('span'); sp.textContent = x.adres;
        li.appendChild(b); li.appendChild(sp);
        li.addEventListener('mousedown', function (e) { e.preventDefault(); location.href = 'scan.html?id=' + encodeURIComponent(x.id) + '&naam=' + encodeURIComponent(x.naam); });
        lijst.appendChild(li);
      });
      lijst.hidden = !sug.length;
    }
    inv.addEventListener('input', function () {
      clearTimeout(t); var q = inv.value.trim();
      if (q.length < 3 || /\.[a-z]{2,}$/i.test(q)) { sug = []; return toonLijst(); }
      t = setTimeout(function () {
        var mijn = ++nr;
        fetch('api/scan?actie=suggest&q=' + encodeURIComponent(q)).then(function (r) { return r.json(); })
          .then(function (d) { if (mijn === nr) { sug = d.suggesties || []; toonLijst(); } }).catch(function () { sug = []; toonLijst(); });
      }, 260);
    });
    inv.addEventListener('blur', function () { setTimeout(function () { lijst.hidden = true; }, 150); });
    inv.addEventListener('focus', function () { if (sug.length) lijst.hidden = false; });
  });

  /* pakketkiezer: drie vragen, het passende pakket licht op */
  var kiezer = $('form[data-kiezer]');
  if (kiezer) kiezer.addEventListener('change', function () {
    var w = function (n) { var x = kiezer.querySelector('input[name=' + n + ']:checked'); return x ? Number(x.value) : 0; };
    var p = w('paginas'), b = w('beeld'), v = w('vind');
    if (!p || !b || !v) return;
    var keuze = Math.min(3, Math.max(p, b === 3 ? 3 : 1, v === 2 ? 2 : 1));
    var naam = ['Debut', 'Statement', 'Icon'][keuze - 1];
    var reden = keuze === 3 ? (p === 3 ? 'je tot 10 pagina\'s nodig hebt' : 'er een foto- en videodag op locatie bij zit') : keuze === 2 ? (p === 2 ? 'je tot 5 pagina\'s nodig hebt' : 'er geavanceerde SEO en vindbaarheid in AI bij zit') : 'je met 2 pagina\'s en de basis sterk de markt op gaat';
    $$('[data-pakket]').forEach(function (k) { k.classList.toggle('past', k.getAttribute('data-pakket') === naam); });
    $('.kiezer-uit', kiezer).innerHTML = 'Jouw pakket: <span class="markeer">' + naam + '</span>, omdat ' + reden + '.';
  });

  /* lange lijsten klappen alleen op mobiel dicht; zonder script staat alles open */
  if (window.innerWidth <= 640) $$('[data-mobiel-dicht]').forEach(function (d) { d.removeAttribute('open'); });

  /* ---------- aanvraagformulier ---------- */
  function mailto(v) {
    var regels = ['Naam: ' + v.naam, 'Bedrijf: ' + (v.bedrijf || ''), 'E-mail: ' + v.email, 'Telefoon: ' + (v.telefoon || ''), 'Website: ' + (v.site || ''), '', v.bericht || ''];
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(v.onderwerp || 'Aanvraag via de website') + '&body=' + encodeURIComponent(regels.join('\n'));
  }
  function verstuur(v) {
    return fetch('api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return true; });
  }
  window.NevernormVerstuur = verstuur;
  $$('form[data-aanvraag]').forEach(function (f) {
    var par = new URLSearchParams(location.search);
    if (par.get('pakket') && f.elements.pakket) f.elements.pakket.value = par.get('pakket');
    if (par.get('site') && f.elements.site) f.elements.site.value = par.get('site').slice(0, 120);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var melding = $('.melding', f), goed = true;
      ['naam', 'bedrijf', 'email'].forEach(function (n) {
        var el = f.elements[n], ok = el.value.trim() && (n !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
        el.classList.toggle('fout', !ok); el.setAttribute('aria-invalid', String(!ok));
        if (!ok && goed) { el.focus(); goed = false; }
      });
      if (!goed) { melding.textContent = 'Vul je naam, je bedrijf en een geldig e-mailadres in.'; melding.classList.add('toon'); return; }
      melding.classList.remove('toon');
      var v = { naam: f.elements.naam.value, bedrijf: f.elements.bedrijf.value, email: f.elements.email.value, telefoon: f.elements.telefoon.value, site: f.elements.site.value, onderwerp: f.elements.onderwerp.value, website: f.elements.website.value };
      var extra = [];
      if (f.elements.pakket.value) extra.push('Pakket: ' + f.elements.pakket.value);
      if (f.elements.bericht.value.trim()) extra.push(f.elements.bericht.value.trim());
      if (window.NevernormScan) extra.push('--- Uitkomst websitescan ---\n' + window.NevernormScan);
      v.bericht = extra.join('\n\n');
      var k = $('button[type=submit]', f); k.disabled = true; k.style.opacity = '.6';
      verstuur(v).then(function () { f.classList.add('klaar'); })
        .catch(function () {
          k.disabled = false; k.style.opacity = '';
          melding.innerHTML = 'Versturen lukt nu niet vanaf deze pagina. <a href="' + mailto(v) + '" style="text-decoration:underline">Stuur je aanvraag per mail</a>, dan komt hij zeker aan.';
          melding.classList.add('toon');
        });
    });
  });

  /* ---------- chat: vaste antwoorden uit onze eigen pakketten en garanties, geen verzonnen tekst ---------- */
  var KEUZES = [
    ['prijs', 'Wat kost een website?'],
    ['snel', 'Hoe snel sta ik live?'],
    ['garantie', 'Welke garanties zijn er?'],
    ['scan', 'Scan mijn website'],
    ['concept', 'Gratis concept aanvragen'],
    ['vraag', 'Ik heb een andere vraag'],
  ];
  var ANTWOORD = {
    prijs: ['Drie pakketten, eenmalig en exclusief btw:<br><b>Debut €697</b> (tot 2 pagina\'s)<br><b>Statement €997</b> (tot 5 pagina\'s, meest gekozen)<br><b>Icon €1.497</b> (tot 10 pagina\'s, met foto- en videodag)', 'Bij elk pakket: maatwerk ontwerp, teksten, SEO-basis en live binnen 14 dagen. <a href="index.html#pakketten">Bekijk alle pakketten</a>'],
    snel: ['Binnen 14 dagen na de start. Dat is de Never Late Garantie: lukt het ons niet, dan krijg je je geld terug en houd je de site.', 'Je keurt het ontwerp eerst goed. Pas daarna bouwen we.'],
    garantie: ['Twee stuks.<br><b>Never Late:</b> binnen 14 dagen live, anders geld terug en je houdt de site.<br><b>Never Settle:</b> niet 100% tevreden? Dan lossen we het kosteloos op, tot het klopt.'],
    scan: ['Goed plan. De scan is gratis en duurt ongeveer een minuut. Je ziet hoe snel, vindbaar en overtuigend je site is. <a href="scan.html">Start de websitescan</a>'],
    concept: ['Je krijgt binnen 3 dagen een concept voor jouw nieuwe site, vrijblijvend. <a href="contact.html">Vraag je gratis concept aan</a>', 'Of typ hieronder je vraag, dan pakken wij hem op.'],
    marketing: ['Ja. Nevernorm is een creative growth agency: webdesign plus online en offline marketing. Vertel wat je zoekt, dan kijken we wat ervoor nodig is.'],
    zelf: ['Ja. Elke website krijgt een beheerdersdashboard waarin je zelf aanpassingen doet. En wij blijven aan boord voor vragen en kleine verbeteringen.'],
    hallo: ['Hoi! Waar kan ik je mee helpen? Kies een onderwerp of typ je vraag.'],
  };
  var TREFWOORD = [
    [/kost|prijs|prijzen|tarief|duur|euro|€|pakket|betalen/i, 'prijs'],
    [/snel|lang duurt|hoe lang|dagen|wanneer|live|deadline|termijn/i, 'snel'],
    [/garantie|geld terug|tevreden|risico/i, 'garantie'],
    [/scan|check|analyse|test mijn/i, 'scan'],
    [/concept|ontwerp zien|voorbeeld|offerte|gesprek|afspraak|bellen/i, 'concept'],
    [/marketing|advertent|ads|social|seo|branding|logo|huisstijl|flyer|offline/i, 'marketing'],
    [/zelf aanpassen|aanpassen|beheer|cms|dashboard|onderhoud|hosting/i, 'zelf'],
    [/^(hoi|hallo|hey|hi|goede|dag)\b/i, 'hallo'],
  ];
  var chat, log, keuzes, invoer, stand = { fase: 'vrij', vraag: '', naam: '' }, gestart = false;

  function bouwChat() {
    var knopEl = document.createElement('button');
    knopEl.className = 'chatknop'; knopEl.type = 'button'; knopEl.id = 'chatknop';
    knopEl.setAttribute('aria-haspopup', 'dialog'); knopEl.setAttribute('aria-controls', 'chat'); knopEl.setAttribute('aria-label', 'Open de chat');
    knopEl.innerHTML = ico('praat') + '<span>Vraag het ons</span><i class="stip" aria-hidden="true"></i>';
    chat = document.createElement('section');
    chat.className = 'chat'; chat.id = 'chat'; chat.setAttribute('role', 'dialog'); chat.setAttribute('aria-label', 'Chat met Nevernorm'); chat.setAttribute('aria-hidden', 'true');
    chat.innerHTML = '<div class="chat-kop"><span class="kop-beeld"><img src="assets/img/rebel-640.webp" alt="" width="640" height="427" loading="lazy"></span><div><b>Nevernorm</b><small>Direct antwoord op je vraag</small></div><button class="sluit" type="button" aria-label="Chat sluiten">' + ico('kruis') + '</button></div>' +
      '<div class="chat-log" id="chat-log" aria-live="polite"></div><div class="chat-keuzes"></div>' +
      '<form class="chat-invoer"><label class="sr" for="chat-tekst">Typ je bericht</label><input id="chat-tekst" type="text" placeholder="Typ je vraag..." autocomplete="off" maxlength="600"><button type="submit" aria-label="Verstuur">' + ico('stuur') + '</button></form>' +
      '<p class="chat-voet">Automatische antwoorden. Je vraag doorsturen kan altijd.</p>';
    document.body.appendChild(knopEl); document.body.appendChild(chat);
    log = $('.chat-log', chat); keuzes = $('.chat-keuzes', chat); invoer = $('#chat-tekst', chat);
    knopEl.addEventListener('click', function () { zetChat(true); });
    $('.sluit', chat).addEventListener('click', function () { zetChat(false); });
    $('.chat-invoer', chat).addEventListener('submit', function (e) { e.preventDefault(); var t = invoer.value.trim(); if (!t) return; invoer.value = ''; jij(t); verwerk(t); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && chat.classList.contains('open')) zetChat(false); });
    document.addEventListener('click', function (e) { var a = e.target.closest ? e.target.closest('[data-chat]') : null; if (a) { e.preventDefault(); zetChat(true); } });
    if (location.hash === '#chat') zetChat(true);
  }
  function zetChat(open) {
    chat.classList.toggle('open', open); chat.setAttribute('aria-hidden', String(!open));
    var k = $('#chatknop'); k.style.visibility = open ? 'hidden' : ''; var stip = $('.stip', k); if (stip) stip.remove();
    if (open) {
      if (!gestart) { gestart = true; wij(['Hoi! Ik ben de assistent van Nevernorm. Waar kan ik je mee helpen?'], toonKeuzes); }
      if (window.innerWidth > 860) setTimeout(function () { invoer.focus(); }, 250);
    } else k.focus();
  }
  function bel(html, wie) { var d = document.createElement('div'); d.className = 'bel ' + wie; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function jij(t) { var d = bel('', 'jij'); d.textContent = t; keuzes.innerHTML = ''; }
  function wij(lijst, daarna) {
    var i = 0;
    (function volgende() {
      if (i >= lijst.length) { if (daarna) daarna(); return; }
      var t = bel('<i></i><i></i><i></i>', 'wij typt');
      setTimeout(function () { t.remove(); bel(lijst[i++], 'wij'); volgende(); }, rustig ? 0 : 520);
    })();
  }
  function toonKeuzes() {
    keuzes.innerHTML = '';
    KEUZES.forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = k[1]; if (k[0] === 'scan' || k[0] === 'concept') b.className = 'accent';
      b.addEventListener('click', function () { jij(k[1]); if (k[0] === 'vraag') { stand.fase = 'vraag'; wij(['Typ je vraag hieronder. Ik stuur hem door naar het team.']); invoer.focus(); } else wij(ANTWOORD[k[0]], toonKeuzes); });
      keuzes.appendChild(b);
    });
    log.scrollTop = log.scrollHeight;
  }
  function verwerk(t) {
    if (stand.fase === 'naam') { stand.naam = t.slice(0, 120); stand.fase = 'mail'; return wij(['Dank je, ' + stand.naam.split(' ')[0].replace(/[<>&]/g, '') + '. Op welk e-mailadres mogen we antwoorden?']); }
    if (stand.fase === 'mail') {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t)) return wij(['Dat lijkt geen e-mailadres. Probeer het nog eens?']);
      stand.fase = 'vrij';
      var v = { naam: stand.naam, email: t, onderwerp: 'Vraag uit de chat', bericht: stand.vraag + '\n\nPagina: ' + location.pathname, website: '' };
      return verstuur(v).then(function () { wij(['Verstuurd. Je hoort snel van ons, op ' + t.replace(/[<>&]/g, '') + '.', 'Wil je in de tussentijd je site laten scannen? <a href="scan.html">Start de gratis scan</a>'], toonKeuzes); })
        .catch(function () { wij(['Doorsturen lukt nu niet vanaf deze pagina. <a href="' + mailto(v) + '">Stuur je vraag per mail</a>, dan komt hij zeker aan.'], toonKeuzes); });
    }
    if (stand.fase === 'vraag') { stand.vraag = t; stand.fase = 'naam'; return wij(['Die pakken we op. Hoe heet je?']); }
    for (var i = 0; i < TREFWOORD.length; i++) if (TREFWOORD[i][0].test(t)) return wij(ANTWOORD[TREFWOORD[i][1]], toonKeuzes);
    stand.vraag = t; stand.fase = 'naam';
    wij(['Daar heb ik geen kant-en-klaar antwoord op, en gokken doen we niet. Ik stuur je vraag door naar het team.', 'Hoe heet je?']);
  }
  bouwChat();

  /* projectschermen: op touch schuift de site vanzelf door zolang hij in beeld is */
  var pans = $$('[data-pan]');
  if (pans.length && !rustig && 'IntersectionObserver' in window && window.matchMedia('(hover: none)').matches) {
    var panKijker = new IntersectionObserver(function (items) { items.forEach(function (x) { x.target.classList.toggle('speelt', x.isIntersecting); }); }, { threshold: 0.35 });
    pans.forEach(function (el) { panKijker.observe(el); });
  }
})();
