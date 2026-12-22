/* De Terp Squashpackers: menu, chat met terugbelverzoek, assortimentfilter en offertelijst.
   Er wordt niets verstuurd: formulieren openen het mailprogramma met de tekst klaar. */
(function () {
  'use strict';
  var MAIL = 'info@deterpsquashpackers.nl', RINKE = 'rinke@deterpsquashpackers.nl', OPSLAG = 'deterp-offerte';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mailto = function (aan, onderwerp, tekst) { return 'mailto:' + aan + '?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(tekst); };

  $$('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Mobiel menu: openen en sluiten doet motion.js; de sluitknop in het menu klikt de menuknop.
  var menu = $('[data-menu]'), knop = $('[data-menuknop]');
  $$('[data-menusluit]').forEach(function (b) { b.addEventListener('click', function () { if (knop) knop.click(); }); });

  // Chat
  var chat = $('[data-chat]'), chatKnop = $('[data-chat-knop]'), paneel = $('[data-chat-paneel]');
  function zetChat(open) {
    if (!paneel) return;
    paneel.hidden = !open;
    chatKnop.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (chatKnop) chatKnop.addEventListener('click', function () { zetChat(paneel.hidden); });
  $$('[data-chat-dicht]').forEach(function (b) { b.addEventListener('click', function () { zetChat(false); chatKnop.focus(); }); });
  if (paneel) $$('.snel a', paneel).forEach(function (a) { a.addEventListener('click', function () { zetChat(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (paneel && !paneel.hidden) { zetChat(false); chatKnop.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (paneel && !paneel.hidden && chat && !chat.contains(e.target)) zetChat(false);
  });

  // Terugbelverzoek
  $$('[data-terugbel]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var d = new FormData(f);
      var tekst = 'Hallo Rinke,\n\nWil je mij terugbellen?\n\nNaam: ' + (d.get('naam') || '') + (d.get('bedrijf') ? '\nBedrijf: ' + d.get('bedrijf') : '') +
        '\nTelefoon: ' + (d.get('tel') || '') + '\nOnderwerp: ' + (d.get('vraag') || '-') + '\n\nMet vriendelijke groet,\n' + (d.get('naam') || '');
      window.location.href = mailto(RINKE, 'Terugbelverzoek van ' + (d.get('naam') || 'de website'), tekst);
      var k = $('button[type="submit"]', f); if (k) k.lastChild.textContent = 'Je mail staat klaar';
    });
  });

  // Contactformulier
  $$('[data-bericht]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var d = new FormData(f), naam = ((d.get('voornaam') || '') + ' ' + (d.get('achternaam') || '')).trim();
      window.location.href = mailto(RINKE, d.get('onderwerp') || 'Vraag via de website', 'Hallo Rinke,\n\n' + (d.get('bericht') || '') + '\n\nMet vriendelijke groet,\n' + naam + '\n' + (d.get('email') || ''));
      var k = $('button[type="submit"]', f); if (k) k.lastChild.textContent = 'Je mail staat klaar';
    });
  });

  // Video's laden pas na een klik (geen YouTube-cookies vooraf)
  $$('[data-yt]').forEach(function (v) {
    var b = $('.video-knop', v);
    if (!b) return;
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + v.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = $('.video-titel', v) ? $('.video-titel', v).textContent : 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.allowFullscreen = true;
      v.classList.add('speelt');
      v.insertBefore(f, v.firstChild);
      f.focus();
    });
  });

  // Assortimentfilter
  $$('[data-filter]').forEach(function (balk) {
    var doel = $(balk.getAttribute('data-filter'));
    if (!doel) return;
    var teller = $('[data-filter-teller]', balk);
    function pas() {
      var actief = $('[aria-pressed="true"]', balk);
      var w = actief ? actief.getAttribute('data-waarde') : 'alle', n = 0;
      $$('[data-prod]', doel).forEach(function (p) {
        var toon = w === 'alle' || p.getAttribute('data-soort') === w || (' ' + p.getAttribute('data-tags') + ' ').indexOf(' ' + w + ' ') > -1;
        p.hidden = !toon; if (toon) n++;
      });
      if (teller) teller.textContent = n === 1 ? '1 product' : n + ' producten';
    }
    $$('button[data-waarde]', balk).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button[data-waarde]', balk).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        pas();
      });
    });
    pas();
  });

  // Offertelijst
  var tool = $('[data-offerte]');
  var lijst = [];
  try { lijst = JSON.parse(localStorage.getItem(OPSLAG) || '[]') || []; } catch (e) { lijst = []; }
  var bewaar = function () { try { localStorage.setItem(OPSLAG, JSON.stringify(lijst)); } catch (e) {} };
  var zoek = function (id) { for (var i = 0; i < lijst.length; i++) if (lijst[i].id === id) return i; return -1; };
  var EENHEDEN = ['kg per week', 'kg per levering', 'pallets per week', 'pallets per levering', 'stuks per week'];

  function tekenKnoppen() {
    $$('[data-lijst-knop]').forEach(function (b) {
      var op = zoek(b.getAttribute('data-lijst-knop')) > -1;
      b.setAttribute('aria-pressed', op ? 'true' : 'false');
      b.classList.toggle('op', op);
      var t = $('span', b); if (t) t.textContent = op ? 'Staat op je offertelijst' : 'Zet op mijn offertelijst';
      var u = $('use', b); if (u) u.setAttribute('href', 'assets/iconen.svg#' + (op ? 'i-check' : 'i-plus'));
    });
    $$('[data-lijst-aantal]').forEach(function (el) { el.textContent = lijst.length; el.hidden = lijst.length === 0; });
  }

  function tekenLijst() {
    if (!tool) return;
    var ul = $('[data-offerte-lijst]', tool), leeg = $('[data-offerte-leeg]', tool);
    ul.innerHTML = '';
    lijst.forEach(function (r, i) {
      var li = document.createElement('li');
      li.className = 'regel';
      var opties = EENHEDEN.map(function (e) { return '<option' + (e === r.eenheid ? ' selected' : '') + '>' + e + '</option>'; }).join('');
      li.innerHTML = '<b class="regel-naam"></b>' +
        '<label class="regel-veld"><span class="vh">Hoeveelheid</span><input type="number" min="0" step="1" inputmode="numeric" placeholder="Aantal" data-r="aantal"></label>' +
        '<label class="regel-veld"><span class="vh">Eenheid</span><select data-r="eenheid">' + opties + '</select></label>' +
        '<button type="button" class="regel-weg" aria-label=""><svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-sluit"/></svg></button>';
      $('.regel-naam', li).textContent = r.naam;
      var inp = $('input', li); inp.value = r.aantal || '';
      $('.regel-weg', li).setAttribute('aria-label', r.naam + ' van de lijst halen');
      inp.addEventListener('input', function () { lijst[i].aantal = inp.value; bewaar(); });
      $('select', li).addEventListener('change', function (e) { lijst[i].eenheid = e.target.value; bewaar(); });
      $('.regel-weg', li).addEventListener('click', function () { lijst.splice(i, 1); bewaar(); tekenLijst(); tekenKnoppen(); });
      ul.appendChild(li);
    });
    leeg.hidden = lijst.length > 0;
  }

  $$('[data-lijst-knop]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-lijst-knop'), i = zoek(id);
      if (i > -1) lijst.splice(i, 1); else lijst.push({ id: id, naam: b.getAttribute('data-naam'), aantal: '', eenheid: EENHEDEN[0] });
      bewaar(); tekenLijst(); tekenKnoppen();
    });
  });

  if (tool) {
    var form = $('[data-offerte-form]', tool), melding = $('[data-offerte-melding]', tool);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!lijst.length) {
        melding.textContent = 'Zet eerst minimaal één product op je lijst.';
        melding.classList.add('let-op');
        var eerste = $('[data-lijst-knop]'); if (eerste) eerste.focus();
        return;
      }
      if (!form.reportValidity()) return;
      var d = new FormData(form);
      var regels = lijst.map(function (r) { return '- ' + r.naam + ': ' + (r.aantal ? r.aantal + ' ' + r.eenheid : 'hoeveelheid nog in overleg'); }).join('\n');
      var tekst = 'Hallo Rinke,\n\nGraag ontvang ik een offerte voor de volgende biologische producten:\n\n' + regels +
        '\n\nVerpakking: ' + (d.get('verpakking') || '-') +
        '\nVanaf: ' + (d.get('start') || 'in overleg') +
        '\nAfleverland: ' + (d.get('land') || '-') +
        (d.get('opmerking') ? '\nOpmerking: ' + d.get('opmerking') : '') +
        '\n\nBedrijf: ' + (d.get('bedrijf') || '') + '\nNaam: ' + (d.get('naam') || '') + '\nE-mail: ' + (d.get('email') || '') +
        (d.get('tel') ? '\nTelefoon: ' + d.get('tel') : '') + '\n\nMet vriendelijke groet,\n' + (d.get('naam') || '');
      window.location.href = mailto(RINKE, 'Offerteaanvraag ' + (d.get('bedrijf') || ''), tekst);
      melding.classList.remove('let-op');
      melding.textContent = 'Je mail staat klaar in je mailprogramma. Controleer hem en verstuur hem zelf.';
    });
  }
  tekenLijst(); tekenKnoppen();
})();
