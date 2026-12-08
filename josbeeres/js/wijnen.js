/* Jos Beeres: de winkelpagina. Filtert en sorteert de catalogus (data/catalogus.json) in de browser.
   URL-parameters: soort, land, druif, prijs, bio, aanbieding, zoek, sorteer. */
(function () {
  'use strict';
  var prefix = document.body.dataset.prefix || '';
  var raster = document.querySelector('[data-raster]'); if (!raster) return;
  var telling = document.querySelector('[data-telling]'), meerKnop = document.querySelector('[data-meer]'), sorteer = document.querySelector('[data-sorteer]');
  var kop = document.querySelector('[data-winkel-kop]'), actief = document.querySelector('[data-actieve-filters]'), filtersVak = document.querySelector('[data-filters]');
  var zoeker = document.querySelector('[data-wijnzoeker]');
  var PER_PAGINA = 24, getoond = 0, lijst = [];
  var soortNaam = { rood: 'Rode wijn', wit: 'Witte wijn', rose: 'Rosé', mousserend: 'Champagne en mousserend', dessert: 'Dessertwijn en port', alcoholvrij: 'Alcoholvrije wijn', pakket: 'Wijnpakketten', cadeaubon: 'Cadeaubonnen', accessoire: 'Glaswerk en accessoires', overig: 'Overig' };
  var prijsklassen = [['tot8', 'Tot € 8', 0, 8], ['8-15', '€ 8 tot 15', 8, 15], ['15-25', '€ 15 tot 25', 15, 25], ['25-50', '€ 25 tot 50', 25, 50], ['50plus', 'Vanaf € 50', 50, 1e9]];
  var staat = { soort: [], land: [], druif: [], prijs: [], bio: false, aanbieding: false, zoek: '', sorteer: 'populair' };

  function leesUrl() {
    var u = new URL(location.href).searchParams;
    ['soort', 'land', 'druif', 'prijs'].forEach(function (k) { var v = u.get(k); staat[k] = v ? v.split(',').filter(Boolean) : []; });
    staat.bio = u.get('bio') === '1'; staat.aanbieding = u.get('aanbieding') === '1'; staat.zoek = (u.get('zoek') || '').trim(); staat.sorteer = u.get('sorteer') || 'populair';
  }
  function schrijfUrl() {
    var u = new URL(location.href); u.search = '';
    ['soort', 'land', 'druif', 'prijs'].forEach(function (k) { if (staat[k].length) u.searchParams.set(k, staat[k].join(',')); });
    if (staat.bio) u.searchParams.set('bio', '1'); if (staat.aanbieding) u.searchParams.set('aanbieding', '1'); if (staat.zoek) u.searchParams.set('zoek', staat.zoek); if (staat.sorteer !== 'populair') u.searchParams.set('sorteer', staat.sorteer);
    history.replaceState(null, '', u.toString());
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function druiven(p) { return String(p.d || '').split(/[,/]| en /).map(function (x) { return x.replace(/\d+%/g, '').trim(); }).filter(function (x) { return x.length > 2; }); }

  function filter(cat) {
    var z = norm(staat.zoek);
    return cat.filter(function (p) {
      if (staat.soort.length && staat.soort.indexOf(p.s) === -1) return false;
      if (staat.land.length && staat.land.indexOf(p.l) === -1) return false;
      if (staat.bio && !p.bio) return false;
      if (staat.aanbieding && !p.aanb) return false;
      if (staat.druif.length) { var ds = druiven(p).map(norm); if (!staat.druif.some(function (d) { return ds.some(function (x) { return x.indexOf(norm(d)) !== -1; }); })) return false; }
      if (staat.prijs.length) { if (!staat.prijs.some(function (k) { var kl = prijsklassen.find(function (x) { return x[0] === k; }); return kl && p.p >= kl[2] && p.p < kl[3]; })) return false; }
      if (z) { var hooi = norm([p.n, p.pr, p.l, p.r, p.d, p.ds, p.j].join(' ')); if (!z.split(/\s+/).every(function (w) { return hooi.indexOf(w) !== -1; })) return false; }
      return true;
    });
  }
  function score(p) { var m = /^([\d.,]+)\/10 \((\d+)\)/.exec(p.rt || ''); return m ? parseFloat(m[1].replace(',', '.')) * Math.min(5, +m[2]) : 0; }
  function sorteerLijst(l) {
    var s = staat.sorteer; var kopie = l.slice();
    if (s === 'prijs-op') kopie.sort(function (a, b) { return a.p - b.p; });
    else if (s === 'prijs-af') kopie.sort(function (a, b) { return b.p - a.p; });
    else if (s === 'naam') kopie.sort(function (a, b) { return a.n.localeCompare(b.n, 'nl'); });
    else kopie.sort(function (a, b) { return (b.b === 'op voorraad') - (a.b === 'op voorraad') || (b.f - a.f) || (b.fav - a.fav) || score(b) - score(a) || a.p - b.p; });
    return kopie;
  }
  function geld(n) { return '€ ' + Number(n).toFixed(2).replace('.', ','); }
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var STEMPEL = '<svg class="stempel" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#8b181b"/><circle cx="50" cy="50" r="36" fill="#fffdf9"/><path d="M36 51l9 9 19-20" fill="none" stroke="#d9962c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><text font-family="Albert Sans, sans-serif" font-size="9.5" font-weight="700" fill="#fff" letter-spacing="1.6"><textPath href="#stempelpad" startOffset="2%">GEPROEFD DOOR JOS · SINDS 1879 ·</textPath></text></svg>';
  function ik(id) { return '<svg class="ikoon" aria-hidden="true"><use href="' + prefix + 'assets/iconen.svg#' + id + '"/></svg>'; }
  function kaart(p) {
    var beeld = p.f ? '<img src="' + prefix + 'assets/img/producten/' + p.id + '.webp" alt="' + esc(p.n) + '" loading="lazy" width="520" height="904">' : '<div>' + ik('i-fles') + 'Foto volgt</div>';
    var labels = (p.aanb ? '<span class="label">Aanbieding</span>' : '') + (p.nieuw ? '<span class="label nieuw">Nieuw</span>' : '') + (p.bio ? '<span class="label bio">Bio</span>' : '');
    var m = /^([\d.,]+)\/10/.exec(p.rt || '');
    var sc = m ? '<span class="score">' + ik('i-tp') + String(Math.round(parseFloat(m[1].replace(',', '.')) * 10) / 10).replace('.', ',') + '</span>' : '';
    var isWijn = ['rood', 'wit', 'rose', 'mousserend', 'dessert', 'alcoholvrij'].indexOf(p.s) !== -1;
    var kenmerken = [[p.dk, 'i-druif'], [p.sm, 'i-glas'], [p.j, 'i-kalender'], [p.e && p.e !== '750 ml' ? p.e : '', 'i-fles']].filter(function (k) { return k[0]; }).slice(0, 3).map(function (k) { return '<span>' + ik(k[1]) + esc(k[0]) + '</span>'; }).join('');
    var uit = p.b === 'momenteel niet leverbaar';
    var staffel = p.st ? '<span class="staffel">' + ik('i-twaalf') + '<span>Vanaf ' + p.stn + ' flessen ' + geld(p.st) + ' per fles</span></span>' : uit ? '<span class="staffel leeg">' + ik('i-klok') + '<span>Tijdelijk niet leverbaar</span></span>' : '<span class="staffel leeg">' + ik('i-bus') + '<span>Vóór 18.00 uur besteld, morgen in huis</span></span>';
    return '<article class="product" data-id="' + p.id + '"><div class="beeld' + (p.f ? '' : ' leeg') + '"><div class="labels">' + labels + '</div>' + sc + beeld + STEMPEL + '</div>' +
      '<div class="tekst"><span class="producent">' + esc(p.pr || soortNaam[p.s] || '') + '</span><h3><a href="' + prefix + p.u + '">' + esc(p.n) + '</a></h3><span class="herkomst">' + ik('i-pin') + '<span>' + esc([p.r, p.l].filter(Boolean).join(', ') || p.ds || soortNaam[p.s] || '') + '</span></span>' +
      '<div class="kenmerken">' + kenmerken + '</div>' + staffel +
      '<div class="onder"><div class="prijs"><b>' + geld(p.p) + '</b><small>per ' + (isWijn ? 'fles' : 'stuk') + ', incl. btw</small></div>' +
      (uit ? '<span class="voorraad uit">Niet leverbaar</span>' : '<button class="knop-mand" type="button" data-mand-toevoegen="' + p.id + '" aria-label="' + esc(p.n) + ' in het mandje">' + ik('i-mandje') + 'In mandje</button>') + '</div></div></article>';
  }

  function teken(reset) {
    if (reset) { raster.innerHTML = ''; getoond = 0; }
    var deel = lijst.slice(getoond, getoond + PER_PAGINA);
    raster.insertAdjacentHTML('beforeend', deel.map(kaart).join(''));
    getoond += deel.length;
    telling.textContent = lijst.length ? (getoond + ' van ' + lijst.length + ' producten') : 'Geen producten gevonden';
    meerKnop.hidden = getoond >= lijst.length;
    if (!lijst.length) raster.innerHTML = '<div class="leeg-melding" style="grid-column:1/-1"><p>Geen resultaten met deze filters. Verwijder een filter of probeer een andere zoekterm.</p></div>';
  }
  function tekenKop() {
    var titel = 'Alle wijnen';
    if (staat.zoek) titel = 'Resultaten voor "' + staat.zoek + '"';
    else if (staat.aanbieding) titel = 'Aanbiedingen';
    else if (staat.soort.length === 1) titel = soortNaam[staat.soort[0]] || titel;
    else if (staat.bio) titel = 'Biologische wijnen';
    if (staat.land.length === 1 && !staat.zoek) titel += ' uit ' + staat.land[0];
    kop.textContent = titel; document.title = titel + ' | Jos Beeres Wijnkoperij';
    document.querySelectorAll('[data-soortchip]').forEach(function (a) {
      var k = a.dataset.soortchip;
      var aan = k === 'bio' ? staat.bio : k === 'aanbieding' ? staat.aanbieding : staat.soort.length === 1 && staat.soort[0] === k;
      if (aan) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    var chips = [];
    staat.soort.forEach(function (v) { chips.push(['soort', v, soortNaam[v] || v]); });
    staat.land.forEach(function (v) { chips.push(['land', v, v]); });
    staat.druif.forEach(function (v) { chips.push(['druif', v, v]); });
    staat.prijs.forEach(function (v) { var kl = prijsklassen.find(function (x) { return x[0] === v; }); chips.push(['prijs', v, kl ? kl[1] : v]); });
    if (staat.bio) chips.push(['bio', '1', 'Biologisch']);
    if (staat.aanbieding) chips.push(['aanbieding', '1', 'Aanbieding']);
    if (staat.zoek) chips.push(['zoek', staat.zoek, 'Zoekterm: ' + staat.zoek]);
    actief.innerHTML = chips.map(function (c) { return '<button type="button" data-wis-filter="' + c[0] + '" data-waarde="' + esc(c[1]) + '">' + esc(c[2]) + ' <svg class="ikoon" aria-hidden="true" style="width:14px;height:14px"><use href="' + prefix + 'assets/iconen.svg#i-kruis"/></svg></button>'; }).join('');
    if (zoeker) { zoeker.elements.soort.value = staat.soort.length === 1 ? staat.soort[0] : ''; zoeker.elements.land.value = staat.land.length === 1 ? staat.land[0] : ''; zoeker.elements.druif.value = staat.druif.length === 1 ? staat.druif[0] : ''; zoeker.elements.prijs.value = staat.prijs.length === 1 ? staat.prijs[0] : ''; }
  }
  function pas() { lijst = sorteerLijst(filter(window.JB_CAT)); tekenKop(); teken(true); schrijfUrl(); syncFilters(); }

  function bouwFilters(cat) {
    var tel = function (sleutel) { var m = {}; cat.forEach(function (p) { sleutel(p).forEach(function (v) { if (v) m[v] = (m[v] || 0) + 1; }); }); return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return [k, m[k]]; }); };
    var groep = function (naam, key, opties, open) {
      return '<details' + (open ? ' open' : '') + '><summary>' + naam + '</summary><div class="opties">' + opties.map(function (o) { return '<label><input type="checkbox" data-filter="' + key + '" value="' + esc(o[0]) + '"> ' + esc(o[2] || o[0]) + '<span class="n">' + o[1] + '</span></label>'; }).join('') + '</div></details>';
    };
    var soorten = tel(function (p) { return [p.s]; }).map(function (o) { return [o[0], o[1], soortNaam[o[0]] || o[0]]; });
    var landen = tel(function (p) { return [p.l]; }).slice(0, 14);
    var druivenTel = tel(function (p) { return druiven(p); }).slice(0, 18);
    var prijzen = prijsklassen.map(function (k) { return [k[0], cat.filter(function (p) { return p.p >= k[2] && p.p < k[3]; }).length, k[1]]; });
    filtersVak.innerHTML = '<button class="wis" type="button" data-wis-alles">Alle filters wissen</button>' + groep('Soort', 'soort', soorten, true) + groep('Prijs per fles', 'prijs', prijzen, true) + groep('Land', 'land', landen, false) + groep('Druivenras', 'druif', druivenTel, false) + '<details open><summary>Selectie</summary><div class="opties"><label><input type="checkbox" data-filter="aanbieding" value="1"> Aanbieding<span class="n">' + cat.filter(function (p) { return p.aanb; }).length + '</span></label><label><input type="checkbox" data-filter="bio" value="1"> Biologisch<span class="n">' + cat.filter(function (p) { return p.bio; }).length + '</span></label></div></details>';
    filtersVak.addEventListener('change', function (e) {
      var c = e.target.closest('[data-filter]'); if (!c) return;
      var k = c.dataset.filter;
      if (k === 'bio') staat.bio = c.checked; else if (k === 'aanbieding') staat.aanbieding = c.checked;
      else { var i = staat[k].indexOf(c.value); if (c.checked && i === -1) staat[k].push(c.value); if (!c.checked && i !== -1) staat[k].splice(i, 1); }
      pas();
    });
    filtersVak.addEventListener('click', function (e) { if (e.target.closest('[data-wis-alles]')) { staat.soort = []; staat.land = []; staat.druif = []; staat.prijs = []; staat.bio = false; staat.aanbieding = false; staat.zoek = ''; pas(); } });
  }
  function syncFilters() {
    filtersVak.querySelectorAll('[data-filter]').forEach(function (c) { var k = c.dataset.filter; c.checked = k === 'bio' ? staat.bio : k === 'aanbieding' ? staat.aanbieding : staat[k].indexOf(c.value) !== -1; });
    if (sorteer) sorteer.value = staat.sorteer;
  }

  actief.addEventListener('click', function (e) {
    var b = e.target.closest('[data-wis-filter]'); if (!b) return;
    var k = b.dataset.wisFilter; if (k === 'bio') staat.bio = false; else if (k === 'aanbieding') staat.aanbieding = false; else if (k === 'zoek') staat.zoek = ''; else staat[k] = staat[k].filter(function (v) { return v !== b.dataset.waarde; });
    pas();
  });
  meerKnop.addEventListener('click', function () { teken(false); });
  if (sorteer) sorteer.addEventListener('change', function () { staat.sorteer = sorteer.value; pas(); });
  var filterknop = document.querySelector('[data-filterknop]');
  if (filterknop) filterknop.addEventListener('click', function () { var open = filtersVak.classList.toggle('open'); filterknop.setAttribute('aria-expanded', String(open)); });
  if (zoeker) zoeker.addEventListener('submit', function (e) {
    e.preventDefault();
    staat.soort = zoeker.elements.soort.value ? [zoeker.elements.soort.value] : []; staat.land = zoeker.elements.land.value ? [zoeker.elements.land.value] : [];
    staat.druif = zoeker.elements.druif.value ? [zoeker.elements.druif.value] : []; staat.prijs = zoeker.elements.prijs.value ? [zoeker.elements.prijs.value] : [];
    staat.zoek = ''; pas();
    var r = raster.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top - 120, behavior: 'smooth' });
  });
  document.querySelectorAll('[data-soortchip]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); var k = a.dataset.soortchip;
      staat.soort = []; staat.bio = false; staat.aanbieding = false; staat.zoek = '';
      if (k === 'bio') staat.bio = true; else if (k === 'aanbieding') staat.aanbieding = true; else staat.soort = [k];
      pas();
    });
  });

  leesUrl();
  fetch(prefix + 'data/catalogus.json').then(function (r) { return r.json(); }).then(function (cat) {
    window.JB_CAT = cat; bouwFilters(cat); pas();
    var zonder = document.querySelector('[data-zonder-js]'); if (zonder) zonder.hidden = true;
  });
})();
