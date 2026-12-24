/* Fornace: zaakgegevens, live openstatus, contactformulier.
   Motion zit in motion.js. */
(function () {
  'use strict';

  /* Openingstijden (voorbeeldzaak): wo t/m zo 17:00-22:00, ma en di dicht */
  function uren(dag) { return dag === 0 || dag >= 3 ? { van: 17, tot: 22 } : null; }

  window.ZAAK = { naam: 'Fornace', sleutel: 'fornace', uren: uren };

  /* ---------- live openstatus ---------- */
  function hhmm(u) { var h = Math.floor(u), m = Math.round((u - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
  function status() {
    var nu = new Date();
    var t = nu.getHours() + nu.getMinutes() / 60;
    var u = uren(nu.getDay());
    if (u && t >= u.van && t < u.tot) return { open: true, tekst: 'Nu open tot ' + hhmm(u.tot) };
    if (u && t < u.van) return { open: false, tekst: 'Vandaag open vanaf ' + hhmm(u.van) };
    for (var d = 1; d < 8; d++) {
      var v = uren((nu.getDay() + d) % 7);
      if (v) return { open: false, tekst: 'Nu dicht, ' + (d === 1 ? 'morgen' : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][(nu.getDay() + d) % 7]) + ' open vanaf ' + hhmm(v.van) };
    }
    return { open: false, tekst: 'Nu dicht' };
  }
  function toonStatus() {
    var s = status();
    document.querySelectorAll('[data-openstatus]').forEach(function (el) {
      var t = el.querySelector('[data-openstatus-tekst]') || el;
      t.textContent = s.tekst;
      el.classList.toggle('dicht', !s.open);
    });
  }
  toonStatus();
  setInterval(toonStatus, 60000);
  var vandaag = document.querySelector('[data-dag="' + new Date().getDay() + '"]');
  if (vandaag) vandaag.classList.add('vandaag');

  /* ---------- hero-video: laadt pas na de poster, niet bij databesparen of minder beweging ---------- */
  var video = document.querySelector('[data-hero-video]');
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var zuinig = navigator.connection && navigator.connection.saveData;
  if (video && !kalm && !zuinig) {
    var bron = window.matchMedia('(max-width: 640px)').matches && video.getAttribute('data-src-mobiel') ? video.getAttribute('data-src-mobiel') : video.getAttribute('data-src');
    var start = function () {
      video.src = bron;
      video.addEventListener('playing', function () { video.classList.add('speelt'); }, { once: true });
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
  }

  /* ---------- zwevende reserveerknop pas na de hero (mobiel, zie CSS) ---------- */
  var heroEl = document.querySelector('.hero');
  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { document.documentElement.classList.toggle('voorbij-hero', !e[0].isIntersecting); }).observe(heroEl);
  } else document.documentElement.classList.add('voorbij-hero');

  /* ---------- mobiel menu: ook de sluitknop in het menu ---------- */
  var menu = document.querySelector('[data-menu]');
  var knop = document.querySelector('[data-menuknop]');
  document.querySelectorAll('[data-menu-sluit]').forEach(function (s) {
    s.addEventListener('click', function () {
      if (!menu) return;
      menu.classList.remove('open');
      if (knop) { knop.setAttribute('aria-expanded', 'false'); knop.focus(); }
      document.documentElement.style.overflow = '';
    });
  });

  /* ---------- contactformulier ---------- */
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fout = form.querySelector('[data-contact-fout]');
      fout.hidden = true;
      var naam = form.naam.value.trim(), bericht = form.bericht.value.trim();
      if (!naam || !bericht) { fout.textContent = 'Vul je naam en je bericht in, dan komen we bij je terug.'; fout.hidden = false; return; }
      var b = form.querySelector('button[type="submit"]');
      b.disabled = true;
      try {
        var r = await fetch('api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ naam: naam, telefoon: form.telefoon.value.trim(), email: form.email.value.trim(), bericht: bericht }) });
        var j = await r.json();
        if (!j.ok) throw new Error(j.fout || r.status);
        form.innerHTML = '<p class="form-ok" role="status">Dank je ' + naam.split(' ')[0].replace(/[<>&]/g, '') + ', je aanvraag is binnen. We bellen of mailen je persoonlijk terug.</p>';
      } catch (err) {
        fout.textContent = 'Versturen lukte niet (' + err.message + '). Probeer het zo nog eens.';
        fout.hidden = false;
        b.disabled = false;
      }
    });
  }
})();

/* Menukaart: op mobiel alleen de eerste groep open (fail-open: in de HTML staan ze allemaal open) */
(function () {
  if (!window.matchMedia('(max-width: 640px)').matches) return;
  document.querySelectorAll('.kaart-groep').forEach(function (d, i) { if (i > 0) d.removeAttribute('open'); });
})();
