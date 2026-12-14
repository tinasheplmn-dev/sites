/* Weber Tuinrenovatie: offerte-aanvraag in vier stappen. Fail-open: zonder JS staat het hele formulier open
   (de CSS verbergt stappen alleen onder html.js) en wijst de noscript-tekst naar bellen of appen. */
(function () {
  'use strict';
  var html = document.documentElement;
  html.classList.add('js');

  var form = document.querySelector('[data-aanvraag]');
  if (!form) return;
  var stappen = [].slice.call(form.querySelectorAll('[data-stap]'));
  var knoppen = [].slice.call(form.querySelectorAll('[data-stapknop]'));
  var terug = form.querySelector('[data-terug]');
  var verder = form.querySelector('[data-verder]');
  var verstuur = form.querySelector('[data-verstuur]');
  var bon = document.querySelector('[data-werkbon]');
  var huidig = 1;
  var fotos = []; /* {bestand: Blob, naam, url} */

  /* ---------- menu (zelfde patroon als de homepage) ---------- */
  var sluitMenu = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* ---------- stappen ---------- */
  function toon(n) {
    huidig = n;
    stappen.forEach(function (s) { s.classList.toggle('actief', +s.dataset.stap === n); });
    knoppen.forEach(function (k) {
      var i = +k.dataset.stapknop;
      k.classList.toggle('actief', i === n);
      k.classList.toggle('klaar', i < n);
    });
    terug.hidden = n === 1;
    verder.hidden = n === 4;
    verstuur.hidden = n !== 4;
    form.querySelectorAll('[data-fout]').forEach(function (f) { f.hidden = true; });
    var top = form.getBoundingClientRect().top + window.scrollY - 100;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    var eerste = stappen[n - 1].querySelector('input:not([type=checkbox]):not([type=radio]):not([type=file])');
    if (eerste && window.matchMedia('(pointer: fine)').matches) setTimeout(function () { eerste.focus({ preventScroll: true }); }, 350);
  }
  function geldig(n) {
    if (n === 1) {
      var ok = form.querySelectorAll('input[name="werk"]:checked').length > 0;
      form.querySelector('[data-fout="1"]').hidden = ok;
      return ok;
    }
    if (n === 4) {
      var fout = false;
      ['naam', 'telefoon', 'email', 'straat', 'postcode', 'plaats'].forEach(function (naam) {
        var el = form.elements[naam];
        var leeg = !el.value.trim() || (el.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
        el.classList.toggle('mis', leeg);
        if (leeg && !fout) { fout = true; el.focus(); }
      });
      var akkoord = form.elements.akkoord;
      akkoord.closest('.akkoord').classList.toggle('mis', !akkoord.checked);
      if (!akkoord.checked) fout = true;
      form.querySelector('[data-fout="4"]').hidden = !fout;
      return !fout;
    }
    return true;
  }
  verder.addEventListener('click', function () { if (geldig(huidig)) toon(Math.min(4, huidig + 1)); });
  terug.addEventListener('click', function () { toon(Math.max(1, huidig - 1)); });
  knoppen.forEach(function (k) {
    k.addEventListener('click', function () {
      var i = +k.dataset.stapknop;
      if (i < huidig || (i === huidig + 1 && geldig(huidig))) toon(i);
    });
  });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && huidig < 4) { e.preventDefault(); verder.click(); }
  });

  /* ---------- maten: lengte x breedte = m2 ---------- */
  var lengte = form.elements.lengte, breedte = form.elements.breedte, m2 = form.elements.m2;
  function rekenM2() {
    var l = parseFloat(lengte.value.replace(',', '.')), b = parseFloat(breedte.value.replace(',', '.'));
    if (l > 0 && b > 0) { m2.value = Math.round(l * b); m2.classList.add('berekend'); }
    bijwerken();
  }
  lengte.addEventListener('input', rekenM2);
  breedte.addEventListener('input', rekenM2);
  m2.addEventListener('input', function () { m2.classList.remove('berekend'); bijwerken(); });

  /* ---------- foto's: kiezen, verkleinen, tonen, verwijderen ---------- */
  var invoer = form.querySelector('[data-fotos]');
  var lijst = form.querySelector('[data-fotolijst]');
  var zone = form.querySelector('[data-dropzone]');
  var MAX = 6;
  function verklein(bestand) {
    return new Promise(function (ok) {
      if (!/^image\//.test(bestand.type) || bestand.size < 400 * 1024) return ok(bestand);
      var img = new Image();
      var url = URL.createObjectURL(bestand);
      img.onload = function () {
        var schaal = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * schaal); c.height = Math.round(img.height * schaal);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) { ok(blob || bestand); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ok(bestand); };
      img.src = url;
    });
  }
  function toonFotos() {
    lijst.innerHTML = '';
    fotos.forEach(function (f, i) {
      var li = document.createElement('li');
      li.innerHTML = '<img src="' + f.url + '" alt="Foto ' + (i + 1) + ' van je tuin" width="160" height="120"><button type="button" class="weg" aria-label="Foto ' + (i + 1) + ' verwijderen" data-weg="' + i + '"><svg class="icoon" aria-hidden="true"><use href="assets/iconen.svg#i-sluit"/></svg></button><small>' + Math.round(f.bestand.size / 1024) + ' kB</small>';
      lijst.appendChild(li);
    });
    zone.classList.toggle('vol', fotos.length >= MAX);
    bijwerken();
  }
  async function voegToe(bestanden) {
    var nieuw = [].slice.call(bestanden).filter(function (b) { return /^image\//.test(b.type); }).slice(0, MAX - fotos.length);
    zone.classList.add('bezig');
    for (var i = 0; i < nieuw.length; i++) {
      var klein = await verklein(nieuw[i]);
      fotos.push({ bestand: klein, naam: (nieuw[i].name || 'foto').replace(/\.[^.]+$/, '') + '.jpg', url: URL.createObjectURL(klein) });
    }
    zone.classList.remove('bezig');
    toonFotos();
  }
  invoer.addEventListener('change', function () { voegToe(invoer.files); invoer.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('sleep'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('sleep'); }); });
  zone.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) voegToe(e.dataTransfer.files); });
  lijst.addEventListener('click', function (e) {
    var b = e.target.closest('[data-weg]'); if (!b) return;
    URL.revokeObjectURL(fotos[+b.dataset.weg].url);
    fotos.splice(+b.dataset.weg, 1);
    toonFotos();
  });

  /* ---------- de werkbon: live samenvatting ---------- */
  function waarden(naam) { return [].slice.call(form.querySelectorAll('[name="' + naam + '"]:checked')).map(function (i) { return i.value; }); }
  function waarde(naam) { var el = form.querySelector('[name="' + naam + '"]:checked') || form.elements[naam]; return el && el.value ? el.value.trim() : ''; }
  function zetRegel(sleutel, tekst) {
    var rij = bon.querySelector('[data-bon="' + sleutel + '"]');
    rij.hidden = !tekst;
    if (tekst) rij.querySelector('dd').textContent = tekst;
  }
  function bijwerken() {
    var werk = waarden('werk');
    var titel = bon.querySelector('[data-bon-titel]');
    if (werk.length) {
      titel.textContent = werk.length === 1 ? werk[0] : werk.length + ' onderdelen' + (waarde('hele_tuin') ? ', hele tuin' : '');
      bon.querySelector('[data-bon="werk"] dd').textContent = werk.join(', ') + (waarde('hele_tuin') ? '. De hele tuin mag op de schop.' : '');
    } else {
      titel.textContent = 'Nog niets gekozen';
      bon.querySelector('[data-bon="werk"] dd').textContent = 'Kies in stap 1';
    }
    var tuin = [];
    if (m2.value) tuin.push('circa ' + m2.value + ' m²');
    if (waarde('situatie')) tuin.push(waarde('situatie').toLowerCase());
    if (waarde('bereik')) tuin.push('bereikbaar: ' + waarde('bereik').toLowerCase());
    zetRegel('tuin', tuin.join(' · '));
    zetRegel('fotos', fotos.length ? fotos.length + (fotos.length === 1 ? ' foto' : " foto's") + ' meegestuurd' : '');
    var plan = [];
    if (waarde('wanneer')) plan.push(waarde('wanneer'));
    if (waarde('budget')) plan.push('budget ' + waarde('budget').toLowerCase());
    zetRegel('planning', plan.join(' · '));
    zetRegel('bezoek', waarden('bezoek').join(', '));
    var adres = [waarde('straat'), [waarde('postcode'), waarde('plaats')].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    zetRegel('adres', adres);
    var kort = document.querySelector('[data-bon-kort]');
    if (kort) kort.textContent = werk.length ? werk.length + ' gekozen' : 'Samenvatting';
  }
  form.addEventListener('input', bijwerken);
  form.addEventListener('change', bijwerken);
  bijwerken();

  /* mobiel: samenvatting uitklappen vanuit de actiebalk */
  var bonToon = document.querySelector('[data-bon-toon]');
  if (bonToon) bonToon.addEventListener('click', function () { bon.classList.toggle('open'); bonToon.setAttribute('aria-expanded', String(bon.classList.contains('open'))); });
  bon.addEventListener('click', function (e) { if (e.target === bon) bon.classList.remove('open'); });
  var bonSluit = document.querySelector('[data-bon-sluit]');
  if (bonSluit) bonSluit.addEventListener('click', function () { bon.classList.remove('open'); if (bonToon) bonToon.setAttribute('aria-expanded', 'false'); });

  /* ---------- versturen ---------- */
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!geldig(4)) return;
    verstuur.disabled = true;
    verstuur.classList.add('bezig');
    var oud = verstuur.innerHTML;
    verstuur.textContent = fotos.length ? "Foto's en aanvraag versturen..." : 'Aanvraag versturen...';
    var fd = new FormData();
    ['naam', 'telefoon', 'email', 'straat', 'postcode', 'plaats', 'lengte', 'breedte', 'm2', 'toelichting'].forEach(function (n) { if (form.elements[n] && form.elements[n].value) fd.append(n, form.elements[n].value.trim()); });
    fd.append('werk', waarden('werk').join(', '));
    if (waarde('hele_tuin')) fd.append('hele_tuin', 'ja');
    ['situatie', 'bereik', 'wanneer', 'budget'].forEach(function (n) { if (waarde(n)) fd.append(n, waarde(n)); });
    if (waarden('bezoek').length) fd.append('bezoek', waarden('bezoek').join(', '));
    fotos.forEach(function (f) { fd.append('fotos', f.bestand, f.naam); });
    try {
      var r = await fetch('/api/aanvraag', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || 'Er ging iets mis.');
      bevestig(j.id);
    } catch (err) {
      verstuur.disabled = false; verstuur.classList.remove('bezig'); verstuur.innerHTML = oud;
      var f = form.querySelector('[data-fout="4"]');
      f.textContent = 'Versturen lukte niet (' + err.message + '). Probeer het nog eens, of app Martin direct op 06-48379670.';
      f.hidden = false;
    }
  });
  function bevestig(id) {
    var bev = document.querySelector('[data-bevestigd]');
    var voornaam = waarde('naam').split(' ')[0];
    bev.querySelector('[data-bev-naam]').textContent = voornaam || 'je';
    bev.querySelector('[data-bev-nummer]').textContent = id;
    bev.querySelector('[data-bev-wa]').href = 'https://wa.me/31648379670?text=' + encodeURIComponent('Hallo Martin, ik heb net aanvraag ' + id + ' ingestuurd via de website. Groet, ' + waarde('naam'));
    form.hidden = true; bon.hidden = true; bev.hidden = false;
    document.querySelector('.aanvraag-balk').hidden = true;
    window.scrollTo({ top: bev.getBoundingClientRect().top + window.scrollY - 110, behavior: 'smooth' });
  }

  toon(1);
})();
