/* Serviceportaal (demo): ordernummer invullen, product kiezen, onderdeel of schade melden,
   bevestiging. Kleine onderdelen gaan automatisch als gratis naleverorder. */
(function () {
  'use strict';
  var C = window.TD_CATALOGUS || [];
  var byKey = {};
  C.forEach(function (p) { byKey[p.key] = p; });

  /* demo-order: drie producten uit de catalogus */
  var ORDER = { nummer: '100284617', datum: '28 november 2026', producten: ['up320', 'sigma01', 'mudo', 'douchewand'] };
  var ONDERDELEN = {
    up320: ['Bevestigingsset (schroeven en pluggen)', 'Vulventiel', 'Spoelventiel', 'Aansluitbocht', 'Geluidsisolatieset'],
    sigma01: ['Montageframe', 'Drukknoppen (set)', 'Bevestigingsclips'],
    mudo: ['Toiletzitting met softclose', 'Bevestigingsset wandcloset', 'Scharnierset zitting', 'Aansluitgarnituur'],
    douchewand: ['Stabilisatiestang', 'Wandprofiel', 'Afdichtstrip onder', 'Wandaansluiting stabilisatiestang']
  };

  var root = document.querySelector('[data-service]');
  if (!root) return;
  var stappen = root.querySelectorAll('[data-stap]');
  var huidige = 1;
  var gekozen = { product: null, soort: null, onderdeel: null, fotos: 0 };

  function toon(n) {
    huidige = n;
    stappen.forEach(function (s) { s.hidden = parseInt(s.getAttribute('data-stap'), 10) !== n; });
    root.querySelectorAll('[data-voortgang] li').forEach(function (li, i) {
      li.classList.toggle('actief', i + 1 === n);
      li.classList.toggle('klaar', i + 1 < n);
    });
    var top = root.getBoundingClientRect().top + window.scrollY - 120;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  /* stap 1: order opzoeken */
  var form1 = root.querySelector('[data-stap="1"] form');
  form1.addEventListener('submit', function (e) {
    e.preventDefault();
    var nr = form1.querySelector('input[name=order]').value.trim();
    root.querySelector('[data-ordernr]').textContent = nr || ORDER.nummer;
    root.querySelector('[data-orderdatum]').textContent = ORDER.datum;
    var lijst = root.querySelector('[data-producten]');
    lijst.innerHTML = ORDER.producten.map(function (k) {
      var p = byKey[k];
      return '<button type="button" class="keuze" data-product="' + k + '"><span class="beeld"><img src="assets/img/producten/' + k + '.webp" alt="" width="380" height="380" loading="lazy"><span class="merk">' + p.merk + '</span></span><span class="tekst"><span class="naam">' + p.naam + '</span><span class="lever">Geleverd op ' + ORDER.datum + '</span></span><span class="vink" aria-hidden="true"><svg><use href="#i-check"/></svg></span></button>';
    }).join('');
    toon(2);
  });

  /* stap 2: product kiezen */
  root.querySelector('[data-producten]').addEventListener('click', function (e) {
    var k = e.target.closest('[data-product]');
    if (!k) return;
    gekozen.product = k.getAttribute('data-product');
    var p = byKey[gekozen.product];
    root.querySelector('[data-productnaam]').textContent = p.naam;
    var sel = root.querySelector('[data-onderdelen]');
    sel.innerHTML = (ONDERDELEN[gekozen.product] || []).map(function (o) { return '<label class="optie"><input type="radio" name="onderdeel" value="' + o + '"><span>' + o + '</span></label>'; }).join('');
    toon(3);
  });

  /* stap 3: soort melding en onderdeel */
  var form3 = root.querySelector('[data-stap="3"] form');
  var soortKnoppen = form3.querySelectorAll('[data-soort]');
  soortKnoppen.forEach(function (b) {
    b.addEventListener('click', function () {
      gekozen.soort = b.getAttribute('data-soort');
      soortKnoppen.forEach(function (x) { x.classList.toggle('actief', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      form3.querySelector('[data-blok="onderdeel"]').hidden = gekozen.soort !== 'onderdeel';
      form3.querySelector('[data-blok="schade"]').hidden = gekozen.soort === 'onderdeel';
      form3.querySelector('[data-verder]').disabled = false;
    });
  });
  var upload = form3.querySelector('input[type=file]');
  if (upload) {
    upload.addEventListener('change', function () {
      gekozen.fotos = upload.files.length;
      form3.querySelector('[data-fotos]').textContent = gekozen.fotos ? gekozen.fotos + ' foto' + (gekozen.fotos > 1 ? "'s" : '') + ' toegevoegd' : '';
    });
  }
  form3.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!gekozen.soort) return;
    var ond = form3.querySelector('input[name=onderdeel]:checked');
    gekozen.onderdeel = ond ? ond.value : null;
    var p = byKey[gekozen.product];
    var uit = root.querySelector('[data-uitkomst]');
    var kop = root.querySelector('[data-uitkomst-kop]');
    if (gekozen.soort === 'onderdeel' && gekozen.onderdeel) {
      kop.textContent = 'Geregeld: je onderdeel komt eraan';
      uit.innerHTML = '<p>Het onderdeel <b>' + gekozen.onderdeel + '</b> voor je <b>' + p.naam + '</b> sturen we gratis na. Vóór 15.00 uur gemeld, dan ligt het morgen op de mat.</p><p>Je krijgt een mail met de track-en-trace zodra het pakket onderweg is. Geen contact met de klantenservice nodig.</p>';
    } else if (gekozen.soort === 'onderdeel') {
      kop.textContent = 'Kies nog even het onderdeel';
      uit.innerHTML = '<p>Klik hierboven op het onderdeel dat je mist, dan maken we direct de naleverorder aan.</p>';
      toon(3); return;
    } else if (gekozen.soort === 'schade') {
      kop.textContent = 'Melding ontvangen, met foto\'s erbij';
      uit.innerHTML = '<p>Je schademelding voor <b>' + p.naam + '</b> staat klaar voor het serviceteam, inclusief ' + (gekozen.fotos || 'je') + ' foto\'s, je ordernummer en de leverdatum. Zij hoeven dus niets meer op te vragen.</p><p>Stuur het product niet terug: in de meeste gevallen sturen we een vervanging of het juiste onderdeel, zonder retour.</p>';
    } else {
      kop.textContent = 'Serviceaanvraag staat klaar';
      uit.innerHTML = '<p>Je aanvraag voor <b>' + p.naam + '</b> is compleet: ordernummer, leverdatum, omschrijving en ' + (gekozen.fotos || 'je') + ' foto\'s. Het serviceteam pakt hem op met alles al bij de hand.</p>';
    }
    toon(4);
  });

  root.querySelectorAll('[data-terug]').forEach(function (b) {
    b.addEventListener('click', function () { toon(parseInt(b.getAttribute('data-terug'), 10)); });
  });
  root.querySelector('[data-opnieuw]').addEventListener('click', function () { gekozen = { product: null, soort: null, onderdeel: null, fotos: 0 }; toon(1); });
  toon(1);
})();
