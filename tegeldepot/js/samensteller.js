/* Badkamersamensteller (demo): stijl kiezen, per stap een product, combinatiecheck,
   tegelcalculator met stalen, totaal en "alles in de winkelwagen". Draait volledig in de browser. */
(function () {
  'use strict';
  var C = window.TD_CATALOGUS || [];
  var STIJLEN = window.TD_STIJLEN || {};
  var byKey = {};
  C.forEach(function (p) { byKey[p.key] = p; });

  var STAPPEN = [
    { id: 'toilet', titel: 'Toilet', uitleg: 'Reservoir, bedieningsplaat en wandcloset. Wij checken of ze bij elkaar passen.', delen: ['reservoir', 'plaat', 'closet'] },
    { id: 'douche', titel: 'Douche', uitleg: 'Inloopdouche met nano-coating, in alle maten.', delen: ['douche'] },
    { id: 'meubel', titel: 'Badkamermeubel', uitleg: 'Meubel met wastafel, 60 tot 120 cm.', delen: ['meubel'] },
    { id: 'kraan', titel: 'Wastafelkraan', uitleg: 'Kies de afwerking die bij je stijl past.', delen: ['kraan'] },
    { id: 'spiegel', titel: 'Spiegel', uitleg: 'Met LED-verlichting, rond of rechthoekig.', delen: ['spiegel'] },
    { id: 'bad', titel: 'Bad', uitleg: 'Optioneel. Inbouw of vrijstaand.', delen: ['bad'], optioneel: true },
    { id: 'radiator', titel: 'Radiator', uitleg: 'Design of elektrisch.', delen: ['radiator'], optioneel: true },
    { id: 'vloertegel', titel: 'Vloertegels', uitleg: 'Vul je maten in, wij rekenen de dozen uit.', delen: ['vloertegel'], calculator: true },
    { id: 'wandtegel', titel: 'Wandtegels', uitleg: 'Optioneel. Voor een accentwand of de douchehoek.', delen: ['wandtegel'], optioneel: true, calculator: true }
  ];
  var LABEL = { reservoir: 'Inbouwreservoir', plaat: 'Bedieningsplaat', closet: 'Wandcloset', douche: 'Douchewand', meubel: 'Badkamermeubel', kraan: 'Wastafelkraan', spiegel: 'Spiegel', bad: 'Bad', radiator: 'Radiator', vloertegel: 'Vloertegel', wandtegel: 'Wandtegel' };

  var root = document.querySelector('[data-samensteller]');
  if (!root) return;
  var stijlRaster = root.querySelector('[data-stijlen]');
  var stappenEl = root.querySelector('[data-stappen]');
  var overzicht = root.querySelector('[data-overzicht]');
  var totaalEl = root.querySelector('[data-totaal]');
  var stalenEl = root.querySelector('[data-stalen]');
  var waarschuwing = root.querySelector('[data-waarschuwing]');

  var keuze = {};
  var maten = { vloertegel: { l: 3, b: 2.4 }, wandtegel: { l: 2.4, b: 2.2 } };
  var stalen = {};
  var stijl = null;

  function euro(n) { return '€ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function dozen(p, m) { var opp = m.l * m.b * 1.1; return Math.ceil(opp / p.doos); }
  function prijsVan(p, deel) {
    if (!p) return 0;
    if (p.eenheid === 'm2') return dozen(p, maten[deel]) * p.doos * p.prijs;
    if (p.eenheid === 'doos') return dozen(p, maten[deel]) * p.prijs;
    return p.prijs;
  }
  function badge(p) {
    if (!p.showroom) return '';
    return '<span class="showroom-label"><svg aria-hidden="true"><use href="#i-pin"/></svg>Te zien in ' + p.showroom.map(function (s) { return s.charAt(0).toUpperCase() + s.slice(1); }).join(' en ') + '</span>';
  }
  function leverTekst(p) {
    if (p.lever === 'morgen') return 'Vóór 15.00 besteld, morgen in huis';
    return 'Levertijd ' + p.lever;
  }

  function kiesStijl(id) {
    stijl = id;
    var s = STIJLEN[id];
    Object.keys(s.keuze).forEach(function (deel) { keuze[deel] = s.keuze[deel]; });
    stijlRaster.querySelectorAll('[data-stijl]').forEach(function (k) { k.classList.toggle('actief', k.getAttribute('data-stijl') === id); k.setAttribute('aria-pressed', String(k.getAttribute('data-stijl') === id)); });
    renderStappen();
    renderOverzicht();
    var doel = document.getElementById('stappen');
    if (doel && window.scrollY < doel.offsetTop - 200) doel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderStijlen() {
    stijlRaster.innerHTML = Object.keys(STIJLEN).map(function (id) {
      var s = STIJLEN[id];
      return '<button type="button" class="stijlkeuze" data-stijl="' + id + '" aria-pressed="false"><img src="' + s.beeld + '" alt="" width="600" height="600" loading="lazy"><span class="inhoud"><b>' + s.naam + '</b><span>' + s.tekst + '</span></span><span class="vink" aria-hidden="true"><svg><use href="#i-check"/></svg></span></button>';
    }).join('');
    stijlRaster.addEventListener('click', function (e) {
      var k = e.target.closest('[data-stijl]');
      if (k) kiesStijl(k.getAttribute('data-stijl'));
    });
  }

  function productKaart(p, deel) {
    var actief = keuze[deel] === p.key;
    var prijs = p.eenheid ? euro(p.prijs) + (p.eenheid === 'm2' ? ' per m²' : ' per doos') : euro(p.prijs);
    return '<button type="button" class="keuze' + (actief ? ' actief' : '') + '" data-deel="' + deel + '" data-key="' + p.key + '" aria-pressed="' + actief + '">' +
      '<span class="beeld"><img src="assets/img/producten/' + p.key + '.webp" alt="" width="380" height="380" loading="lazy"><span class="merk">' + p.merk + '</span></span>' +
      '<span class="tekst"><span class="naam">' + p.naam + '</span><span class="prijs"><b>' + prijs + '</b>' + (p.adviesprijs ? '<s>' + euro(p.adviesprijs) + '</s>' : '') + '</span>' + badge(p) + '<span class="lever"><svg aria-hidden="true"><use href="#i-check"/></svg>' + leverTekst(p) + '</span></span>' +
      '<span class="vink" aria-hidden="true"><svg><use href="#i-check"/></svg></span></button>';
  }

  function calculatorHtml(deel) {
    var m = maten[deel];
    var p = byKey[keuze[deel]];
    var uit = '';
    if (p) {
      var n = dozen(p, m);
      uit = '<p class="uitkomst"><b>' + n + ' dozen</b> (' + (m.l * m.b).toFixed(1).replace('.', ',') + ' m² plus 10% snijverlies, ' + p.doos + ' m² per doos) · <b>' + euro(prijsVan(p, deel)) + '</b></p>';
    }
    return '<div class="calculator" data-calculator="' + deel + '"><p class="eyebrow">Tegelcalculator</p><div class="velden"><label>Lengte (m)<input type="number" step="0.1" min="0.5" max="30" value="' + m.l + '" data-maat="l"></label><label>Breedte (m)<input type="number" step="0.1" min="0.5" max="30" value="' + m.b + '" data-maat="b"></label></div>' + uit + '</div>';
  }

  function renderStappen() {
    stappenEl.innerHTML = STAPPEN.map(function (st, i) {
      var html = '<section class="stap" id="stap-' + st.id + '" aria-label="' + st.titel + '"><header class="stap-kop"><span class="nr">' + (i + 1) + '</span><div><h3>' + st.titel + (st.optioneel ? ' <small>optioneel</small>' : '') + '</h3><p>' + st.uitleg + '</p></div>' + (st.optioneel ? '<button type="button" class="tekstlink" data-overslaan="' + st.id + '">' + (st.delen.some(function (d) { return keuze[d]; }) ? 'Overslaan' : 'Toevoegen') + '</button>' : '') + '</header>';
      st.delen.forEach(function (deel) {
        var lijst = C.filter(function (p) { return p.cat === deel; });
        if (st.delen.length > 1) html += '<p class="deel-kop">' + LABEL[deel] + '</p>';
        html += '<div class="keuze-raster">' + lijst.map(function (p) { return productKaart(p, deel); }).join('') + '</div>';
        if (deel === 'plaat') html += '<div class="combi" data-combi></div>';
        if (st.calculator && keuze[deel]) html += calculatorHtml(deel);
        if (st.calculator) html += stalenHtml(deel);
      });
      return html + '</section>';
    }).join('');
    combinatieCheck();
  }

  function stalenHtml(deel) {
    var lijst = C.filter(function (p) { return p.cat === deel; });
    return '<div class="stalen"><p class="eyebrow">Gratis stalen</p><p>Twijfel je? Kies maximaal 3 stalen, wij sturen ze gratis mee. Zie je ze in het echt, dan bestel je met zekerheid.</p><div class="stalen-lijst">' + lijst.map(function (p) {
      return '<label class="staal' + (stalen[p.key] ? ' actief' : '') + '"><input type="checkbox" data-staal="' + p.key + '"' + (stalen[p.key] ? ' checked' : '') + '><img src="assets/img/producten/' + p.key + '.webp" alt="" width="380" height="380" loading="lazy"><span>' + p.merk + ' ' + p.naam.replace(/^(Vloertegel|Wandtegel) /, '').slice(0, 34) + '</span></label>';
    }).join('') + '</div></div>';
  }

  function combinatieCheck() {
    var box = stappenEl.querySelector('[data-combi]');
    if (!box) return;
    var r = byKey[keuze.reservoir], p = byKey[keuze.plaat];
    if (!r || !p) { box.innerHTML = ''; return; }
    if (r.systeem === p.systeem) {
      box.innerHTML = '<p class="combi-ok"><svg aria-hidden="true"><use href="#i-check"/></svg>Past bij elkaar: ' + p.naam.split(' Bedieningsplaat')[0].replace('Bedieningsplaat ', '') + ' hoort bij het ' + r.systeem.charAt(0).toUpperCase() + r.systeem.slice(1) + '-systeem van je reservoir.</p>';
    } else {
      var goed = C.filter(function (x) { return x.cat === 'plaat' && x.systeem === r.systeem; })[0];
      box.innerHTML = '<p class="combi-fout"><svg aria-hidden="true"><use href="#i-sluit"/></svg>Let op: deze plaat past niet op je reservoir (' + p.systeem.charAt(0).toUpperCase() + p.systeem.slice(1) + ' op ' + r.systeem.charAt(0).toUpperCase() + r.systeem.slice(1) + ').' + (goed ? ' <button type="button" class="tekstlink" data-fix="' + goed.key + '">Kies ' + goed.naam.split(' Bedieningsplaat')[0] + '</button>' : '') + '</p>';
    }
  }

  function renderOverzicht() {
    var regels = [];
    var totaal = 0;
    var delen = ['reservoir', 'plaat', 'closet', 'douche', 'meubel', 'kraan', 'spiegel', 'bad', 'radiator', 'vloertegel', 'wandtegel'];
    delen.forEach(function (deel) {
      var p = byKey[keuze[deel]];
      if (!p) return;
      var prijs = prijsVan(p, deel);
      totaal += prijs;
      var extra = p.eenheid ? ' · ' + dozen(p, maten[deel]) + ' dozen' : '';
      regels.push('<li><img src="assets/img/producten/' + p.key + '.webp" alt="" width="380" height="380" loading="lazy"><span><b>' + LABEL[deel] + '</b>' + p.naam.slice(0, 48) + extra + '</span><span class="bedrag">' + euro(prijs) + '</span></li>');
    });
    overzicht.innerHTML = regels.length ? regels.join('') : '<li class="leeg">Kies eerst een stijl, dan vullen we de badkamer voor je in.</li>';
    totaalEl.textContent = euro(totaal);
    var n = Object.keys(stalen).filter(function (k) { return stalen[k]; }).length;
    stalenEl.textContent = n ? n + ' gratis ' + (n === 1 ? 'staal gaat' : 'stalen gaan') + ' mee' : 'Nog geen stalen gekozen';
    var fout = byKey[keuze.reservoir] && byKey[keuze.plaat] && byKey[keuze.reservoir].systeem !== byKey[keuze.plaat].systeem;
    waarschuwing.hidden = !fout;
    var teller = document.querySelector('[data-aantal]');
    if (teller) teller.textContent = regels.length;
  }

  stappenEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-key]');
    if (k) {
      var deel = k.getAttribute('data-deel'), key = k.getAttribute('data-key');
      keuze[deel] = keuze[deel] === key && STAPPEN.some(function (s) { return s.optioneel && s.delen.indexOf(deel) >= 0; }) ? null : key;
      renderStappen(); renderOverzicht(); return;
    }
    var fix = e.target.closest('[data-fix]');
    if (fix) { keuze.plaat = fix.getAttribute('data-fix'); renderStappen(); renderOverzicht(); return; }
    var over = e.target.closest('[data-overslaan]');
    if (over) {
      var st = STAPPEN.filter(function (s) { return s.id === over.getAttribute('data-overslaan'); })[0];
      var heeft = st.delen.some(function (d) { return keuze[d]; });
      st.delen.forEach(function (d) { keuze[d] = heeft ? null : (C.filter(function (p) { return p.cat === d; })[0] || {}).key; });
      renderStappen(); renderOverzicht();
    }
  });
  stappenEl.addEventListener('input', function (e) {
    var inp = e.target.closest('[data-maat]');
    if (inp) {
      var deel = inp.closest('[data-calculator]').getAttribute('data-calculator');
      var v = parseFloat(inp.value);
      if (v > 0) maten[deel][inp.getAttribute('data-maat')] = v;
      var box = inp.closest('[data-calculator]');
      var uit = box.querySelector('.uitkomst');
      var p = byKey[keuze[deel]];
      if (p && uit) { var m = maten[deel]; uit.innerHTML = '<b>' + dozen(p, m) + ' dozen</b> (' + (m.l * m.b).toFixed(1).replace('.', ',') + ' m² plus 10% snijverlies, ' + p.doos + ' m² per doos) · <b>' + euro(prijsVan(p, deel)) + '</b>'; }
      renderOverzicht();
    }
  });
  stappenEl.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-staal]');
    if (!cb) return;
    var n = Object.keys(stalen).filter(function (k) { return stalen[k]; }).length;
    if (cb.checked && n >= 3) { cb.checked = false; return; }
    stalen[cb.getAttribute('data-staal')] = cb.checked;
    cb.closest('.staal').classList.toggle('actief', cb.checked);
    renderOverzicht();
  });

  /* alles in de winkelwagen: demo-bevestiging */
  var bestel = root.querySelector('[data-bestel]');
  var klaar = root.querySelector('[data-klaar]');
  if (bestel && klaar) {
    bestel.addEventListener('click', function () {
      var n = overzicht.querySelectorAll('li:not(.leeg)').length;
      if (!n) { kiesStijl('warm'); return; }
      klaar.querySelector('[data-klaar-aantal]').textContent = n;
      klaar.querySelector('[data-klaar-totaal]').textContent = totaalEl.textContent;
      klaar.showModal();
    });
  }

  renderStijlen();
  renderStappen();
  renderOverzicht();
  var vooraf = (location.search.match(/[?&]stijl=([a-z]+)/) || [])[1];
  if (vooraf && STIJLEN[vooraf]) kiesStijl(vooraf);
})();
