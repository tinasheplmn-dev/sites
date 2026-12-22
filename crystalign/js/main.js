/* Crystalign: openstatus, spoedwijzer, facings-calculator, voor/na-schuif, chatwidget */
(function () {
  'use strict';
  var TEL = '010 30 30 374';
  var MAIL = 'info@tandartscrystalign.nl';

  /* ---------- Tijd in Rotterdam ---------- */
  function nu() {
    var dagen = { ma: 1, di: 2, wo: 3, do: 4, vr: 5, za: 6, zo: 7 };
    var p = {};
    new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (d) { p[d.type] = d.value; });
    var dag = dagen[(p.weekday || '').replace('.', '').slice(0, 2)] || new Date().getDay() || 7;
    return { dag: dag, min: parseInt(p.hour, 10) * 60 + parseInt(p.minute, 10) };
  }
  var DAGNAAM = ['', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];

  function stand() {
    var t = nu(), werk = t.dag <= 4;
    if (werk && ((t.min >= 480 && t.min < 780) || (t.min >= 840 && t.min < 1020))) {
      return { open: true, tekst: 'Nu open tot ' + (t.min < 780 ? '13.00' : '17.00') };
    }
    if (werk && t.min >= 780 && t.min < 840) return { open: false, pauze: true, tekst: 'Lunchpauze, om 14.00 weer open' };
    if (werk && t.min < 480) return { open: false, tekst: 'Gesloten, vandaag open om 08.00' };
    var volgende = t.dag >= 4 ? 1 : t.dag + 1;
    var wanneer = (t.dag < 4) ? 'morgen' : DAGNAAM[volgende];
    return { open: false, tekst: 'Gesloten, ' + wanneer + ' open om 08.00' };
  }

  var s = stand();
  document.querySelectorAll('[data-status-tekst]').forEach(function (el) { el.textContent = s.tekst; });
  document.querySelectorAll('[data-status], .chat-kop small').forEach(function (el) { if (!s.open) el.setAttribute('data-dicht', ''); });
  document.querySelectorAll('[data-tijden] [data-dag="' + nu().dag + '"]').forEach(function (li) { li.classList.add('vandaag'); });

  /* Spoedwijzer: tijdens openingstijden (en in de pauze) de praktijk, daarbuiten de spoedpost */
  var praktijkBereikbaar = s.open || s.pauze;
  document.querySelectorAll('[data-spoedwijzer]').forEach(function (w) {
    var o = w.querySelector('[data-spoed-open]'), d = w.querySelector('[data-spoed-dicht]');
    if (o && d) { o.hidden = !praktijkBereikbaar; d.hidden = praktijkBereikbaar; }
    var label = w.querySelector('[data-spoed-label]');
    if (label) label.textContent = s.pauze ? 'Lunchpauze: bel gerust, na 14.00 nemen we op' : 'We zijn nu open';
  });

  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Mobiel menu: sluitknop ---------- */
  var sluitMenu = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () { menuKnop.click(); });

  /* ---------- Facings-calculator ---------- */
  var euro = function (n) { return '€ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var MAT = {
    emax: { prijs: 437.58, naam: ['E.max facing', 'E.max facings'], afspr: '2 afspraken', leven: '10 tot 15 jaar mee', termijn: true },
    composiet: { prijs: 91.04, naam: ['composiet facing', 'composiet facings'], afspr: 'vaak 1 afspraak', leven: 'ongeveer 5 jaar mee', termijn: false }
  };
  document.querySelectorAll('[data-calc]').forEach(function (c) {
    var bereik = c.querySelector('[data-calc-aantal]');
    function reken() {
      var m = MAT[(c.querySelector('[data-calc-mat]:checked') || {}).value || 'emax'];
      var n = parseInt(bereik.value, 10), totaal = Math.round(m.prijs * n * 100) / 100;
      c.querySelector('[data-calc-uit]').textContent = n + (n === 1 ? ' tand' : ' tanden');
      c.querySelector('[data-calc-tekst]').textContent = n + ' ' + m.naam[n === 1 ? 0 : 1];
      c.querySelector('[data-calc-bedrag]').textContent = euro(totaal);
      var term = c.querySelector('[data-calc-termijn]');
      term.textContent = m.termijn ? 'of 2 termijnen van ' + euro(Math.round(totaal * 50) / 100) : 'per facing € 91,04, exclusief verdoving';
      c.querySelector('[data-calc-afspr]').textContent = m.afspr;
      c.querySelector('[data-calc-leven]').textContent = m.leven;
      bereik.style.setProperty('--vul', ((n - 1) / 19 * 100) + '%');
      c.querySelectorAll('[data-calc-snel]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.calcSnel === n)); });
    }
    bereik.addEventListener('input', reken);
    c.querySelectorAll('[data-calc-mat]').forEach(function (r) { r.addEventListener('change', reken); });
    c.querySelectorAll('[data-calc-snel]').forEach(function (b) {
      b.addEventListener('click', function () { bereik.value = b.dataset.calcSnel; reken(); });
    });
    reken();
  });

  /* ---------- Voor/na-schuif ---------- */
  document.querySelectorAll('[data-vn]').forEach(function (vn) {
    var r = vn.querySelector('[data-vn-bereik]');
    r.addEventListener('input', function () { vn.style.setProperty('--pos', r.value + '%'); });
    var houder = vn.closest('[data-rev]') || vn.parentNode.parentNode;
    houder.querySelectorAll('[data-vn-paar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.vnPaar;
        vn.querySelector('[data-vn-voor]').src = 'assets/img/res-' + p + '-voor.webp';
        vn.querySelector('[data-vn-na]').src = 'assets/img/res-' + p + '-na.webp';
        vn.querySelector('[data-vn-voor]').alt = 'Tanden van ' + b.textContent + ' vóór de facings';
        vn.querySelector('[data-vn-na]').alt = 'Tanden van ' + b.textContent + ' na de facings van Crystalign';
        houder.querySelector('[data-vn-naam]').textContent = b.dataset.naam;
        houder.querySelectorAll('[data-vn-paar]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        r.value = 50; vn.style.setProperty('--pos', '50%');
      });
    });
  });

  /* ---------- Chatwidget ---------- */
  var chat = document.querySelector('[data-chat]');
  if (chat) {
    var knop = chat.querySelector('[data-chat-knop]'), kaart = chat.querySelector('.chat-kaart'), lijf = chat.querySelector('[data-chat-lijf]');
    var zet = function (open) {
      kaart.hidden = !open; knop.setAttribute('aria-expanded', String(open));
      if (open) { var i = chat.querySelector('#chat-vraag'); if (i && window.matchMedia('(hover: hover)').matches) i.focus(); }
    };
    knop.addEventListener('click', function () { zet(kaart.hidden); });
    chat.querySelector('[data-chat-sluit]').addEventListener('click', function () { zet(false); knop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kaart.hidden) zet(false); });
    var bubbel = function (html, jij) {
      var p = document.createElement('p'); p.className = 'bubbel' + (jij ? ' jij' : ''); p.innerHTML = html;
      lijf.appendChild(p); lijf.scrollTop = lijf.scrollHeight;
    };
    chat.querySelector('[data-chat-spoed]').addEventListener('click', function () {
      bubbel('Ik heb pijn of spoed', true);
      if (praktijkBereikbaar) bubbel('We zijn nu bereikbaar. Bel ons direct op <a href="tel:+31103030374"><b>' + TEL + '</b></a>. Bel je vóór 10.00 uur, dan helpen we je vaak nog dezelfde dag.');
      else bubbel('De praktijk is nu gesloten. Bel de Tandartsenpost010 in het Erasmus MC: <a href="tel:+31104552155"><b>010 455 21 55</b></a>. Bel eerst, kom daarna langs.');
    });
    chat.querySelector('[data-chat-vorm]').addEventListener('submit', function (e) {
      e.preventDefault();
      var veld = this.querySelector('input'), v = veld.value.trim();
      if (!v) return;
      bubbel(v.replace(/[<>&]/g, ''), true);
      bubbel('Je mailprogramma opent met je vraag. Liever direct antwoord? Bel ' + TEL + '.');
      veld.value = '';
      window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Vraag via de website') + '&body=' + encodeURIComponent(v);
    });
  }
})();
