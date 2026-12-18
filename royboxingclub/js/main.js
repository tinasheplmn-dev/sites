/* Roy Boxing Club: site-eigen interactie bovenop motion.js.
   Alles fail-open: zonder JavaScript staat elke prijs, elke tekst en elk
   formulier gewoon in de HTML. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Impact: plek van het kussen op de foto ----------
     De trap raakt het kussen op ongeveer 54,7% / 66,7% van de foto. Met
     object-fit: cover rekenen we uit waar dat punt op het scherm staat. */
  var impact = document.querySelector('[data-impact]');
  if (impact) {
    var foto = impact.parentNode.querySelector('img');
    var plaats = function () {
      var vak = impact.parentNode.getBoundingClientRect();
      var nw = foto.naturalWidth || 2000, nh = foto.naturalHeight || 1333;
      var pos = getComputedStyle(foto).objectPosition.split(' ').map(function (v) { return parseFloat(v) / 100; });
      var s = Math.max(vak.width / nw, vak.height / nh);
      var bw = nw * s, bh = nh * s;
      var ox = (vak.width - bw) * (pos[0] || 0.5), oy = (vak.height - bh) * (pos[1] || 0.5);
      impact.style.setProperty('--ix', (ox + 0.547 * bw) + 'px');
      impact.style.setProperty('--iy', (oy + 0.667 * bh) + 'px');
    };
    if (foto.complete) plaats(); else foto.addEventListener('load', plaats);
    window.addEventListener('resize', plaats, { passive: true });
  }

  /* ---------- Zomer / winter ---------- */
  document.querySelectorAll('[data-seizoen]').forEach(function (blok) {
    var knoppen = blok.querySelectorAll('[data-kies]');
    var teksten = blok.querySelectorAll('[data-tekst]');
    var beelden = blok.querySelectorAll('[data-beeld]');
    knoppen.forEach(function (k) {
      k.addEventListener('click', function () {
        var s = k.dataset.kies;
        knoppen.forEach(function (x) { x.setAttribute('aria-pressed', String(x === k)); });
        teksten.forEach(function (t) { t.hidden = t.dataset.tekst !== s; });
        beelden.forEach(function (b) { b.classList.toggle('uit', b.dataset.beeld !== s); });
      });
    });
  });

  /* ---------- Tariefcalculator ----------
     Prijzen staan als data-tabel in de HTML (dezelfde als de tarieftabel). */
  var calc = document.querySelector('[data-calc]');
  if (calc) {
    var tabel = JSON.parse(calc.getAttribute('data-calc'));
    var bedrag = calc.querySelector('[data-bedrag]');
    var uitleg = calc.querySelector('[data-uitleg]');
    var EN = document.documentElement.lang === 'en'; /* Engelse homepage: en/index.html */
    var namen = EN ? { 1: 'Private session', 2: 'The two of you', 3: 'The three of you' } : { 1: 'Privéles', 2: 'Met z’n tweeën', 3: 'Met z’n drieën' };
    var reken = function () {
      var p = calc.querySelector('input[name="personen"]:checked').value;
      var d = calc.querySelector('input[name="duur"]:checked').value;
      var prijs = tabel[p][d];
      bedrag.textContent = '€ ' + prijs;
      bedrag.classList.remove('tik'); void bedrag.offsetWidth; bedrag.classList.add('tik');
      if (EN) {
        bedrag.textContent = '€' + prijs;
        var ppEn = p > 1 ? ' (€' + (prijs / p).toFixed(2).replace('.00', '') + ' per person)' : '';
        uitleg.textContent = namen[p] + ', ' + d + ' minutes, per session' + ppEn + '. With a 10-session card, valid for 4 months.';
        return;
      }
      var pp = p > 1 ? ' (€ ' + (prijs / p).toFixed(2).replace('.', ',').replace(',00', '') + ' per persoon)' : '';
      uitleg.textContent = namen[p] + ', ' + d + ' minuten, per les' + pp + '. Met een 10-rittenkaart, 4 maanden geldig.';
    };
    calc.addEventListener('change', reken);
  }

  /* ---------- Carrousel-pijlen ---------- */
  document.querySelectorAll('[data-pijlen]').forEach(function (rij) {
    var doel = document.getElementById(rij.dataset.pijlen);
    if (!doel) return;
    rij.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var stap = doel.firstElementChild ? doel.firstElementChild.getBoundingClientRect().width + 16 : 300;
        doel.scrollBy({ left: b.dataset.richting === 'terug' ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---------- Proefles-formulier: naar WhatsApp of mail ---------- */
  var form = document.querySelector('[data-aanmelden]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fout = false;
      form.querySelectorAll('[required]').forEach(function (veld) {
        var melding = veld.parentNode.querySelector('.fout');
        var leeg = !veld.value.trim();
        if (melding) melding.hidden = !leeg;
        if (leeg) fout = true;
      });
      if (fout) { var eerste = form.querySelector('.fout:not([hidden])'); if (eerste) eerste.parentNode.querySelector('input,textarea').focus(); return; }
      var g = function (n) { var v = form.querySelector('[name="' + n + '"]'); return v ? v.value.trim() : ''; };
      var soort = form.querySelector('input[name="soort"]:checked');
      var tekst = 'Hoi Roy, ik wil graag een proefles plannen.\n\n' +
        'Naam: ' + g('naam') + '\n' +
        'Telefoon: ' + g('telefoon') + '\n' +
        (g('email') ? 'E-mail: ' + g('email') + '\n' : '') +
        'Soort training: ' + (soort ? soort.value : 'nog niet zeker') + '\n' +
        (g('toelichting') ? '\n' + g('toelichting') : '');
      var via = e.submitter && e.submitter.dataset.via === 'mail' ? 'mail' : 'whatsapp';
      var url = via === 'mail'
        ? 'mailto:info@royboxingclub.nl?subject=' + encodeURIComponent('Aanmelding proefles') + '&body=' + encodeURIComponent(tekst)
        : 'https://wa.me/31624673673?text=' + encodeURIComponent(tekst);
      var klaar = document.querySelector('[data-bevestiging]');
      if (klaar) { form.hidden = true; klaar.hidden = false; klaar.querySelector('[data-opnieuw]').href = url; klaar.scrollIntoView({ block: 'center' }); }
      window.open(url, via === 'mail' ? '_self' : '_blank', 'noopener');
    });
  }
})();
