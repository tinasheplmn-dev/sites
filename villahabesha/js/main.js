/* Villa Habesha: menu, openstatus, menukaart, actiebalk, carrousels en contactformulier. */
(function () {
  'use strict';
  var EN = document.documentElement.lang === 'en';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* mobiel menu */
  var menu = $('#mobiel-menu'), knop = $('[data-menuknop]');
  function zetMenu(open) {
    if (!menu) return;
    menu.classList.toggle('open', open);
    if (knop) knop.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (knop) knop.addEventListener('click', function () { zetMenu(true); });
  $$('[data-menusluit]').forEach(function (b) { b.addEventListener('click', function () { zetMenu(false); }); });
  if (menu) $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { zetMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zetMenu(false); });

  /* openstatus: elke dag 16.00, ma-vr tot 22.00, za-zo tot 23.00 (tijd in Nederland) */
  function nuNL() {
    var d = new Date();
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return { dag: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), min: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { return { dag: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  var nu = nuNL();
  var sluit = (nu.dag === 0 || nu.dag === 6) ? 23 * 60 : 22 * 60;
  var open = nu.min >= 16 * 60 && nu.min < sluit;
  var tekst = open
    ? (EN ? 'Open now, until ' : 'Nu open, tot ') + (sluit / 60) + '.00'
    : nu.min < 16 * 60 ? (EN ? 'Opens today at 16.00' : 'Vandaag open vanaf 16.00') : (EN ? 'Closed, open tomorrow from 16.00' : 'Gesloten, morgen open vanaf 16.00');
  $$('[data-openstatus-tekst]').forEach(function (el) { el.textContent = tekst; });
  $$('[data-openstatus] .stip').forEach(function (el) { el.classList.toggle('dicht', !open); });
  $$('[data-openstatus-kort]').forEach(function (el) { el.textContent = tekst; });
  $$('[data-tijden] [data-dagen]').forEach(function (r) {
    if (r.getAttribute('data-dagen').split(',').indexOf(String(nu.dag)) > -1) r.classList.add('vandaag');
  });

  /* menukaart: alleen de eerste categorie open (zonder JS staan ze allemaal open) */
  var groepen = $$('[data-kaart] details.kaart-groep');
  groepen.forEach(function (g, i) { if (i > 0) g.removeAttribute('open'); });
  $$('.kaartnav a').forEach(function (a) {
    a.addEventListener('click', function () {
      var doel = document.getElementById(a.getAttribute('href').slice(1));
      if (doel && doel.tagName === 'DETAILS') doel.setAttribute('open', '');
    });
  });
  if (location.hash) { var h = document.getElementById(location.hash.slice(1)); if (h && h.tagName === 'DETAILS') h.setAttribute('open', ''); }

  /* mobiele actiebalk na de hero */
  var balk = $('[data-actiebalk]');
  if (balk) {
    var toon = function () { balk.classList.toggle('zichtbaar', window.scrollY > window.innerHeight * 0.6); };
    window.addEventListener('scroll', toon, { passive: true }); toon();
  }

  /* carrouselpijlen */
  $$('[data-carrousel-volgende], [data-carrousel-vorige]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sectie = b.closest('section'); var rij = sectie && $('[data-carrousel]', sectie);
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b.hasAttribute('data-carrousel-volgende') ? stap : -stap, behavior: 'smooth' });
    });
  });

  /* contactformulier */
  var form = $('[data-contactformulier]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fout = $('[data-contact-fout]');
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (!data.naam || !data.telefoon || !data.bericht) { fout.textContent = 'Vul je naam, telefoonnummer en bericht in.'; return; }
      if (data.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) { fout.textContent = 'Dit e-mailadres klopt nog niet helemaal.'; return; }
      fout.textContent = '';
      var btn = $('button[type=submit]', form); btn.disabled = true;
      fetch(window.VH_API + 'aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.fout || 'fout');
          form.hidden = true; $('[data-contact-klaar]').hidden = false;
        })
        .catch(function () { fout.textContent = 'Versturen lukte niet. Probeer het opnieuw of mail naar info@villahabesha.nl.'; btn.disabled = false; });
    });
  }
})();
