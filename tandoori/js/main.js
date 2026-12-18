/* Tandoori: site-eigen laag bovenop motion.js.
   - live openstatus in de topregel (fail-open: zonder JavaScript blijft
     de vaste openingstijdenregel staan)
   - mobiel menu
   - footer-kolommen: op mobiel dichtgeklapt
   - de smaakband op de homepage: kies je pittigheid, de gerechten wisselen mee */
(function () {
  'use strict';

  var EN = document.documentElement.lang === 'en';

  /* ---------- live openstatus: elke dag 17.00-23.00 ---------- */
  (function () {
    var els = document.querySelectorAll('[data-open-status]');
    if (!els.length) return;
    var nu = new Date();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var tekst, open;
    if (uur >= 17 && uur < 23) {
      open = true;
      tekst = EN ? 'Open now, until 23.00' : 'Nu geopend, tot 23.00 uur';
    } else if (uur < 17) {
      open = false;
      tekst = EN ? 'Open tonight from 17.00' : 'Vanavond geopend vanaf 17.00 uur';
    } else {
      open = false;
      tekst = EN ? 'Closed now, open again tomorrow from 17.00' : 'Nu gesloten, morgen vanaf 17.00 uur weer open';
    }
    els.forEach(function (el) {
      el.innerHTML = '<span class="stip" style="background:' + (open ? '#2e7d3c' : '#b3512f') + '"></span> ' + tekst;
    });
  })();

  /* ---------- mobiel menu ---------- */
  (function () {
    var knop = document.querySelector('[data-menu-knop]');
    var menu = document.getElementById('mobiel-menu');
    if (!knop || !menu) return;
    function zet(open) {
      menu.classList.toggle('open', open);
      knop.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    }
    knop.addEventListener('click', function () { zet(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('[data-menu-sluit]') || e.target.closest('a')) zet(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) zet(false);
    });
  })();

  /* ---------- footer-kolommen: open in de HTML, op mobiel dicht ---------- */
  (function () {
    var mq = window.matchMedia('(max-width: 640px)');
    function zetVouw() {
      document.querySelectorAll('footer .voet-vouw').forEach(function (d) { d.open = !mq.matches; });
    }
    zetVouw();
    if (mq.addEventListener) mq.addEventListener('change', zetVouw);
  })();

  /* ---------- de reserveer-zwever wacht tot de hero uit beeld is ---------- */
  (function () {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    function toets() {
      var onder = hero.getBoundingClientRect().bottom;
      document.body.classList.toggle('hero-in-beeld', onder > 120);
    }
    toets();
    window.addEventListener('scroll', toets, { passive: true });
  })();

  /* ---------- de smaakband: kies je pittigheid ---------- */
  (function () {
    var band = document.querySelector('[data-smaakband]');
    if (!band) return;
    /* alle gerechten en prijzen letterlijk van de eigen kaart */
    function g(naam, prijs, nl, en, nr) {
      return { naam: naam, prijs: prijs, oms: EN ? en : nl, bron: EN ? 'no. ' + nr + ' on the menu' : 'nr. ' + nr + ' op de kaart' };
    }
    var SETS = {
      romig: { gerechten: [
        g('Chicken Korma', '19,00', 'Zacht gekruid met amandelen en rozijnen in roomsaus.', 'Mildly spiced with almonds and raisins in a cream sauce.', 20),
        g('Chicken Tikka Masala/Butter', '20,50', "Chef's speciale zacht gekruide saus met amandelen en rozijnen.", "The chef's special mildly spiced sauce with almonds and raisins.", 28),
        g('King Prawn Korma', '24,95', 'Grote garnalen in room, kokos, cashewnoten en ananas.', 'King prawns in cream, coconut, cashews and pineapple.', 49)
      ] },
      fruitig: { gerechten: [
        g('Chicken Kashmiri', '19,50', 'Zacht gekruid met mango, ananas en amandelen in roomsaus.', 'Mildly spiced with mango, pineapple and almonds in a cream sauce.', 21),
        g('Chicken Dhansak', '19,00', 'Zoet-zure kerriesaus met citroensap, linzen en tomaten.', 'Sweet and sour curry sauce with lemon juice, lentils and tomatoes.', 25),
        g('Lamb Shahi Korma', '23,45', 'Zacht gekruid lamsvlees met roomkokos en ananas.', 'Mildly spiced lamb with coconut cream and pineapple.', 37)
      ] },
      gekruid: { gerechten: [
        g('Lamb Roghan Josh', '21,45', 'Kerriesaus met boter, uien, tomaten, gember, knoflook en koriander.', 'Curry sauce with butter, onions, tomatoes, ginger, garlic and coriander.', 34),
        g('Chicken Dopiaza', '19,00', 'Geroosterde uien en paprika, tomaten en koriander.', 'Roasted onions and bell pepper, tomatoes and coriander.', 24),
        g('Lamb Balti', '21,45', 'Lamsvlees met ui, paprika en baltisaus.', 'Lamb with onion, bell pepper and balti sauce.', 40)
      ] },
      vega: { gerechten: [
        g('Saag Paneer', '9,95', 'Spinazie met huisgemaakte kaas in milde Indiase kruiden.', 'Spinach with homemade cheese in mild Indian spices.', 66),
        g('Paneer Tika Masala/Butter', '12,50', "Huisgemaakte kaas in chef's speciale zacht gekruide saus.", "Homemade cheese in the chef's special mildly spiced sauce.", 73),
        g('Vegetable Biriany', '19,95', 'Pilau rijst met gebakken groenten, ananas en amandelen.', 'Pilau rice with fried vegetables, pineapple and almonds.', 63)
      ] },
      pittig: { gerechten: [
        g('Chicken Madras', '19,50', 'Redelijk of extra hete kipfilet in kruiden, jij kiest.', 'Fairly hot or extra hot spiced chicken fillet, your call.', 27),
        g('Lamb Tikka Jal Frezi', '22,45', 'Mild of heet, met tomaten, uien en groene pepers.', 'Mild or hot, with tomatoes, onions and green chillies.', 41),
        g('Chicken Chili Fry', '19,00', 'Kipfilet met uien en Indiase groene pepers.', 'Chicken fillet with onions and Indian green chillies.', 30)
      ] }
    };
    var raster = band.querySelector('[data-smaak-gerechten]');
    var nootEl = null;
    band.querySelectorAll('[data-smaak]').forEach(function (knop) {
      knop.addEventListener('click', function () {
        var set = SETS[knop.dataset.smaak];
        if (!set) return;
        band.querySelectorAll('[data-smaak]').forEach(function (k) { k.setAttribute('aria-pressed', String(k === knop)); });
        raster.querySelectorAll('.smaak-kaart').forEach(function (kaart, i) {
          var g = set.gerechten[i];
          if (!g) return;
          kaart.classList.add('smaak-wissel');
          setTimeout(function () {
            kaart.querySelector('h3').textContent = g.naam;
            kaart.querySelector('.prijs').textContent = '€ ' + g.prijs;
            kaart.querySelector('p').textContent = g.oms;
            kaart.querySelector('.bron').textContent = g.bron;
            kaart.classList.remove('smaak-wissel');
          }, 160 + i * 60);
        });
        if (nootEl) nootEl.textContent = set.noot;
      });
    });
  })();
})();
