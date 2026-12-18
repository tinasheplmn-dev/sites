/* Eigen bestelsysteem van Broodje Beekveld, powered by Mettafel.
   Herbouwd in december 2026.

   Zonder JavaScript blijft de kaart volledig leesbaar met prijzen en staat er
   in de bon een gewone belknop. Met JavaScript:
   - elk item krijgt een bestelknop: eerst één plus, daarna een teller;
   - je bestelling staat als bon naast de kaart (groot scherm) of in een balk
     onderaan (telefoon);
   - het afrekenscherm loopt in drie stappen: mandje, afhaaltijd en gegevens,
     bevestiging. Afhaaltijden zijn knoppen per kwartier; een vol kwartier is
     niet te kiezen (de server telt mee, zie /api/afhaaltijden).
   De bestelling gaat als JSON naar api/bestelling op de eigen server
   (server.js); betalen gebeurt bij het afhalen. */
(function () {
  'use strict';

  var bron = document.getElementById('menudata');
  var BB = window.Beekveld;
  if (!bron || !BB) return;

  var menu = {};
  var volgorde = [];
  try {
    JSON.parse(bron.textContent).forEach(function (it) { menu[it.id] = it; volgorde.push(it.id); });
  } catch (e) { return; }

  var TEL = '06 27 16 77 05';
  var TEL_HREF = 'tel:+31627167705';
  var APP_HREF = 'https://wa.me/31627167705?text=' + encodeURIComponent('Hoi Broodje Beekveld! Ik heb een vraag over mijn bestelling.');
  var ROUTE_HREF = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent("Broodje Beekveld, Stoofstraat 6, 5211 ER 's-Hertogenbosch");
  var punt = BB.punt;

  /* ---------- toestand ---------- */
  var mand = {};
  try { mand = JSON.parse(sessionStorage.getItem('bb-mand') || '{}') || {}; } catch (e) { mand = {}; }
  Object.keys(mand).forEach(function (id) { if (!menu[id] || !(mand[id] > 0)) delete mand[id]; });

  /* Naam en nummer alleen onthouden als de gast daar zelf voor kiest. */
  var gast = null;
  try { gast = JSON.parse(localStorage.getItem('bb-gast') || 'null'); } catch (e) { gast = null; }
  var gegevens = {
    naam: (gast && gast.naam) || '',
    telefoon: (gast && gast.telefoon) || '',
    opmerking: '',
    dag: '',
    tijd: '',
    onthoud: !!gast
  };
  var tellers = {};      /* id -> lijst van tellers op de pagina */
  var drukte = {};       /* datum -> { max, bezet } */

  function euro(n) { return '€ ' + n.toFixed(2).replace('.', ','); }
  function ontsmet(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ic(id) { return '<svg aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; }
  function bewaar() { try { sessionStorage.setItem('bb-mand', JSON.stringify(mand)); } catch (e) {} }
  function gekozen() { return volgorde.filter(function (id) { return mand[id] > 0; }); }
  function stuksTekst(n) { return n + (n === 1 ? ' item' : ' items'); }

  function telling() {
    var stuks = 0, totaal = 0;
    gekozen().forEach(function (id) {
      stuks += mand[id];
      totaal += mand[id] * menu[id].p;
    });
    return { stuks: stuks, totaal: Math.round(totaal * 100) / 100 };
  }

  function zet(id, aantal) {
    aantal = Math.max(0, Math.min(99, aantal));
    if (aantal) mand[id] = aantal; else delete mand[id];
    tellers[id] = (tellers[id] || []).filter(function (t) { return t.houder.isConnected; });
    tellers[id].forEach(function (t) {
      t.aantal.textContent = aantal;
      t.houder.classList.toggle('gevuld', aantal > 0);
    });
    document.querySelectorAll('[data-item="' + id + '"]').forEach(function (el) {
      el.classList.toggle('gekozen', aantal > 0);
    });
    bewaar();
    werkBij();
  }

  /* ---------- de bestelknop: één plus, daarna min, aantal, plus ---------- */
  function maakTelknop(id) {
    var naam = ontsmet(menu[id].n);
    var houder = document.createElement('span');
    houder.className = 'telknop';
    houder.innerHTML =
      '<button type="button" data-min aria-label="Eén ' + naam + ' minder">' + ic('i-min') + '</button>' +
      '<span class="aantal" aria-live="polite">' + (mand[id] || 0) + '</span>' +
      '<button type="button" data-plus aria-label="' + naam + ' toevoegen">' + ic('i-plus') + '<span class="tekst">Voeg toe</span></button>';
    houder.querySelector('[data-plus]').addEventListener('click', function () { zet(id, (mand[id] || 0) + 1); });
    houder.querySelector('[data-min]').addEventListener('click', function () { zet(id, (mand[id] || 0) - 1); });
    houder.classList.toggle('gevuld', (mand[id] || 0) > 0);
    (tellers[id] = tellers[id] || []).push({ houder: houder, aantal: houder.querySelector('.aantal') });
    return houder;
  }

  document.querySelectorAll('[data-bestel]').forEach(function (plek) {
    var id = plek.getAttribute('data-bestel');
    if (!menu[id]) return;
    plek.appendChild(maakTelknop(id));
    var kaart = plek.closest('[data-item]');
    if (kaart) kaart.classList.toggle('gekozen', (mand[id] || 0) > 0);
  });

  /* ---------- de bon naast de kaart ---------- */
  var bonInhoud = document.querySelector('[data-bon-inhoud]');
  var bonStand = null;

  function tekenBon() {
    if (!bonInhoud) return;
    var ids = gekozen();
    var t = telling();
    var stand = ids.join(',');
    if (!ids.length) {
      if (bonStand !== '') {
        bonInhoud.innerHTML = '<p class="bon-leeg">Je mandje is nog leeg. Tik op <strong>Voeg toe</strong> bij een broodje en je bestelling verschijnt hier.</p>';
      }
      bonStand = '';
      return;
    }
    if (stand !== bonStand) {
      /* andere regels: opnieuw opbouwen */
      bonInhoud.innerHTML =
        '<div class="bon-regels">' + ids.map(function (id) {
          return '<div class="bon-regel" data-bonregel="' + id + '"><b>' + ontsmet(menu[id].n) + '</b><span class="prijs"></span><span data-teller></span></div>';
        }).join('') + '</div>' +
        '<div class="bon-totaal"><span>Totaal <small data-bonstuks></small></span><span data-bontotaal></span></div>' +
        '<button type="button" class="knop knop-vol" data-bon-verder>Kies je afhaaltijd' + ic('i-pijl') + '</button>';
      ids.forEach(function (id) {
        bonInhoud.querySelector('[data-bonregel="' + id + '"] [data-teller]').appendChild(maakTelknop(id));
      });
      bonInhoud.querySelector('[data-bon-verder]').addEventListener('click', function () { open(); stap2(); });
      bonStand = stand;
    }
    ids.forEach(function (id) {
      var rij = bonInhoud.querySelector('[data-bonregel="' + id + '"]');
      if (rij) rij.querySelector('.prijs').textContent = euro(mand[id] * menu[id].p);
    });
    bonInhoud.querySelector('[data-bonstuks]').textContent = '(' + stuksTekst(t.stuks) + ')';
    bonInhoud.querySelector('[data-bontotaal]').textContent = euro(t.totaal);
  }

  /* ---------- de bestelbalk onderaan (telefoon en tablet) ---------- */
  var balk = document.createElement('div');
  balk.className = 'bestelbalk';
  balk.setAttribute('aria-live', 'polite');
  balk.innerHTML = '<span class="info"><span data-samenvatting></span><small>Bestellen powered by ServeMore.nl</small></span><button type="button" class="knop" data-open>Bestellen' + ic('i-pijl') + '</button>';
  document.body.appendChild(balk);
  var balkInfo = balk.querySelector('[data-samenvatting]');

  function werkBij() {
    var t = telling();
    document.body.classList.toggle('met-bestelbalk', t.stuks > 0);
    balk.classList.toggle('zichtbaar', t.stuks > 0);
    if (t.stuks) balkInfo.textContent = stuksTekst(t.stuks) + ' · ' + euro(t.totaal);
    tekenBon();
  }

  /* ---------- drukte per kwartier (server telt mee) ---------- */
  function haalDrukte(iso) {
    if (drukte[iso]) return Promise.resolve(drukte[iso]);
    return fetch('api/afhaaltijden?datum=' + encodeURIComponent(iso))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        drukte[iso] = { max: (j && j.max) || 99, bezet: (j && j.bezet) || {} };
        return drukte[iso];
      })
      .catch(function () { return { max: 99, bezet: {} }; });
  }
  function isVol(iso, tijd) {
    var d = drukte[iso];
    return !!d && (d.bezet[tijd] || 0) >= d.max;
  }

  /* ---------- afrekenscherm ---------- */
  var dialoog = document.createElement('dialog');
  dialoog.className = 'besteldialoog';
  dialoog.setAttribute('aria-label', 'Bestellen voor afhalen');
  document.body.appendChild(dialoog);
  var sluitKnop = '<button type="button" class="sluit" data-sluit aria-label="Sluiten">' + ic('i-sluit') + '</button>';
  var STAPPEN = [['i-zak', 'Mandje'], ['i-klok', 'Afhalen'], ['i-bon', 'Klaar']];

  function stapbalk(nu) {
    return '<ol class="stapbalk" aria-label="Stap ' + nu + ' van 3">' + STAPPEN.map(function (s, i) {
      var klasse = i + 1 === nu ? 'nu' : (i + 1 < nu ? 'af' : '');
      return '<li class="' + klasse + '"' + (i + 1 === nu ? ' aria-current="step"' : '') + '><span class="tegel">' + ic(s[0]) + '</span><span>' + s[1] + '</span></li>';
    }).join('') + '</ol>';
  }

  function toon(html) {
    dialoog.innerHTML = '<div class="binnen">' + sluitKnop + html + '</div>';
    dialoog.querySelectorAll('[data-sluit]').forEach(function (b) { b.addEventListener('click', function () { dialoog.close(); }); });
    var kop = dialoog.querySelector('h2');
    if (kop) { kop.setAttribute('tabindex', '-1'); kop.focus({ preventScroll: true }); }
    dialoog.querySelector('.binnen').scrollTop = 0;
  }

  function open() {
    if (dialoog.open) return;
    if (typeof dialoog.showModal === 'function') dialoog.showModal();
    else dialoog.setAttribute('open', '');
  }

  /* stap 1: mandje controleren */
  function stap1() {
    var t = telling();
    if (!t.stuks) { dialoog.close(); return; }
    toon(
      stapbalk(1) +
      '<h2>Klopt je mandje?</h2>' +
      '<div data-regels>' + gekozen().map(function (id) {
        return '<div class="regel" data-regel="' + id + '"><span>' + ontsmet(menu[id].n) + '</span><span data-teller></span><span class="prijs">' + euro(mand[id] * menu[id].p) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="totaal"><span>Totaal</span><span data-totaal>' + euro(t.totaal) + '</span></div>' +
      '<p class="keuzeregel">' + ic('i-pinpas') + 'Betalen doe je bij het afhalen, met pin of contant</p>' +
      '<div class="knoppen"><button type="button" class="knop knop-vol" data-verder>Kies je afhaaltijd' + ic('i-pijl') + '</button></div>'
    );
    dialoog.querySelectorAll('[data-regel]').forEach(function (rij) {
      var id = rij.getAttribute('data-regel');
      var tk = maakTelknop(id);
      rij.querySelector('[data-teller]').appendChild(tk);
      tk.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          var t2 = telling();
          if (!mand[id]) rij.remove();
          else rij.querySelector('.prijs').textContent = euro(mand[id] * menu[id].p);
          if (!t2.stuks) { dialoog.close(); return; }
          dialoog.querySelector('[data-totaal]').textContent = euro(t2.totaal);
        });
      });
    });
    dialoog.querySelector('[data-verder]').addEventListener('click', stap2);
  }

  /* stap 2: afhaaltijd en gegevens */
  function stap2() {
    var t = telling();
    if (!t.stuks) { dialoog.close(); return; }
    var dagen = BB.afhaaldagen(3);
    if (!dagen.length) {
      toon(stapbalk(2) + '<h2>Even geen tijden</h2><p>We konden nu geen afhaaltijd vinden. Bel ons even, dan regelen we het zo.</p><div class="knoppen"><a class="knop knop-vol" href="' + TEL_HREF + '">' + ic('i-tel') + 'Bel ' + TEL + '</a></div>');
      return;
    }
    if (!dagen.some(function (d) { return d.iso === gegevens.dag; })) { gegevens.dag = dagen[0].iso; gegevens.tijd = ''; }

    toon(
      stapbalk(2) +
      '<h2>Wanneer haal je het op?</h2>' +
      '<form novalidate data-form>' +
      '<div class="veld"><span class="veldkop" id="bb-dagkop">Dag</span>' +
      '<div class="dagkeuze" role="group" aria-labelledby="bb-dagkop">' + dagen.map(function (d) {
        return '<button type="button" data-dag="' + d.iso + '" aria-pressed="' + (d.iso === gegevens.dag) + '">' + d.label + '</button>';
      }).join('') + '</div></div>' +
      '<div class="veld"><span class="veldkop" id="bb-tijdkop">Afhaaltijd</span>' +
      '<div class="slots" role="group" aria-labelledby="bb-tijdkop" data-slots></div>' +
      '<span class="slotfout" data-fout="afhaaltijd" role="alert"></span></div>' +
      '<p class="keuzeregel" data-keuze></p>' +
      '<div class="velden2">' +
      '<label class="veld">Je naam<input type="text" name="naam" autocomplete="name" value="' + ontsmet(gegevens.naam) + '" required><span class="melding" data-fout="naam"></span></label>' +
      '<label class="veld">Telefoonnummer<input type="tel" name="telefoon" inputmode="tel" autocomplete="tel" value="' + ontsmet(gegevens.telefoon) + '" required><span class="melding" data-fout="telefoon"></span></label>' +
      '</div>' +
      '<label class="veld">Opmerking <span class="noot">(allergie, zonder rucola, wat je maar wilt)</span><textarea name="opmerking" rows="2">' + ontsmet(gegevens.opmerking) + '</textarea></label>' +
      '<label class="onthoud"><input type="checkbox" name="onthoud"' + (gegevens.onthoud ? ' checked' : '') + '>Onthoud mijn naam en nummer op dit apparaat</label>' +
      '<div class="melding algemeen" data-fout="algemeen" role="alert" hidden></div>' +
      '<div class="knoppen">' +
      '<button type="submit" class="knop knop-vol" data-plaats>Plaats je bestelling · ' + euro(t.totaal) + '</button>' +
      '<span class="mettafel">Betalen in de zaak. Bestellen powered by ServeMore.nl.</span>' +
      '<button type="button" class="terug" data-terug>' + ic('i-pijl') + 'Terug naar je mandje</button>' +
      '</div>' +
      '</form>'
    );

    var form = dialoog.querySelector('[data-form]');
    var slotsVak = form.querySelector('[data-slots]');
    var keuze = form.querySelector('[data-keuze]');

    function huidigeDag() { return dagen.filter(function (d) { return d.iso === gegevens.dag; })[0] || dagen[0]; }

    function toonKeuze() {
      var dag = huidigeDag();
      keuze.innerHTML = ic('i-klok') + (gegevens.tijd
        ? 'Afhalen ' + dag.woord + ' om ' + punt(gegevens.tijd) + ' · ' + stuksTekst(t.stuks)
        : 'Kies hierboven je afhaaltijd');
    }

    function tekenSlots() {
      var dag = huidigeDag();
      var vrij = dag.slots.filter(function (s) { return !isVol(dag.iso, s); });
      if (vrij.indexOf(gegevens.tijd) === -1) gegevens.tijd = vrij[0] || '';
      slotsVak.innerHTML = dag.slots.length
        ? dag.slots.map(function (s) {
          var vol = isVol(dag.iso, s);
          return '<button type="button" data-tijd="' + s + '" aria-pressed="' + (s === gegevens.tijd) + '"' + (vol ? ' disabled aria-label="' + punt(s) + ', vol"' : '') + '>' + punt(s) + '</button>';
        }).join('')
        : '<p class="leeg">Op deze dag zijn er geen tijden meer.</p>';
      toonKeuze();
    }

    function kiesDag(iso) {
      gegevens.dag = iso;
      form.querySelectorAll('[data-dag]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-dag') === iso)); });
      tekenSlots();
      haalDrukte(iso).then(function () { if (gegevens.dag === iso && form.isConnected) tekenSlots(); });
    }

    form.querySelectorAll('[data-dag]').forEach(function (b) {
      b.addEventListener('click', function () { kiesDag(b.getAttribute('data-dag')); });
    });
    slotsVak.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tijd]');
      if (!b || b.disabled) return;
      gegevens.tijd = b.getAttribute('data-tijd');
      slotsVak.querySelectorAll('[data-tijd]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      toonFout('afhaaltijd', '');
      toonKeuze();
    });
    kiesDag(gegevens.dag);

    ['naam', 'telefoon', 'opmerking'].forEach(function (naam) {
      form.querySelector('[name="' + naam + '"]').addEventListener('input', function (e) {
        gegevens[naam] = e.target.value;
        toonFout(naam, '');
      });
    });
    form.querySelector('[name="onthoud"]').addEventListener('change', function (e) { gegevens.onthoud = e.target.checked; });
    form.querySelector('[data-terug]').addEventListener('click', stap1);
    form.addEventListener('submit', function (e) { e.preventDefault(); verstuur(dagen, tekenSlots); });
  }

  function toonFout(veld, tekst) {
    var el = dialoog.querySelector('[data-fout="' + veld + '"]');
    if (!el) return;
    if (veld === 'algemeen') { el.hidden = !tekst; el.innerHTML = tekst; return; }
    el.textContent = tekst;
    var label = el.closest('label.veld');
    if (label) label.classList.toggle('mis', !!tekst);
  }

  function verstuur(dagen, tekenSlots) {
    var fouten = 0;
    if (!gegevens.naam.trim()) { toonFout('naam', 'Vul je naam in, dan weten we voor wie het broodje is.'); fouten++; }
    if (gegevens.telefoon.replace(/\D/g, '').length < 10) { toonFout('telefoon', 'Vul een telefoonnummer in waarop we je kunnen bereiken.'); fouten++; }
    if (!gegevens.tijd) { toonFout('afhaaltijd', 'Kies een afhaaltijd.'); fouten++; }
    if (fouten) {
      var eerste = dialoog.querySelector('.veld.mis input') || dialoog.querySelector('[data-slots] button:not([disabled])');
      if (eerste) eerste.focus();
      return;
    }
    var dag = dagen.filter(function (d) { return d.iso === gegevens.dag; })[0] || dagen[0];
    var t = telling();
    var bestelling = {
      naam: gegevens.naam.trim(),
      telefoon: gegevens.telefoon.trim(),
      afhaaltijd: dag.kort + ' ' + gegevens.tijd,
      afhaaldatum: dag.iso,
      tijd: gegevens.tijd,
      opmerking: gegevens.opmerking.trim(),
      regels: gekozen().map(function (id) {
        return { naam: menu[id].n, aantal: mand[id], prijs: menu[id].p, opties: [] };
      }),
      totaal: t.totaal
    };
    var knop = dialoog.querySelector('[data-plaats]');
    var knopTekst = knop.innerHTML;
    knop.disabled = true;
    knop.textContent = 'Even geduld...';
    toonFout('algemeen', '');

    function herstel() { knop.disabled = false; knop.innerHTML = knopTekst; }

    fetch('api/bestelling', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bestelling)
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, j: j }; });
    }).then(function (uit) {
      var j = uit.j || {};
      if (j.ok && j.id) {
        try {
          if (gegevens.onthoud) localStorage.setItem('bb-gast', JSON.stringify({ naam: bestelling.naam, telefoon: bestelling.telefoon }));
          else localStorage.removeItem('bb-gast');
        } catch (e) {}
        delete drukte[dag.iso];
        stap3(j, dag, bestelling);
        return;
      }
      herstel();
      if (j.vol) {
        /* het kwartier is net volgelopen: drukte opnieuw ophalen en een andere tijd laten kiezen */
        delete drukte[dag.iso];
        gegevens.tijd = '';
        haalDrukte(dag.iso).then(function () {
          tekenSlots();
          toonFout('afhaaltijd', j.fout || 'Dat tijdstip zit net vol. Kies een andere afhaaltijd.');
        });
        return;
      }
      var velden = j.velden || {};
      var getoond = false;
      Object.keys(velden).forEach(function (v) {
        if (dialoog.querySelector('[data-fout="' + v + '"]')) { toonFout(v, velden[v]); getoond = true; }
      });
      if (!getoond) toonFout('algemeen', ontsmet(j.fout || 'Er ging iets mis. Probeer het nog eens of bel ons op ' + TEL + '.'));
      var eerste = dialoog.querySelector('.veld.mis input');
      if (eerste) eerste.focus();
    }).catch(function () {
      herstel();
      toonFout('algemeen', 'Bestellen lukt nu even niet. Bel ons op <a href="' + TEL_HREF + '" style="text-decoration:underline">' + TEL + '</a>, dan regelen we het zo.');
    });
  }

  /* Agendabestand: een kwartier op de afhaaltijd, lokale tijd. */
  function agendaHref(antwoord, dag, bestelling) {
    var start = dag.iso.replace(/-/g, '') + 'T' + bestelling.tijd.replace(':', '') + '00';
    var d = bestelling.tijd.split(':');
    var eindMin = parseInt(d[0], 10) * 60 + parseInt(d[1], 10) + 15;
    var eind = dag.iso.replace(/-/g, '') + 'T' + ('0' + Math.floor(eindMin / 60)).slice(-2) + ('0' + (eindMin % 60)).slice(-2) + '00';
    var regels = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Broodje Beekveld//Bestellen//NL', 'BEGIN:VEVENT',
      'UID:' + antwoord.id + '@broodjebeekveld.nl',
      'DTSTART:' + start, 'DTEND:' + eind,
      'SUMMARY:Broodjes afhalen bij Broodje Beekveld',
      'LOCATION:Stoofstraat 6\\, 5211 ER \'s-Hertogenbosch',
      'DESCRIPTION:Bestelnummer ' + antwoord.id + '. Betalen in de zaak.',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(regels.join('\r\n'));
  }

  /* stap 3: bevestiging als kassabon */
  function stap3(antwoord, dag, bestelling) {
    var naam = bestelling.naam.split(/\s+/)[0];
    toon(
      stapbalk(3) +
      '<div class="kassabon">' +
      '<div class="boven"><span class="stempel" aria-hidden="true">B</span><div><h2>Gelukt, ' + ontsmet(naam) + '!</h2><p>Bestelnummer ' + ontsmet(antwoord.id) + '</p></div></div>' +
      '<div class="afhaal"><span>Afhalen ' + ontsmet(dag.woord) + '</span><strong>' + ontsmet(punt(bestelling.tijd)) + '</strong></div>' +
      bestelling.regels.map(function (r) {
        return '<div class="rij"><span>' + r.aantal + ' × ' + ontsmet(r.naam) + '</span><span>' + euro(r.aantal * r.prijs) + '</span></div>';
      }).join('') +
      '<div class="rij som"><span>Totaal</span><span>' + euro(bestelling.totaal) + '</span></div>' +
      '<p class="noot">Je bestelling staat klaar aan de Stoofstraat 6. Betalen doe je bij het afhalen, met pin of contant.</p>' +
      '</div>' +
      '<div class="knoppen twee">' +
      '<a class="knop knop-vol" href="' + agendaHref(antwoord, dag, bestelling) + '" download="broodje-beekveld-' + ontsmet(antwoord.id) + '.ics">' + ic('i-agenda') + 'Zet in je agenda</a>' +
      '<a class="knop knop-lijn" href="' + ROUTE_HREF + '" target="_blank" rel="noopener">' + ic('i-route') + 'Route</a>' +
      '<a class="knop knop-lijn" href="' + APP_HREF + '" target="_blank" rel="noopener">' + ic('i-app') + 'Vraag stellen</a>' +
      '<span class="mettafel">Bestellen powered by ServeMore.nl</span>' +
      '</div>'
    );
    /* mandje leeg: de bestelling is binnen */
    gekozen().forEach(function (id) { zet(id, 0); });
    gegevens.opmerking = '';
    gegevens.tijd = '';
  }

  balk.querySelector('[data-open]').addEventListener('click', function () { open(); stap1(); });
  dialoog.addEventListener('click', function (e) { if (e.target === dialoog) dialoog.close(); });

  werkBij();

  /* ---------- rechtstreeks vanaf de home: menu.html?voeg=dorus ----------
     Zet het gekozen broodje in het mandje (één keer), klapt de categorie open
     en laat de kaart even oplichten. De parameter verdwijnt uit de adresbalk,
     zodat herladen niets dubbel toevoegt. */
  var voeg = null;
  try { voeg = new URLSearchParams(location.search).get('voeg'); } catch (e) {}
  if (voeg && menu[voeg]) {
    if (!mand[voeg]) zet(voeg, 1);
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    var kaart = document.getElementById('item-' + voeg);
    if (kaart) {
      var groep = kaart.closest('details');
      if (groep) groep.setAttribute('open', '');
      setTimeout(function () {
        kaart.scrollIntoView({ behavior: 'smooth', block: 'center' });
        kaart.classList.add('flits');
      }, 450);
    }
  }
})();
