/* Weber Tuinrenovatie: site-eigen interactie. Fail-open: zonder JS staat alles er en werken alle links. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu sluiten met de eigen sluitknop ---------- */
  var sluitMenu = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* ---------- hero: dia-knoppen en plaatslabel ----------
     motion.js wisselt de dia's elke 5 s; hier de handmatige keuze en het label. */
  var hero = document.querySelector('[data-hero]');
  var dias = hero ? [].slice.call(hero.querySelectorAll('[data-hero-dia]')) : [];
  var knoppen = [].slice.call(document.querySelectorAll('[data-dia]'));
  var plaats = document.querySelector('[data-hero-plaats]');
  var plaatsen = ['Waalwijk', 'Den Bosch', 'Waalwijk', 'Den Dungen'];
  function syncLabel() {
    var i = dias.findIndex(function (d) { return d.classList.contains('aan'); });
    if (i < 0) return;
    knoppen.forEach(function (k, j) { k.setAttribute('aria-current', String(j === i)); });
    if (plaats) plaats.textContent = plaatsen[i] || '';
  }
  if (dias.length) {
    new MutationObserver(syncLabel).observe(hero.querySelector('.hero-dias'), { attributes: true, subtree: true, attributeFilter: ['class'] });
    knoppen.forEach(function (k) {
      k.addEventListener('click', function () {
        var i = parseInt(k.dataset.dia, 10);
        dias.forEach(function (d, j) { d.classList.toggle('aan', j === i); });
      });
    });
    syncLabel();
  }

  /* ---------- RTL 4-film: teaser-loop, op klik het volledige item ---------- */
  var film = document.querySelector('[data-film]');
  if (film) {
    var teaser = film.querySelector('[data-teaser]');
    var volledig = film.querySelector('[data-volledig]');
    var afspelen = film.querySelector('[data-afspelen]');
    if (kalm && teaser) { teaser.removeAttribute('autoplay'); teaser.pause(); }
    afspelen.addEventListener('click', function () {
      teaser.pause(); teaser.hidden = true; afspelen.hidden = true;
      volledig.hidden = false; volledig.muted = false;
      var p = volledig.play(); if (p && p.catch) p.catch(function () {});
    });
  }

  /* ---------- WhatsApp-kaartje ---------- */
  var waKnop = document.querySelector('[data-wa-knop]');
  var waKaart = document.getElementById('wa-kaart');
  if (waKnop && waKaart) {
    var zet = function (open) { waKaart.hidden = !open; waKnop.setAttribute('aria-expanded', String(open)); };
    waKnop.addEventListener('click', function () { zet(waKaart.hidden); });
    document.querySelector('[data-wa-sluit]').addEventListener('click', function () { zet(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) zet(false); });
  }
  /* op mobiel verschijnt de widget pas na de hero (zelfde moment als de actiebalk) */
  if (hero) {
    var naHero = function () { document.documentElement.classList.toggle('na-hero', hero.getBoundingClientRect().bottom < 0); };
    window.addEventListener('scroll', naHero, { passive: true }); naHero();
  }

  /* ---------- offerteformulier: bericht opbouwen, WhatsApp of mail openen ---------- */
  var form = document.querySelector('[data-offerte]');
  if (form) {
    var via = 'wa';
    form.querySelectorAll('[data-via]').forEach(function (b) { b.addEventListener('click', function () { via = b.dataset.via; }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (form.elements[n].value || '').trim(); };
      var fouten = [];
      if (!v('naam')) fouten.push('naam');
      if (!v('telefoon')) fouten.push('telefoon');
      form.querySelectorAll('input').forEach(function (i) { i.style.borderColor = ''; });
      if (fouten.length) { fouten.forEach(function (n) { form.elements[n].style.borderColor = '#b3261e'; }); form.elements[fouten[0]].focus(); return; }
      var tekst = 'Hallo Martin, ik wil graag een offerte of advies.\n\nNaam: ' + v('naam') + '\nTelefoon: ' + v('telefoon') + (v('plaats') ? '\nWoonplaats: ' + v('plaats') : '') + (v('bericht') ? '\n\n' + v('bericht') : '');
      if (via === 'mail') {
        window.location.href = 'mailto:info@webertuinrenovatie.nl?subject=' + encodeURIComponent('Offerteaanvraag via de website') + '&body=' + encodeURIComponent(tekst);
      } else {
        window.open('https://wa.me/31648379670?text=' + encodeURIComponent(tekst), '_blank', 'noopener');
      }
      form.querySelector('[data-bevestiging]').hidden = false;
    });
  }

  /* ---------- knoppen naar pagina's die in het volledige ontwerp komen ---------- */
  var tip = document.querySelector('[data-komt-tip]');
  var tipTimer;
  document.querySelectorAll('[data-komt]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (!tip) return;
      tip.textContent = 'De pagina "' + a.dataset.komt + '" komt in het volledige ontwerp. Dit is de homepage-preview.';
      tip.classList.add('aan');
      clearTimeout(tipTimer);
      tipTimer = setTimeout(function () { tip.classList.remove('aan'); }, 3200);
    });
  });
})();
