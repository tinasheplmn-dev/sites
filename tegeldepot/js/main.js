/* main.js: site-eigen gedrag voor Tegeldepot. motion.js doet reveals, hero,
   stagger, kantel, scrollbalk, menu-knop, tellers en de actiebalk. */
(function () {
  'use strict';

  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mozaïek-opening van de hero ----------
     Veertig tegels in de logo-kleuren die de foto vrijgeven. Alleen met JS,
     alleen zonder reduced motion, en na afloop verdwijnt het raster. */
  var hero = document.querySelector('.hero');
  var mozaiek = document.querySelector('.mozaiek');
  if (hero && mozaiek && !kalm && !/[?&]foto=1/.test(location.search)) {
    var aantal = 40;
    var volgorde = [];
    for (var i = 0; i < aantal; i++) volgorde.push(i);
    /* van linksboven naar rechtsonder, met een beetje toeval per tegel */
    var frag = document.createDocumentFragment();
    for (var k = 0; k < aantal; k++) {
      var kol = k % 8, rij = Math.floor(k / 8);
      var tegel = document.createElement('i');
      tegel.style.setProperty('--i', (kol + rij * 1.4 + Math.random() * 2.2).toFixed(2));
      frag.appendChild(tegel);
    }
    mozaiek.appendChild(frag);
    setTimeout(function () { hero.classList.add('klaar'); mozaiek.innerHTML = ''; }, 1900);
  } else if (hero) {
    hero.classList.add('klaar');
  }

  /* ---------- Mobiel menu: sluitknop ---------- */
  var menu = document.querySelector('[data-menu]');
  var menuknop = document.querySelector('[data-menuknop]');
  var sluitknop = menu && menu.querySelector('.sluit');
  if (sluitknop && menuknop) {
    sluitknop.addEventListener('click', function () { menuknop.click(); });
  }

  /* ---------- Openstatus showrooms ----------
     Openingstijden van tegeldepot.nl/showrooms (1 dec 2026).
     Fail-open: zonder JS staat de vaste tekst er. */
  var tijden = {
    zeewolde: { naam: 'Zeewolde', 1: [9, 18], 2: [9, 21], 3: [9, 18], 4: [9, 21], 5: [9, 18], 6: [10, 17], 0: null },
    meppel:   { naam: 'Meppel',   1: [9, 17.5], 2: [9, 17.5], 3: [9, 17.5], 4: [9, 17.5], 5: [9, 20.5], 6: [10, 17], 0: null }
  };
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function uurTekst(u) {
    var h = Math.floor(u), m = Math.round((u - h) * 60);
    return (h < 10 ? '0' : '') + h + '.' + (m < 10 ? '0' : '') + m;
  }
  function status(sleutel) {
    var t = tijden[sleutel];
    var nu = new Date();
    var dag = nu.getDay();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var vandaag = t[dag];
    if (vandaag && uur >= vandaag[0] && uur < vandaag[1]) {
      return { open: true, tekst: t.naam + ' nu open tot ' + uurTekst(vandaag[1]) + ' uur' };
    }
    if (vandaag && uur < vandaag[0]) {
      return { open: false, tekst: t.naam + ' vandaag open vanaf ' + uurTekst(vandaag[0]) };
    }
    for (var d = 1; d <= 7; d++) {
      var volgende = (dag + d) % 7;
      if (t[volgende]) {
        var wanneer = d === 1 ? 'morgen' : dagen[volgende];
        return { open: false, tekst: t.naam + ' ' + wanneer + ' open vanaf ' + uurTekst(t[volgende][0]) };
      }
    }
    return null;
  }
  document.querySelectorAll('[data-openstatus]').forEach(function (chip) {
    var s = status(chip.getAttribute('data-openstatus'));
    if (!s) return;
    var stip = chip.querySelector('.stip');
    var tekst = chip.querySelector('.tekst');
    if (stip) stip.classList.toggle('dicht', !s.open);
    if (tekst) tekst.textContent = 'Showroom ' + s.tekst;
  });
  document.querySelectorAll('[data-showroom]').forEach(function (kaart) {
    var sleutel = kaart.getAttribute('data-showroom');
    var s = status(sleutel);
    if (!s) return;
    var stip = kaart.querySelector('.status .stip');
    var tekst = kaart.querySelector('.status .tekst');
    if (stip) stip.classList.toggle('dicht', !s.open);
    if (tekst) tekst.textContent = s.tekst.replace(tijden[sleutel].naam + ' ', '').replace(/^./, function (c) { return c.toUpperCase(); });
    var rij = kaart.querySelector('tr[data-dag="' + new Date().getDay() + '"]');
    if (rij) rij.classList.add('nu');
  });

  /* ---------- Carrouselpijlen ---------- */
  document.querySelectorAll('[data-carrousel-pijlen]').forEach(function (pijlen) {
    var doel = document.getElementById('carrousel-' + pijlen.getAttribute('data-carrousel-pijlen'));
    if (!doel) return;
    var knoppen = pijlen.querySelectorAll('button');
    function stap(richting) {
      var kind = doel.firstElementChild;
      var breedte = kind ? kind.getBoundingClientRect().width + 16 : doel.clientWidth * .8;
      doel.scrollBy({ left: richting * breedte, behavior: kalm ? 'auto' : 'smooth' });
    }
    knoppen[0].addEventListener('click', function () { stap(-1); });
    knoppen[1].addEventListener('click', function () { stap(1); });
  });

  /* ---------- Nieuwsbrief (pitch: alleen bevestiging) ---------- */
  document.querySelectorAll('[data-nieuwsbrief]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bedankt = form.parentElement.querySelector('.bedankt');
      form.hidden = true;
      var klein = form.parentElement.querySelector('.klein');
      if (klein) klein.hidden = true;
      if (bedankt) bedankt.hidden = false;
    });
  });

  /* ---------- Chat met Tessa: open de bestaande widget ----------
     De widget van youshouldask.ai tekent zijn eigen knop. We klikken die
     aan; staat hij er (nog) niet, dan valt de link terug op WhatsApp. */
  document.querySelectorAll('[data-chat-open]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var widgetknop = document.querySelector('[class*="ysa"] button, [id*="ysa"] button, [class*="chat-widget"] button, #robin_tab_container, [class*="robin"] [role="button"]');
      if (widgetknop) { e.preventDefault(); widgetknop.click(); return; }
      e.preventDefault();
      window.open('https://wa.me/31850872063?text=Hallo%20Tegeldepot%2C%20ik%20heb%20een%20vraag', '_blank', 'noopener');
    });
  });

  /* ---------- Zoekveld: in de pitch springt hij naar het assortiment ---------- */
  var zoek = document.querySelector('.zoek');
  if (zoek) {
    zoek.addEventListener('submit', function (e) {
      e.preventDefault();
      var doel = document.getElementById('assortiment');
      if (doel) doel.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'start' });
    });
  }
})();
