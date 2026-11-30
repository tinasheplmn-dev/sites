/* Louwman Schilderwerken: site-eigen gedrag.
   Offerte-aanvrager in drie stappen, WhatsApp-widget, projectfilter.
   Alles fail-open: zonder JavaScript staan alle stappen open en verstuurt
   het formulier via de mailclient. */
(function () {
  'use strict';
  var NUMMER = '31641521483';
  var MAIL = 'info@louwmanschilderwerken.nl';

  /* ---------- Offerte-aanvrager ---------- */
  document.querySelectorAll('[data-offerte]').forEach(function (form) {
    var stappen = [].slice.call(form.querySelectorAll('[data-stap]'));
    var balkjes = [].slice.call(form.querySelectorAll('.voortgang span'));
    var nr = form.querySelector('[data-stapnr]');
    var titel = form.querySelector('[data-staptitel]');
    var fout = form.querySelector('[data-fout]');
    var klaar = form.parentNode.querySelector('[data-klaar]');
    var titels = ['Wat mag er geschilderd worden?', 'Wanneer wil je starten?', 'Waar mogen we je bereiken?'];
    var huidig = 0;

    function toon(i, focus) {
      huidig = i;
      stappen.forEach(function (s, j) { s.classList.toggle('actief', j === i); });
      balkjes.forEach(function (b, j) { b.classList.toggle('aan', j <= i); });
      if (nr) nr.textContent = 'Stap ' + (i + 1) + ' van ' + stappen.length;
      if (titel && titels[i]) titel.textContent = titels[i];
      if (fout) fout.hidden = true;
      if (focus) {
        var eerste = stappen[i].querySelector('input, textarea, button');
        if (eerste) eerste.focus({ preventScroll: true });
      }
    }
    function meld(tekst) { if (fout) { fout.textContent = tekst; fout.hidden = false; } }
    function gekozen(naam) {
      return [].slice.call(form.querySelectorAll('input[name="' + naam + '"]:checked')).map(function (el) { return el.value; });
    }
    function geldig(i) {
      if (i === 0 && !gekozen('werk').length) { meld('Kies minstens één klus, dan weten we wat je zoekt.'); return false; }
      if (i === 1 && !gekozen('start').length) { meld('Kies wanneer je ongeveer wilt starten.'); return false; }
      if (i === 2) {
        var naam = form.querySelector('[name="naam"]'), tel = form.querySelector('[name="telefoon"]');
        if (!naam.value.trim()) { meld('Vul je naam in.'); naam.focus(); return false; }
        if (tel.value.replace(/\D/g, '').length < 9) { meld('Vul een telefoonnummer in waarop we je kunnen bellen.'); tel.focus(); return false; }
      }
      return true;
    }
    form.querySelectorAll('[data-volgende]').forEach(function (k) {
      k.addEventListener('click', function () { if (geldig(huidig)) toon(Math.min(huidig + 1, stappen.length - 1), true); });
    });
    form.querySelectorAll('[data-terug]').forEach(function (k) {
      k.addEventListener('click', function () { toon(Math.max(huidig - 1, 0), true); });
    });
    /* startmoment kiezen = meteen door */
    form.querySelectorAll('input[name="start"]').forEach(function (r) {
      r.addEventListener('change', function () { setTimeout(function () { if (huidig === 1) toon(2, true); }, 220); });
    });

    function bericht() {
      var v = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      var regels = [
        'Offerteaanvraag via de website',
        '',
        'Werkzaamheden: ' + gekozen('werk').join(', '),
        'Startmoment: ' + (gekozen('start')[0] || 'nog niet bekend'),
        '',
        'Naam: ' + v('naam'),
        'Telefoon: ' + v('telefoon')
      ];
      if (v('email')) regels.push('E-mail: ' + v('email'));
      var adres = [v('adres'), v('postcode'), v('plaats')].filter(Boolean).join(', ');
      if (adres) regels.push('Adres: ' + adres);
      if (v('omschrijving')) regels.push('', 'Omschrijving: ' + v('omschrijving'));
      return regels.join('\n');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      for (var i = 0; i < stappen.length; i++) { if (!geldig(i)) { toon(i, false); return; } }
      var via = (e.submitter && e.submitter.value) || 'whatsapp';
      var tekst = bericht();
      var url = via === 'mail'
        ? 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Offerteaanvraag ' + gekozen('werk').join(', ')) + '&body=' + encodeURIComponent(tekst)
        : 'https://wa.me/' + NUMMER + '?text=' + encodeURIComponent(tekst);
      if (via === 'mail') window.location.href = url; else window.open(url, '_blank', 'noopener');
      if (klaar) {
        var kanaal = klaar.querySelector('[data-kanaal]');
        if (kanaal) kanaal.textContent = via === 'mail' ? 'je mailprogramma' : 'WhatsApp';
        var opnieuw = klaar.querySelector('[data-opnieuw]');
        if (opnieuw) opnieuw.href = url;
        form.hidden = true;
        klaar.hidden = false;
        klaar.setAttribute('tabindex', '-1');
        klaar.focus({ preventScroll: true });
      }
    });
    toon(0, false);
  });

  /* ---------- Sollicitatieformulier ---------- */
  document.querySelectorAll('[data-sollicitatie]').forEach(function (form) {
    var fout = form.querySelector('[data-fout]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      if (!v('naam') || v('telefoon').replace(/\D/g, '').length < 9) {
        fout.textContent = 'Vul je naam en een telefoonnummer in, dan bellen we je terug.';
        fout.hidden = false; return;
      }
      var regels = ['Sollicitatie via de website', '', 'Naam: ' + v('naam'), 'Telefoon: ' + v('telefoon')];
      if (v('email')) regels.push('E-mail: ' + v('email'));
      if (v('werkervaring')) regels.push('Werkervaring: ' + v('werkervaring'));
      if (v('beschikbaarheid')) regels.push('Beschikbaarheid: ' + v('beschikbaarheid'));
      if (v('motivatie')) regels.push('', 'Motivatie: ' + v('motivatie'));
      var tekst = regels.join('\n');
      var via = (e.submitter && e.submitter.value) || 'whatsapp';
      if (via === 'mail') window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Sollicitatie ' + v('naam')) + '&body=' + encodeURIComponent(tekst);
      else window.open('https://wa.me/' + NUMMER + '?text=' + encodeURIComponent(tekst), '_blank', 'noopener');
      fout.textContent = 'Dank je! Je bericht staat klaar. Druk in ' + (via === 'mail' ? 'je mail' : 'WhatsApp') + ' nog op versturen.';
      fout.style.color = 'var(--merk)';
      fout.hidden = false;
    });
  });

  /* ---------- WhatsApp-widget ---------- */
  var wa = document.querySelector('[data-wa]');
  if (wa) {
    var knop = wa.querySelector('[data-wa-knop]');
    var kaart = wa.querySelector('[data-wa-kaart]');
    var sluit = wa.querySelector('[data-wa-sluit]');
    var zet = function (open) {
      kaart.hidden = !open;
      knop.setAttribute('aria-expanded', String(open));
      if (open) { var k = kaart.querySelector('.knop'); if (k) k.focus({ preventScroll: true }); }
    };
    knop.addEventListener('click', function (e) { e.preventDefault(); zet(kaart.hidden); });
    sluit.addEventListener('click', function () { zet(false); knop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kaart.hidden) { zet(false); knop.focus(); } });
  }

  /* ---------- Projectfilter ---------- */
  var filter = document.querySelector('[data-filter]');
  if (filter) {
    var items = [].slice.call(document.querySelectorAll('[data-cat]'));
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      filter.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var cat = b.dataset.toon;
      items.forEach(function (it) { it.hidden = !(cat === 'alle' || it.dataset.cat === cat); });
    });
  }

  /* ---------- Lange lijsten: op mobiel dichtklappen behalve de eerste ---------- */
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelectorAll('[data-mobiel-dicht] details').forEach(function (d, i) { if (i > 0) d.open = false; });
  }
})();
