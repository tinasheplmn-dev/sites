/* Showroom-afspraakplanner (demo): vestiging, dag, tijd, foto's of plattegrond, gegevens, bevestiging.
   Openingstijden komen uit tegeldepot.nl/showrooms (1 december 2026). */
(function () {
  'use strict';
  var dialoog = document.querySelector('[data-afspraak]');
  if (!dialoog) return;
  var tijden = {
    zeewolde: { naam: 'Zeewolde', 1: [9, 18], 2: [9, 21], 3: [9, 18], 4: [9, 21], 5: [9, 18], 6: [10, 17], 0: null },
    meppel:   { naam: 'Meppel',   1: [9, 17.5], 2: [9, 17.5], 3: [9, 17.5], 4: [9, 17.5], 5: [9, 20.5], 6: [10, 17], 0: null }
  };
  var dagnamen = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var maanden = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var keuze = { vestiging: 'zeewolde', dag: null, tijd: null };

  var vestigingKnoppen = dialoog.querySelectorAll('[data-vestiging]');
  var dagenEl = dialoog.querySelector('[data-dagen]');
  var tijdenEl = dialoog.querySelector('[data-tijden]');
  var form = dialoog.querySelector('form');
  var klaar = dialoog.querySelector('[data-afspraak-klaar]');

  function uur(u) { var h = Math.floor(u), m = Math.round((u - h) * 60); return h + '.' + (m < 10 ? '0' : '') + m; }

  function renderDagen() {
    var t = tijden[keuze.vestiging];
    var dagen = [];
    var d = new Date();
    d.setDate(d.getDate() + 1);
    while (dagen.length < 6) {
      if (t[d.getDay()]) dagen.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    keuze.dag = keuze.dag || dagen[0];
    dagenEl.innerHTML = dagen.map(function (dag, i) {
      var actief = keuze.dag && dag.toDateString() === keuze.dag.toDateString();
      return '<button type="button" class="chipkeuze' + (actief ? ' actief' : '') + '" data-dag="' + dag.toISOString() + '" aria-pressed="' + actief + '"><b>' + (i === 0 ? 'morgen' : dagnamen[dag.getDay()]) + '</b>' + dag.getDate() + ' ' + maanden[dag.getMonth()] + '</button>';
    }).join('');
    renderTijden();
  }
  function renderTijden() {
    var t = tijden[keuze.vestiging];
    var o = keuze.dag ? t[keuze.dag.getDay()] : null;
    if (!o) { tijdenEl.innerHTML = ''; return; }
    var slots = [];
    for (var u = o[0]; u + 1 <= o[1]; u += 1) slots.push(u);
    if (!keuze.tijd || slots.indexOf(keuze.tijd) < 0) keuze.tijd = slots[1] || slots[0];
    tijdenEl.innerHTML = slots.map(function (u) {
      var actief = u === keuze.tijd;
      return '<button type="button" class="chipkeuze klein' + (actief ? ' actief' : '') + '" data-tijd="' + u + '" aria-pressed="' + actief + '">' + uur(u) + '</button>';
    }).join('');
  }

  vestigingKnoppen.forEach(function (b) {
    b.addEventListener('click', function () {
      keuze.vestiging = b.getAttribute('data-vestiging');
      keuze.dag = null;
      vestigingKnoppen.forEach(function (x) { x.classList.toggle('actief', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      renderDagen();
    });
  });
  dagenEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-dag]'); if (!k) return;
    keuze.dag = new Date(k.getAttribute('data-dag')); renderDagen();
  });
  tijdenEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-tijd]'); if (!k) return;
    keuze.tijd = parseFloat(k.getAttribute('data-tijd')); renderTijden();
  });
  var upload = dialoog.querySelector('input[type=file]');
  if (upload) upload.addEventListener('change', function () {
    var n = upload.files.length;
    dialoog.querySelector('[data-fotos]').textContent = n ? n + ' bestand' + (n > 1 ? 'en' : '') + ' toegevoegd: de adviseur bekijkt ze vooraf' : '';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var naam = form.querySelector('input[name=naam]').value.trim() || 'daar';
    var t = tijden[keuze.vestiging];
    klaar.querySelector('[data-samenvatting]').innerHTML = 'Tot ziens in <b>' + t.naam + '</b> op <b>' + dagnamen[keuze.dag.getDay()] + ' ' + keuze.dag.getDate() + ' ' + maanden[keuze.dag.getMonth()] + ' om ' + uur(keuze.tijd) + ' uur</b>, ' + naam.split(' ')[0] + '. Je adviseur heeft je foto\'s en maten vooraf bekeken, dus we beginnen meteen met de keuzes die ertoe doen.';
    form.hidden = true;
    klaar.hidden = false;
  });

  document.querySelectorAll('[data-afspraak-open]').forEach(function (knop) {
    knop.addEventListener('click', function (e) {
      e.preventDefault();
      var v = knop.getAttribute('data-afspraak-open');
      if (v && tijden[v]) { keuze.vestiging = v; keuze.dag = null; vestigingKnoppen.forEach(function (x) { x.classList.toggle('actief', x.getAttribute('data-vestiging') === v); }); }
      form.hidden = false; klaar.hidden = true;
      renderDagen();
      dialoog.showModal();
    });
  });
  dialoog.querySelectorAll('[data-sluit]').forEach(function (b) { b.addEventListener('click', function () { dialoog.close(); }); });
  dialoog.addEventListener('click', function (e) { if (e.target === dialoog) dialoog.close(); });
  renderDagen();
})();
