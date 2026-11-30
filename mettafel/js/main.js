/* main.js: site-eigen logica voor mettafel.nl.
   Motion (reveals, menu, actiebalk, parallax, kantel) staat in motion.js.
   Hier: scanveld met suggesties, commissie-checker, ringen, kleine afmakers. */
(function () {
  'use strict';

  var EN = document.documentElement.lang === 'en';
  var euro = function (n) {
    return '€' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.');
  };

  /* ---------- Scanveld: suggesties terwijl je typt ----------
     Vraagt /api/scan/suggest?q= aan (serverkant, Google Places). Valt zonder
     antwoord gewoon terug op het formulier zelf: typen en Enter werkt altijd. */
  document.querySelectorAll('[data-scanveld]').forEach(function (form) {
    var veld = form.querySelector('input[name="q"]');
    var lijst = form.querySelector('[data-suggesties]');
    if (!veld || !lijst) return;
    var timer = null, laatste = '', items = [], actief = -1;

    function sluit() { lijst.hidden = true; lijst.innerHTML = ''; items = []; actief = -1; }
    function toon(res) {
      lijst.innerHTML = '';
      items = res;
      if (!res.length) { sluit(); return; }
      res.forEach(function (s, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'option');
        var naam = document.createElement('b'); naam.textContent = s.naam;
        var adres = document.createElement('small'); adres.textContent = s.adres;
        b.appendChild(naam); b.appendChild(adres);
        if (s.bron) { var bron = document.createElement('span'); bron.className = 'bron ' + s.bron; bron.textContent = s.bron === 'treatwell' ? 'Treatwell' : 'Google'; b.appendChild(bron); }
        b.addEventListener('click', function () { kies(i); });
        lijst.appendChild(b);
      });
      lijst.hidden = false;
    }
    function kies(i) {
      var s = items[i];
      if (!s) return;
      veld.value = s.naam + (s.adres ? ', ' + s.adres.split(',')[0] : '');
      var pid = form.querySelector('input[name="place"]');
      if (!pid) { pid = document.createElement('input'); pid.type = 'hidden'; pid.name = 'place'; form.appendChild(pid); }
      pid.value = s.place_id || '';
      sluit();
      form.requestSubmit ? form.requestSubmit() : form.submit();
    }
    veld.addEventListener('input', function () {
      var q = veld.value.trim();
      var pid = form.querySelector('input[name="place"]');
      if (pid) pid.value = '';
      clearTimeout(timer);
      if (q.length < 3) { sluit(); return; }
      timer = setTimeout(function () {
        if (q === laatste) return;
        laatste = q;
        fetch('/api/scan/suggest?q=' + encodeURIComponent(q))
          .then(function (r) { return r.ok ? r.json() : { suggesties: [] }; })
          .then(function (j) { if (veld.value.trim() === q) toon(j.suggesties || []); })
          .catch(function () { sluit(); });
      }, 220);
    });
    veld.addEventListener('keydown', function (e) {
      if (lijst.hidden) return;
      var knoppen = lijst.querySelectorAll('button');
      if (e.key === 'ArrowDown') { e.preventDefault(); actief = Math.min(actief + 1, knoppen.length - 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); actief = Math.max(actief - 1, 0); }
      else if (e.key === 'Enter' && actief >= 0) { e.preventDefault(); kies(actief); return; }
      else if (e.key === 'Escape') { sluit(); return; }
      knoppen.forEach(function (k, i) { k.classList.toggle('actief', i === actief); });
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) sluit(); });
  });

  /* ---------- Range: gevuld spoor ---------- */
  function vul(r) {
    var p = (r.value - r.min) / (r.max - r.min) * 100;
    r.style.setProperty('--vul', p + '%');
  }
  document.querySelectorAll('input[type="range"]').forEach(function (r) {
    vul(r);
    r.addEventListener('input', function () { vul(r); });
  });

  /* ---------- Commissie-checker ----------
     Tarieven: 14% + €0,21 per bestelling bij eigen bezorging of afhalen,
     ±30% als het platform bezorgt (gepubliceerde platformtarieven).
     Tafel Compleet: €109 per maand, inrichting €1.500. */
  var rekenaar = document.querySelector('[data-rekenaar]');
  if (rekenaar) {
    var TAFEL_MAAND = 109, INRICHTING = 1500;
    var uit = {};
    document.querySelectorAll('[data-uit]').forEach(function (el) { uit[el.dataset.uit] = el; });
    function reken() {
      var n = +rekenaar.bestellingen.value;
      var bedrag = +rekenaar.bedrag.value;
      var platform = rekenaar.bezorging.value === 'platform';
      var maand = platform ? n * bedrag * 0.30 : n * (bedrag * 0.14 + 0.21);
      var jaar = maand * 12;
      var terug = jaar - TAFEL_MAAND * 12;
      var weken = (maand - TAFEL_MAAND) > 0 ? Math.max(1, Math.ceil(INRICHTING / ((maand - TAFEL_MAAND) / 4.33))) : null;
      if (uit.bestellingen) uit.bestellingen.textContent = n + (EN ? ' orders' : ' bestellingen');
      if (uit.bedrag) uit.bedrag.textContent = euro(bedrag);
      if (uit.maand) uit.maand.textContent = euro(maand);
      if (uit.jaar) uit.jaar.textContent = euro(jaar);
      if (uit.terug) uit.terug.textContent = terug > 0 ? euro(terug) : '€0';
      if (uit.terugverdiend) uit.terugverdiend.textContent = weken ? (weken === 1 ? '1 week' : weken + (EN ? ' weeks' : ' weken')) : (EN ? 'not at this volume' : 'niet bij dit volume');
      try { localStorage.setItem('tafel-checker', JSON.stringify({ n: n, bedrag: bedrag, platform: platform })); } catch (e) {}
    }
    rekenaar.addEventListener('input', reken);
    try {
      var vorig = JSON.parse(localStorage.getItem('tafel-checker') || 'null');
      if (vorig) {
        rekenaar.bestellingen.value = vorig.n; rekenaar.bedrag.value = vorig.bedrag;
        rekenaar.bezorging.value = vorig.platform ? 'platform' : 'eigen';
        document.querySelectorAll('[data-rekenaar] input[type="range"]').forEach(vul);
      }
    } catch (e) {}
    reken();
  }

  /* ---------- Ringen: boog naar de score ---------- */
  function ring(el) {
    var score = parseFloat(el.dataset.score) || 0;
    var r = parseFloat(el.getAttribute('r')) || 36;
    var C = 2 * Math.PI * r;
    el.style.strokeDasharray = C;
    el.style.strokeDashoffset = C;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      el.style.strokeDashoffset = C - C * Math.max(0, Math.min(100, score)) / 100;
    }); });
  }
  document.querySelectorAll('.ring .boog[data-score]').forEach(function (el) {
    setTimeout(function () { ring(el); }, 500);
  });

  /* ---------- Jaartal in de footer ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Scanvelden onthouden wat je typte (telefoon, terugknop) ---------- */
  var q0 = null;
  try { q0 = sessionStorage.getItem('tafel-q'); } catch (e) {}
  document.querySelectorAll('[data-scanveld]').forEach(function (form) {
    form.addEventListener('submit', function () {
      try { sessionStorage.setItem('tafel-q', form.q.value.trim()); } catch (e) {}
    });
  });
})();
