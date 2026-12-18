<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aanvragen | Weber Tuinrenovatie</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/css/style.css">
<style>
  body.beheer { background: var(--papier-2); padding-bottom: 4rem; }
  .beheer-kop { position: sticky; top: 0; z-index: 50; background: var(--inkt); color: var(--papier); }
  .beheer-kop .wrap { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 64px; flex-wrap: wrap; }
  .beheer-kop .logo { color: var(--papier); }
  .beheer-kop .logo span em { color: var(--zand); }
  .beheer-kop .rechts { display: flex; gap: .6rem; align-items: center; font-size: .92rem; color: var(--dim-op-donker); }
  .beheer-kop .rechts b { color: var(--zand); }
  .tellers { display: flex; gap: .5rem; flex-wrap: wrap; margin: 1.4rem 0 1rem; }
  .teller { display: inline-flex; align-items: center; gap: .5rem; padding: .55rem .9rem; border-radius: 2px; border: 1.5px solid var(--lijn); background: var(--papier); font-weight: 600; font-size: .95rem; cursor: pointer; min-height: 44px; }
  .teller b { font-family: var(--display); font-size: 1.1rem; }
  .teller.actief { background: var(--inkt); color: var(--papier); border-color: var(--inkt); }
  .teller.actief b { color: var(--zand); }
  .teller.nieuw b { color: #b3261e; }
  .teller.actief.nieuw b { color: var(--zand); }
  .zoek { display: flex; gap: .6rem; align-items: center; margin-bottom: 1rem; }
  .zoek input { font: inherit; padding: .7rem .9rem; border: 1.5px solid var(--lijn); border-radius: 2px; background: #fff; min-width: 260px; min-height: 48px; }
  .lijst { display: grid; gap: 1rem; }
  .kaart { background: var(--papier); border: 1.5px solid var(--lijn); border-radius: 4px; padding: 1.2rem 1.3rem 1.3rem; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr); gap: 1rem 1.6rem; position: relative; }
  .kaart::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 5px; background: var(--lijn); }
  .kaart.nieuw::before { background: #b3261e; }
  .kaart.gebeld::before, .kaart.bezoek::before { background: var(--zand); }
  .kaart.offerte::before, .kaart.akkoord::before, .kaart.afgerond::before { background: var(--merk); }
  .kaart-kop { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; align-items: baseline; grid-column: 1 / -1; }
  .kaart-kop h2 { font-size: 1.35rem; display: flex; gap: .6rem; align-items: baseline; flex-wrap: wrap; }
  .kaart-kop h2 .nr { font-family: var(--body); font-weight: 600; font-size: .85rem; letter-spacing: .08em; color: var(--merk); background: var(--merk-licht); padding: .2rem .5rem; border-radius: 2px; }
  .kaart-kop small { color: var(--dim); }
  .status-pil { display: inline-flex; align-items: center; gap: .4rem; font-size: .8rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; padding: .35rem .7rem; border-radius: 2px; background: var(--papier-2); }
  .status-pil.nieuw { background: #fbe5e3; color: #8a1d16; }
  .chips { display: flex; flex-wrap: wrap; gap: .4rem; margin: .3rem 0; }
  .chips span { background: var(--papier-2); border-radius: 2px; padding: .3rem .6rem; font-size: .9rem; font-weight: 500; }
  .feiten { display: grid; grid-template-columns: auto 1fr; gap: .3rem .8rem; font-size: .95rem; margin-top: .4rem; }
  .feiten dt { color: var(--dim); font-weight: 500; }
  .feiten dd { font-weight: 500; }
  .fotos { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .6rem; }
  .fotos a { display: block; width: 110px; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 2px; border: 1px solid var(--lijn); }
  .fotos img { width: 100%; height: 100%; object-fit: cover; }
  .acties { display: grid; gap: .6rem; align-content: start; }
  .acties .rij { display: flex; gap: .5rem; flex-wrap: wrap; }
  .acties .knop { min-height: 46px; padding: .55rem 1rem; font-size: .95rem; }
  .stappenrij { display: flex; flex-wrap: wrap; gap: .35rem; }
  .stappenrij button { font: inherit; font-size: .85rem; font-weight: 600; padding: .5rem .75rem; border: 1.5px solid var(--lijn); border-radius: 2px; background: #fff; cursor: pointer; min-height: 40px; }
  .stappenrij button.huidig { background: var(--inkt); color: var(--papier); border-color: var(--inkt); }
  .stappenrij button:hover:not(.huidig) { border-color: var(--merk); }
  .bezoek { display: grid; gap: .5rem; padding: .9rem 1rem; background: var(--papier-2); border-radius: 2px; }
  .bezoek b { display: flex; align-items: center; gap: .5rem; font-size: .95rem; }
  .bezoek .velden { display: flex; gap: .5rem; flex-wrap: wrap; }
  .bezoek input { font: inherit; padding: .55rem .7rem; border: 1.5px solid var(--lijn); border-radius: 2px; background: #fff; min-height: 44px; }
  .bezoek .gepland { display: flex; justify-content: space-between; gap: .6rem; flex-wrap: wrap; align-items: center; font-weight: 600; color: var(--merk); }
  .notitie textarea { width: 100%; font: inherit; font-size: .95rem; padding: .7rem .8rem; border: 1.5px solid var(--lijn); border-radius: 2px; background: #fff; min-height: 72px; resize: vertical; }
  .notitie small { color: var(--dim); font-size: .85rem; }
  .leeg { padding: 3rem; text-align: center; color: var(--dim); background: var(--papier); border: 1.5px dashed var(--lijn); border-radius: 4px; }
  .inlog { min-height: 70vh; display: grid; place-items: center; }
  .inlog form { background: var(--papier); padding: 2rem; border-radius: 4px; display: grid; gap: .8rem; width: min(360px, 100%); box-shadow: 0 18px 44px rgba(20,33,26,.1); }
  .inlog input { font: inherit; padding: .8rem .9rem; border: 1.5px solid var(--lijn); border-radius: 2px; min-height: 52px; }
  .mettafel { text-align: center; color: var(--dim); font-size: .85rem; margin-top: 2rem; }
  @media (max-width: 860px) { .kaart { grid-template-columns: 1fr; } .acties .knop { width: auto; min-height: 48px; } }
</style>
</head>
<body class="beheer">
<header class="beheer-kop">
  <div class="wrap">
    <a class="logo" href="/index.html"><img src="/assets/img/logo-embleem.png" alt="" width="70" height="70"><span>Weber <em>Aanvragen</em></span></a>
    <div class="rechts"><span data-laatst>Laden...</span><span>·</span><span><b data-totaal>0</b> aanvragen</span></div>
  </div>
</header>

<main class="wrap">
  <div class="inlog" data-inlog hidden>
    <form data-inlogform>
      <h2 style="font-size:1.4rem">Beheer aanvragen</h2>
      <p class="dim">Alleen voor Martin. Vul het wachtwoord in.</p>
      <input type="password" name="token" placeholder="Wachtwoord" autofocus autocomplete="current-password">
      <button class="knop knop-vol" type="submit">Openen</button>
      <p class="fout" data-inlogfout hidden>Dat wachtwoord klopt niet.</p>
    </form>
  </div>

  <div data-paneel hidden>
    <div class="tellers" data-tellers></div>
    <div class="zoek"><input type="search" data-zoek placeholder="Zoek op naam, plaats of nummer"><span class="dim" data-aantal></span></div>
    <div class="lijst" data-lijst></div>
    <p class="mettafel">Beheer powered by ServeMore.nl · vernieuwt elke 30 seconden · nieuwe aanvragen staan bovenaan met een rode rand</p>
  </div>
</main>

<script>
(function () {
  'use strict';
  var TOKEN = new URL(location.href).searchParams.get('token') || sessionStorage.getItem('weber-token') || '';
  var STATUSSEN = [];
  var LABELS = { nieuw: 'Nieuw', gebeld: 'Gebeld', bezoek: 'Bezoek gepland', offerte: 'Offerte verstuurd', akkoord: 'Akkoord', afgerond: 'Afgerond', afgewezen: 'Niet doorgegaan' };
  var items = [], filter = 'alles', zoek = '';
  var paneel = document.querySelector('[data-paneel]'), inlog = document.querySelector('[data-inlog]');
  var lijst = document.querySelector('[data-lijst]'), tellers = document.querySelector('[data-tellers]');
  var t = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var wanneer = function (iso) { var d = new Date(iso); return d.toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  var api = function (pad, opties) { opties = opties || {}; opties.headers = Object.assign({ 'x-beheer-token': TOKEN }, opties.headers || {}); return fetch(pad, opties).then(function (r) { return r.json(); }); };

  document.querySelector('[data-inlogform]').addEventListener('submit', function (e) {
    e.preventDefault();
    TOKEN = e.target.elements.token.value.trim();
    laad(true);
  });

  function laad(vanInlog) {
    api('/api/aanvraag').then(function (j) {
      if (!j.ok) { inlog.hidden = false; paneel.hidden = true; document.querySelector('[data-inlogfout]').hidden = !vanInlog; return; }
      sessionStorage.setItem('weber-token', TOKEN);
      inlog.hidden = true; paneel.hidden = false;
      items = j.items; STATUSSEN = j.statussen;
      document.querySelector('[data-totaal]').textContent = items.length;
      document.querySelector('[data-laatst]').textContent = 'Bijgewerkt ' + new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
      teken();
    }).catch(function () { inlog.hidden = false; });
  }

  function teken() {
    var per = {}; items.forEach(function (it) { per[it.status] = (per[it.status] || 0) + 1; });
    tellers.innerHTML = '<button class="teller ' + (filter === 'alles' ? 'actief' : '') + '" data-f="alles"><b>' + items.length + '</b> alles</button>' +
      STATUSSEN.map(function (s) { return '<button class="teller ' + (filter === s ? 'actief' : '') + ' ' + (s === 'nieuw' && per[s] ? 'nieuw' : '') + '" data-f="' + s + '"><b>' + (per[s] || 0) + '</b> ' + t(LABELS[s] || s) + '</button>'; }).join('');
    var z = zoek.toLowerCase();
    var tonen = items.filter(function (it) { return (filter === 'alles' || it.status === filter) && (!z || [it.id, it.naam, it.plaats, it.straat, it.werk].join(' ').toLowerCase().indexOf(z) !== -1); });
    document.querySelector('[data-aantal]').textContent = tonen.length + ' van ' + items.length;
    if (!tonen.length) { lijst.innerHTML = '<p class="leeg">Nog geen aanvragen in deze lijst. Zodra iemand het formulier op de site invult, staat hij hier binnen een halve minuut.</p>'; return; }
    lijst.innerHTML = tonen.map(kaart).join('');
  }

  function kaart(it) {
    var adres = [it.straat, [it.postcode, it.plaats].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    var tel = String(it.telefoon || '').replace(/[^\d+]/g, '').replace(/^0/, '+31');
    var waTekst = 'Hallo ' + (it.naam || '').split(' ')[0] + ', bedankt voor je aanvraag (' + it.id + ') via de website. Ik heb alles gelezen en de foto\'s bekeken. ' + (it.bezoek_datum ? 'Zoals afgesproken kom ik ' + bezoekTekst(it) + ' langs.' : 'Wanneer schikt het dat ik kom kijken? Je gaf aan: ' + (it.bezoek || 'geen voorkeur') + '.') + ' Groet, Martin Weber';
    var fotos = (it.bestanden || []).filter(function (b) { return /^image\//.test(b.type); }).map(function (b) { return '<a href="' + b.pad + '?token=' + encodeURIComponent(TOKEN) + '" target="_blank" rel="noopener"><img src="' + b.pad + '?token=' + encodeURIComponent(TOKEN) + '" alt="' + t(b.naam) + '" loading="lazy"></a>'; }).join('');
    var feiten = [
      ['Oppervlak', it.m2 ? 'circa ' + t(it.m2) + ' m²' + (it.lengte && it.breedte ? ' (' + t(it.lengte) + ' × ' + t(it.breedte) + ' m)' : '') : ''],
      ['Situatie', it.situatie], ['Bereikbaar', it.bereik], ['Klaar', it.wanneer], ['Budget', it.budget], ['Bezoekvoorkeur', it.bezoek],
      ['Toelichting', it.toelichting], ['E-mail', it.email]
    ].filter(function (f) { return f[1]; }).map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + t(f[1]) + '</dd>'; }).join('');
    return '<article class="kaart ' + t(it.status) + '" data-id="' + t(it.id) + '">' +
      '<div class="kaart-kop"><h2><span class="nr">' + t(it.id) + '</span>' + t(it.naam) + ' <small>· ' + t(it.plaats || '') + '</small></h2><span class="status-pil ' + t(it.status) + '">' + t(LABELS[it.status] || it.status) + '</span><small style="width:100%">Ontvangen ' + wanneer(it.ontvangen) + (it.bijgewerkt ? ' · bijgewerkt ' + wanneer(it.bijgewerkt) : '') + '</small></div>' +
      '<div>' +
        '<div class="chips">' + String(it.werk || '').split(', ').filter(Boolean).map(function (w) { return '<span>' + t(w) + '</span>'; }).join('') + (it.hele_tuin ? '<span>Hele tuin op de schop</span>' : '') + '</div>' +
        '<dl class="feiten">' + feiten + '</dl>' +
        (fotos ? '<div class="fotos">' + fotos + '</div>' : '<p class="dim" style="margin-top:.5rem;font-size:.9rem">Geen foto\'s meegestuurd.</p>') +
      '</div>' +
      '<div class="acties">' +
        '<div class="rij">' +
          '<a class="knop knop-vol" href="tel:' + t(tel) + '"><svg class="icoon" aria-hidden="true"><use href="/assets/iconen.svg#i-tel"/></svg> Bel ' + t(it.telefoon) + '</a>' +
          '<a class="knop knop-wa" href="https://wa.me/' + t(tel.replace('+', '')) + '?text=' + encodeURIComponent(waTekst) + '" target="_blank" rel="noopener"><svg class="icoon vol" aria-hidden="true"><use href="/assets/iconen.svg#i-wa"/></svg> WhatsApp</a>' +
          (adres ? '<a class="knop knop-lijn" href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(adres) + '" target="_blank" rel="noopener"><svg class="icoon" aria-hidden="true"><use href="/assets/iconen.svg#i-route"/></svg> Route</a>' : '') +
        '</div>' +
        '<div class="bezoek">' +
          (it.bezoek_datum
            ? '<div class="gepland"><span><svg class="icoon" aria-hidden="true" style="vertical-align:-.25em"><use href="/assets/iconen.svg#i-kalender"/></svg> Bezoek: ' + t(bezoekTekst(it)) + '</span><span class="rij"><a class="knop knop-lijn" style="min-height:40px" href="/api/aanvraag/' + t(it.id) + '/bezoek.ics?token=' + encodeURIComponent(TOKEN) + '">Zet in agenda</a><button class="knop knop-lijn" style="min-height:40px" type="button" data-bezoek-weg>Wijzig</button></span></div>'
            : '<b><svg class="icoon" aria-hidden="true"><use href="/assets/iconen.svg#i-kalender"/></svg> Bezoek plannen</b><div class="velden"><input type="date" data-bezoek-datum aria-label="Datum"><input type="time" data-bezoek-tijd value="10:00" aria-label="Tijd" step="900"><button class="knop knop-zand" style="min-height:44px" type="button" data-bezoek-zet>Plan</button></div><small class="dim">Zet de status op "Bezoek gepland" en maakt een agenda-bestand en een WhatsApp-bericht.</small>') +
        '</div>' +
        '<div class="stappenrij" aria-label="Status">' + STATUSSEN.map(function (s) { return '<button type="button" class="' + (s === it.status ? 'huidig' : '') + '" data-status="' + s + '">' + t(LABELS[s] || s) + '</button>'; }).join('') + '</div>' +
        '<label class="notitie"><small>Notitie van Martin (alleen hier zichtbaar)</small><textarea data-notitie placeholder="Bijv. gebeld 12/12, wil keramische tegels 60x60, buren doen mee met de oprit.">' + t(it.notitie || '') + '</textarea><small data-notitie-status></small></label>' +
      '</div>' +
    '</article>';
  }
  function bezoekTekst(it) {
    var d = new Date(it.bezoek_datum + 'T' + (it.bezoek_tijd || '10:00'));
    return d.toLocaleString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).replace(' ', ' ');
  }

  tellers.addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; teken(); });
  document.querySelector('[data-zoek]').addEventListener('input', function (e) { zoek = e.target.value; teken(); });

  lijst.addEventListener('click', function (e) {
    var kaartEl = e.target.closest('.kaart'); if (!kaartEl) return;
    var id = kaartEl.dataset.id;
    var st = e.target.closest('[data-status]');
    if (st) { api('/api/aanvraag/' + id + '/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: st.dataset.status }) }).then(function () { laad(); }); return; }
    if (e.target.closest('[data-bezoek-zet]')) {
      var datum = kaartEl.querySelector('[data-bezoek-datum]').value, tijd = kaartEl.querySelector('[data-bezoek-tijd]').value;
      if (!datum) { kaartEl.querySelector('[data-bezoek-datum]').focus(); return; }
      api('/api/aanvraag/' + id + '/bezoek', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ datum: datum, tijd: tijd }) }).then(function () { laad(); });
    }
    if (e.target.closest('[data-bezoek-weg]')) {
      api('/api/aanvraag/' + id + '/bezoek', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ datum: '', tijd: '' }) }).then(function () { laad(); });
    }
  });
  var timers = {};
  lijst.addEventListener('input', function (e) {
    var ta = e.target.closest('[data-notitie]'); if (!ta) return;
    var kaartEl = ta.closest('.kaart'); var id = kaartEl.dataset.id;
    var status = kaartEl.querySelector('[data-notitie-status]');
    status.textContent = 'Opslaan...';
    clearTimeout(timers[id]);
    timers[id] = setTimeout(function () {
      api('/api/aanvraag/' + id + '/notitie', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notitie: ta.value }) }).then(function (j) {
        status.textContent = j.ok ? 'Opgeslagen' : 'Opslaan mislukt';
        var it = items.find(function (x) { return x.id === id; }); if (it) it.notitie = ta.value;
      });
    }, 600);
  });

  laad();
  setInterval(function () { if (!document.activeElement || document.activeElement.tagName !== 'TEXTAREA') laad(); }, 30000);
})();
</script>
</body>
</html>
