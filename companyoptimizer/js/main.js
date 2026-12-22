/* Company Optimizer: menu, chat met terugbelverzoek, groeiscan en boekbestelling. Er wordt niets verstuurd: formulieren openen het mailprogramma. */
(function () {
  'use strict';
  var MAIL = 'info@company-optimizer.nl';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mailto = function (onderwerp, tekst) { return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(tekst); };

  // Jaar
  $$('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Mobiel menu
  var menu = $('[data-menu]'), knop = $('[data-menuknop]');
  function zetMenu(open) {
    if (!menu || !knop) return;
    menu.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) { var s = $('[data-menusluit]', menu); if (s) s.focus(); } else knop.focus();
  }
  if (knop) knop.addEventListener('click', function () { zetMenu(!menu.classList.contains('open')); });
  $$('[data-menusluit]').forEach(function (b) { b.addEventListener('click', function () { zetMenu(false); }); });
  if (menu) $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { if (menu.classList.contains('open')) zetMenu(false); }); });

  // Chat
  var chat = $('[data-chat]'), chatKnop = $('[data-chat-knop]'), paneel = $('[data-chat-paneel]');
  function zetChat(open, focusVeld) {
    if (!paneel) return;
    paneel.hidden = !open;
    chatKnop.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && focusVeld) { var v = $('[data-terugbel] input[name="naam"]', paneel); if (v) setTimeout(function () { v.focus(); }, 60); }
  }
  if (chatKnop) chatKnop.addEventListener('click', function () { zetChat(paneel.hidden); });
  $$('[data-chat-dicht]').forEach(function (b) { b.addEventListener('click', function () { zetChat(false); chatKnop.focus(); }); });
  $$('[data-chat-terugbel]').forEach(function (b) { b.addEventListener('click', function () { zetChat(true, true); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (menu && menu.classList.contains('open')) zetMenu(false);
    if (paneel && !paneel.hidden) { zetChat(false); chatKnop.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (paneel && !paneel.hidden && chat && !chat.contains(e.target) && !e.target.closest('[data-chat-terugbel]')) zetChat(false);
  });

  // Terugbelverzoek (chat en contactpagina)
  $$('[data-terugbel]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var d = new FormData(f);
      var tekst = 'Hoi Cor,\n\nWil je mij terugbellen?\n\nNaam: ' + (d.get('naam') || '') + '\nTelefoon: ' + (d.get('tel') || '') +
        (d.get('bedrijf') ? '\nBedrijf: ' + d.get('bedrijf') : '') + '\nOnderwerp: ' + (d.get('vraag') || '-') + '\n\nGroet,\n' + (d.get('naam') || '');
      window.location.href = mailto('Terugbelverzoek van ' + (d.get('naam') || 'de website'), tekst);
      var knopje = $('button[type="submit"]', f);
      if (knopje) { knopje.lastChild.textContent = 'Je mail staat klaar'; }
    });
  });

  // Groeiscan
  var VRAGEN = [
    { kans: 'Je koers en je why', vraag: 'Waarom ben ik ondernemer? Is mijn koers voor mezelf en mijn mensen nog scherp?' },
    { kans: 'Je eigen rol', vraag: 'Werk ik aan of in mijn business? Wat gebeurt er als ik er twee weken niet ben?' },
    { kans: 'De potentie van je mensen', vraag: 'Geef ik mijn mensen de ruimte en het eigenaarschap om te groeien?' },
    { kans: 'De potentie van je onderneming', vraag: 'Waar laat ik commerciële en organisatorische kansen liggen?' },
    { kans: 'Je eigen denken', vraag: 'Durf ik mijn succesformule ter discussie te stellen en zoek ik eerlijke tegenspraak?' }
  ];
  var PROG = {
    herijking: { naam: 'Herijking · ± 3 maanden', waarom: 'Je bent druk, maar de basis vraagt aandacht. In een compact traject krijgen we scherp wat werkelijk telt en kies je je prioriteiten.' },
    herordening: { naam: 'Herordening · ± 6 maanden', waarom: 'De richting is er, maar mensen en organisatie houden de groei tegen. We brengen samenhang terug tussen jou, je team en je organisatie.' },
    herontdekking: { naam: 'Herontdekking · ± 12 maanden', waarom: 'Het fundament staat. Nu gaat het om de volgende stap: we dagen je succesformule uit en zoeken je werkelijke potentie.' }
  };
  var NAMEN = { herijking: 'Herijking', herordening: 'Herordening', herontdekking: 'Herontdekking' };
  function progVoorScore(s) { return s <= 2 ? 'herijking' : s < 4 ? 'herordening' : 'herontdekking'; }
  function oordeel(s) { return s >= 4 ? 'sterk' : s >= 3 ? 'aandacht' : 'groei'; }

  $$('[data-scan]').forEach(function (scan) {
    var form = $('[data-scan-form]', scan);
    var advies = $('[data-scan-advies]', scan), leeg = $('[data-scan-leeg]', scan);
    var teller = $('[data-scan-teller]', scan), balk = $('[data-scan-balk]', scan);
    var mailKnop = $('[data-scan-mail]', scan);
    var laatste = null;

    function bereken() {
      var sit = $('[data-scan-sit]:checked', form);
      var totaal = $$('.stelling', form).length + 1, ingevuld = sit ? 1 : 0;
      var scores = [];
      for (var g = 1; g <= 5; g++) {
        var w = $$('[data-scan-s="' + g + '"]:checked', form).map(function (i) { return +i.value; });
        ingevuld += w.length;
        scores.push(w.length ? w.reduce(function (a, b) { return a + b; }, 0) / w.length : null);
      }
      teller.textContent = ingevuld + ' van ' + totaal;
      balk.style.width = Math.round(ingevuld / totaal * 100) + '%';

      var geldig = scores.map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return x.s !== null; });
      var laagste = geldig.slice().sort(function (a, b) { return a.s - b.s; });
      scores.forEach(function (s, i) {
        var rij = $('[data-scan-rij="' + (i + 1) + '"]', scan);
        $('.sb-balk s', rij).style.width = s === null ? '0%' : (s / 5 * 100) + '%';
        $('.sb-score', rij).textContent = s === null ? '-' : (s % 1 ? s.toFixed(1).replace('.', ',') : s);
        rij.classList.toggle('laagste', geldig.length === 5 && laagste[0].i === i);
        rij.setAttribute('data-oordeel', s === null ? '' : oordeel(s));
      });

      var klaar = sit && geldig.length === 5 && ingevuld === totaal;
      advies.hidden = !klaar;
      leeg.hidden = !!klaar;
      if (!klaar) { leeg.textContent = ingevuld ? 'Nog ' + (totaal - ingevuld) + ' te gaan. Je spiegelbeeld groeit mee terwijl je antwoordt.' : 'Vul de uitspraken in. Je spiegelbeeld groeit mee terwijl je antwoordt.'; laatste = null; return; }

      // Programma kiezen: situatie 2 punten, zwakste groeivraag 1 punt, op één na zwakste 0,5 punt. Gelijkspel gaat naar de situatie.
      var punten = { herijking: 0, herordening: 0, herontdekking: 0 };
      punten[sit.value] += 2;
      punten[progVoorScore(laagste[0].s)] += 1;
      punten[progVoorScore(laagste[1].s)] += 0.5;
      var keuze = sit.value;
      Object.keys(punten).forEach(function (k) { if (punten[k] > punten[keuze]) keuze = k; });
      var zwak = VRAGEN[laagste[0].i];
      $('[data-scan-kans]', scan).textContent = zwak.kans;
      $('[data-scan-kansvraag]', scan).textContent = zwak.vraag;
      $('[data-scan-prog]', scan).textContent = PROG[keuze].naam;
      $('[data-scan-waarom]', scan).textContent = PROG[keuze].waarom;
      laatste = { scores: scores, keuze: keuze, zwak: zwak, sit: sit.parentNode.textContent.trim() };
    }
    form.addEventListener('change', bereken);
    bereken();

    if (mailKnop) mailKnop.addEventListener('click', function (e) {
      e.preventDefault();
      if (!laatste) return;
      var namen = ['Waarom ben ik ondernemer', 'Welke rol speel ik', 'Potentie van mijn mensen', 'Potentie van mijn onderneming', 'Mijn eigen denken'];
      var regels = laatste.scores.map(function (s, i) { return '- ' + namen[i] + ': ' + String(s).replace('.', ',') + ' van 5'; }).join('\n');
      var tekst = 'Hoi Cor,\n\nIk heb de groeiscan op je website gedaan.\n\nMijn situatie: ' + laatste.sit + '\n\nMijn spiegelbeeld:\n' + regels +
        '\n\nGrootste groeikans: ' + laatste.zwak.kans + '\nPassend programma volgens de scan: ' + NAMEN[laatste.keuze] +
        '\n\nIk wil dit graag met je bespreken.\n\nNaam:\nBedrijf:\nTelefoon:';
      window.location.href = mailto('Mijn uitslag van de groeiscan', tekst);
    });
  });

  // Boekbestelling
  var bestel = $('[data-bestel]');
  if (bestel) {
    var totaalEl = $('[data-bestel-totaal]', bestel);
    var prijs = function (v) { var m = v.match(/€ ([\d,]+)/); return m ? parseFloat(m[1].replace(',', '.')) : 0; };
    var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
    function herreken() {
      var som = $$('input[name="boek"]:checked', bestel).reduce(function (a, i) { return a + prijs(i.value); }, 0);
      totaalEl.textContent = euro(som);
    }
    bestel.addEventListener('change', herreken);
    // Voorselectie vanaf een boekkaart (boeken.html#bestellen?boek=...)
    try {
      var gekozen = sessionStorage.getItem('co-boek');
      if (gekozen) {
        sessionStorage.removeItem('co-boek');
        $$('input[name="boek"]', bestel).forEach(function (i) { i.checked = i.value.indexOf(gekozen) === 0; });
      }
    } catch (e) {}
    herreken();
    bestel.addEventListener('submit', function (e) {
      e.preventDefault();
      var boeken = $$('input[name="boek"]:checked', bestel).map(function (i) { return '- ' + i.value; });
      if (!boeken.length) { $('input[name="boek"]', bestel).focus(); return; }
      if (!bestel.reportValidity()) return;
      var d = new FormData(bestel);
      var tekst = 'Hoi Cor,\n\nIk bestel graag:\n' + boeken.join('\n') + '\n\nTotaal: ' + totaalEl.textContent + ' (exclusief eventuele verzendkosten)\n\nSigneertekst: ' + (d.get('signeer') || '-') +
        '\n\nNaam: ' + d.get('naam') + '\nTelefoon: ' + (d.get('tel') || '-') + '\nAfleveradres:\n' + d.get('adres') + '\n\nGroet,\n' + d.get('naam');
      window.location.href = mailto('Bestelling boek', tekst);
    });
  }
  $$('[data-boek]').forEach(function (a) {
    a.addEventListener('click', function () {
      try { sessionStorage.setItem('co-boek', a.getAttribute('data-boek')); } catch (e) {}
      if (bestel) {
        $$('input[name="boek"]', bestel).forEach(function (i) { i.checked = i.value.indexOf(a.getAttribute('data-boek')) === 0; });
        bestel.dispatchEvent(new Event('change'));
      }
    });
  });
})();
