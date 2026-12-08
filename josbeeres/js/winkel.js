/* Jos Beeres: de winkelmand (localStorage), het mandje-icoon, de toast, en de winkelmand- en afrekenpagina.
   Bestellen powered by Mettafel: POST /api/bestelling met regels, adres en bezorgkosten.
   Fail-open: zonder JavaScript werken de productpagina's en het contactformulier gewoon. */
(function () {
  'use strict';
  var SLEUTEL = 'jb_mand';
  var prefix = document.body.dataset.prefix || '';
  var catalogus = null, catalogusBelofte = null;

  function laadCatalogus() {
    if (catalogus) return Promise.resolve(catalogus);
    if (!catalogusBelofte) catalogusBelofte = fetch(prefix + 'data/catalogus.json').then(function (r) { return r.json(); }).then(function (j) { catalogus = j; return j; });
    return catalogusBelofte;
  }
  function vind(id) { return catalogus ? catalogus.find(function (p) { return p.id === +id; }) : null; }
  function lees() { try { return JSON.parse(localStorage.getItem(SLEUTEL) || '[]'); } catch (e) { return []; } }
  function schrijf(m) { try { localStorage.setItem(SLEUTEL, JSON.stringify(m)); } catch (e) {} bijwerken(m); }
  function geld(n) { return '€ ' + Number(n).toFixed(2).replace('.', ','); }

  /* prijs per fles, met staffel: vanaf stn flessen van dezelfde wijn geldt st */
  function regelPrijs(p, aantal) { return (p.st && p.stn && aantal >= p.stn) ? p.st : p.p; }
  function isFles(p) { return ['rood', 'wit', 'rose', 'mousserend', 'dessert', 'alcoholvrij'].indexOf(p.s) !== -1; }

  function bereken(mand, land) {
    var flessen = 0, subtotaal = 0, regels = [];
    mand.forEach(function (r) {
      var p = vind(r.id); if (!p) return;
      var prijs = regelPrijs(p, r.aantal);
      var totaal = prijs * r.aantal;
      subtotaal += totaal; if (isFles(p)) flessen += r.aantal;
      regels.push({ id: p.id, naam: p.n, aantal: r.aantal, prijs: prijs, totaal: totaal, fles: isFles(p) });
    });
    var bezorging = 0, gratisVanaf = '';
    if (land === 'BE') { bezorging = subtotaal >= 100 ? 0 : 15; gratisVanaf = 'gratis vanaf € 100 in België'; }
    else { bezorging = (flessen >= 6 || subtotaal > 50) ? 0 : 10; gratisVanaf = 'gratis vanaf 6 flessen of boven € 50'; }
    if (!regels.length) bezorging = 0;
    return { regels: regels, flessen: flessen, subtotaal: subtotaal, bezorging: bezorging, totaal: subtotaal + bezorging, gratisVanaf: gratisVanaf };
  }

  /* ---- teller en toast ---- */
  function bijwerken(m) {
    var n = m.reduce(function (s, r) { return s + r.aantal; }, 0);
    document.querySelectorAll('[data-mandje-tel]').forEach(function (el) { el.textContent = n; el.dataset.leeg = n ? '0' : '1'; });
    document.querySelectorAll('[data-mandje-tel-tekst]').forEach(function (el) { el.textContent = n ? '(' + n + ')' : ''; });
  }
  var toast = document.querySelector('[data-toast]'), toastTimer;
  function meld(html) {
    if (!toast) return;
    toast.innerHTML = html; toast.classList.add('aan');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('aan'); }, 3500);
  }

  function voegToe(id, aantal) {
    laadCatalogus().then(function () {
      var p = vind(id); if (!p) return;
      var m = lees(); var r = m.find(function (x) { return x.id === p.id; });
      if (r) r.aantal += aantal; else m.push({ id: p.id, aantal: aantal });
      schrijf(m);
      meld('<span><strong>' + p.n + '</strong> is toegevoegd (' + aantal + ' stuks).</span><a href="' + prefix + 'winkelmand.html">Naar winkelmand</a>');
    });
  }

  document.addEventListener('click', function (e) {
    var k = e.target.closest('[data-mand-toevoegen]'); if (!k || k.disabled) return;
    e.preventDefault();
    var aantal = 1;
    if (k.hasAttribute('data-met-aantal')) { var vak = k.closest('[data-koopvak]'); var inp = vak && vak.querySelector('[data-aantal]'); aantal = Math.max(1, parseInt(inp && inp.value, 10) || 1); }
    else { var p0 = vind(k.dataset.mandToevoegen); if (p0 && !p0.fles) aantal = p0.doos || 6; }
    k.classList.add('gedaan'); setTimeout(function () { k.classList.remove('gedaan'); }, 1200);
    voegToe(k.dataset.mandToevoegen, aantal);
  });
  /* plus en min op de productpagina */
  document.querySelectorAll('[data-koopvak]').forEach(function (vak) {
    var inp = vak.querySelector('[data-aantal]'); var stap = 1;
    vak.querySelector('[data-plus]').addEventListener('click', function () { inp.value = (parseInt(inp.value, 10) || 0) + stap; });
    vak.querySelector('[data-min]').addEventListener('click', function () { inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) - stap); });
  });

  bijwerken(lees());
  laadCatalogus();

  /* ---- winkelmandpagina ---- */
  var mandVak = document.querySelector('[data-mand-regels]');
  if (mandVak) {
    var teken = function () {
      var m = lees();
      laadCatalogus().then(function () {
        var b = bereken(m, 'NL');
        if (!b.regels.length) { mandVak.innerHTML = '<div class="leeg-melding"><p>Uw winkelmand is nog leeg.</p><p style="margin-top:1rem"><a class="knop knop-vol" href="' + prefix + 'wijnen.html">Bekijk alle wijnen</a></p></div>'; }
        else {
          mandVak.innerHTML = b.regels.map(function (r) {
            var p = vind(r.id);
            return '<div class="mandregel" data-id="' + r.id + '"><div class="beeld">' + (p.f ? '<img src="' + prefix + 'assets/img/producten/' + r.id + '.webp" alt="" width="90" height="110">' : '') + '</div><div><div class="naam"><a href="' + prefix + p.u + '">' + p.n + '</a></div><div class="sub">' + geld(r.prijs) + ' per ' + (r.fles ? 'fles' : 'stuk') + (p.st && r.aantal < p.stn ? ' · vanaf ' + p.stn + ' flessen ' + geld(p.st) : '') + '</div></div><div class="rechts"><div class="aantal"><button type="button" data-min aria-label="Eén minder"><svg class="ikoon" aria-hidden="true"><use href="' + prefix + 'assets/iconen.svg#i-min"/></svg></button><input type="number" min="1" value="' + r.aantal + '" aria-label="Aantal" data-aantal><button type="button" data-plus aria-label="Eén meer"><svg class="ikoon" aria-hidden="true"><use href="' + prefix + 'assets/iconen.svg#i-plus"/></svg></button></div><strong>' + geld(r.totaal) + '</strong><button class="verwijder" type="button" data-verwijder>Verwijderen</button></div></div>';
          }).join('');
        }
        tekenSamenvatting(b);
      });
    };
    var tekenSamenvatting = function (b) {
      var s = document.querySelector('[data-samenvatting]'); if (!s) return;
      var totFles = b.flessen;
      var hint = b.bezorging ? (totFles < 6 ? 'Nog ' + (6 - totFles) + ' fles' + (6 - totFles === 1 ? '' : 'sen') + ' en de bezorging is gratis.' : '') : '';
      s.querySelector('[data-subtotaal]').textContent = geld(b.subtotaal);
      s.querySelector('[data-bezorging]').innerHTML = b.bezorging ? geld(b.bezorging) : '<span class="gratis">Gratis</span>';
      s.querySelector('[data-totaal]').textContent = geld(b.totaal);
      var h = s.querySelector('[data-hint]'); h.textContent = hint; h.hidden = !hint;
      var fl = s.querySelector('[data-flessen]'); if (fl) fl.textContent = totFles;
      s.querySelector('[data-afrekenen]').toggleAttribute('hidden', !b.regels.length);
    };
    mandVak.addEventListener('click', function (e) {
      var rij = e.target.closest('.mandregel'); if (!rij) return;
      var m = lees(); var r = m.find(function (x) { return x.id === +rij.dataset.id; }); if (!r) return;
      if (e.target.closest('[data-plus]')) r.aantal++;
      else if (e.target.closest('[data-min]')) r.aantal = Math.max(1, r.aantal - 1);
      else if (e.target.closest('[data-verwijder]')) m = m.filter(function (x) { return x.id !== r.id; });
      else return;
      schrijf(m); teken();
    });
    mandVak.addEventListener('change', function (e) {
      var inp = e.target.closest('[data-aantal]'); if (!inp) return;
      var rij = inp.closest('.mandregel'); var m = lees(); var r = m.find(function (x) { return x.id === +rij.dataset.id; });
      if (r) { r.aantal = Math.max(1, parseInt(inp.value, 10) || 1); schrijf(m); teken(); }
    });
    teken();
  }

  /* ---- afrekenen ---- */
  var form = document.querySelector('[data-afrekenen-form]');
  if (form) {
    var overzicht = document.querySelector('[data-overzicht]');
    var landVeld = form.elements.land;
    var tekenOverzicht = function () {
      var m = lees();
      laadCatalogus().then(function () {
        var b = bereken(m, landVeld.value);
        if (!b.regels.length) { location.href = prefix + 'winkelmand.html'; return; }
        overzicht.innerHTML = b.regels.map(function (r) { return '<div class="rij"><span>' + r.aantal + ' × ' + r.naam + '</span><span>' + geld(r.totaal) + '</span></div>'; }).join('') +
          '<div class="rij"><span>Bezorging (' + b.gratisVanaf + ')</span><span>' + (b.bezorging ? geld(b.bezorging) : 'Gratis') + '</span></div>' +
          '<div class="rij totaal"><span>Totaal incl. btw</span><span>' + geld(b.totaal) + '</span></div>';
      });
    };
    landVeld.addEventListener('change', tekenOverzicht);
    tekenOverzicht();
    try { var vorige = JSON.parse(localStorage.getItem('jb_klant') || 'null'); if (vorige) Object.keys(vorige).forEach(function (k) { if (form.elements[k] && form.elements[k].type !== 'checkbox') form.elements[k].value = vorige[k]; }); } catch (e) {}

    var zetFout = function (veld, tekst) {
      var wrap = veld.closest('.veld'); if (!wrap) return;
      wrap.classList.toggle('ongeldig', !!tekst);
      var f = wrap.querySelector('.fout'); if (!f) { f = document.createElement('div'); f.className = 'fout'; wrap.appendChild(f); }
      f.textContent = tekst || ''; f.hidden = !tekst;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, el = form.elements;
      var eis = function (naam, test, tekst) { var v = el[naam]; if (!test(v.value.trim())) { zetFout(v, tekst); ok = false; } else zetFout(v, ''); };
      eis('naam', function (v) { return v.length > 1; }, 'Vul uw naam in.');
      eis('email', function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); }, 'Vul een geldig e-mailadres in voor de bevestiging en de betaallink.');
      eis('telefoon', function (v) { return /^[+\d][\d\s\-()]{7,}$/.test(v); }, 'Vul een telefoonnummer in voor de bezorger.');
      eis('adres', function (v) { return v.length > 3; }, 'Vul straat en huisnummer in.');
      eis('postcode', function (v) { return v.length > 3; }, 'Vul uw postcode in.');
      eis('plaats', function (v) { return v.length > 1; }, 'Vul uw woonplaats in.');
      var leeftijd = el.leeftijd; var lw = leeftijd.closest('.vinkregel');
      if (!leeftijd.checked) { ok = false; lw.style.color = 'var(--merk-diep)'; } else lw.style.color = '';
      if (!ok) { var eerste = form.querySelector('.ongeldig, .vinkregel[style]'); if (eerste) eerste.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var m = lees(); var b = bereken(m, el.land.value);
      var data = {
        naam: el.naam.value.trim(), email: el.email.value.trim(), telefoon: el.telefoon.value.trim(), adres: el.adres.value.trim(), postcode: el.postcode.value.trim(), plaats: el.plaats.value.trim(), land: el.land.value,
        betaalwijze: el.betaalwijze.value, opmerking: el.opmerking.value.trim(), leeftijdscheck: 'ja, 18 jaar of ouder',
        regels: b.regels.map(function (r) { return { id: r.id, naam: r.naam, aantal: r.aantal, prijs: r.prijs.toFixed(2), totaal: r.totaal.toFixed(2) }; }),
        flessen: b.flessen, subtotaal: b.subtotaal.toFixed(2), bezorgkosten: b.bezorging.toFixed(2), totaal: b.totaal.toFixed(2),
      };
      var knop = form.querySelector('button[type="submit"]'); knop.disabled = true; knop.textContent = 'Bestelling versturen...';
      fetch(prefix + 'api/bestelling', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.fout || 'mislukt');
          try { localStorage.setItem('jb_klant', JSON.stringify({ naam: data.naam, email: data.email, telefoon: data.telefoon, adres: data.adres, postcode: data.postcode, plaats: data.plaats, land: data.land })); localStorage.setItem('jb_laatste', JSON.stringify({ id: j.id, totaal: data.totaal, betaalwijze: data.betaalwijze, email: data.email, regels: data.regels })); localStorage.removeItem(SLEUTEL); } catch (e) {}
          location.href = prefix + 'bedankt.html?nr=' + encodeURIComponent(j.id);
        })
        .catch(function () { knop.disabled = false; knop.textContent = 'Bestelling plaatsen'; var f = form.querySelector('[data-formfout]'); if (f) f.hidden = false; });
    });
  }

  /* ---- bedankt ---- */
  var bedankt = document.querySelector('[data-bedankt]');
  if (bedankt) {
    var nr = new URL(location.href).searchParams.get('nr'); var laatste = null;
    try { laatste = JSON.parse(localStorage.getItem('jb_laatste') || 'null'); } catch (e) {}
    bedankt.querySelector('[data-nummer]').textContent = nr || (laatste && laatste.id) || '';
    if (laatste) {
      var o = bedankt.querySelector('[data-regels]');
      if (o) o.innerHTML = laatste.regels.map(function (r) { return '<div class="rij"><span>' + r.aantal + ' × ' + r.naam + '</span><span>' + geld(r.totaal) + '</span></div>'; }).join('') + '<div class="rij totaal"><span>Totaal</span><span>' + geld(laatste.totaal) + '</span></div>';
      var bw = bedankt.querySelector('[data-betaalwijze]'); if (bw) bw.textContent = laatste.betaalwijze === 'factuur' ? 'U ontvangt een pro-forma factuur per e-mail; na ontvangst van uw betaling gaat de wijn op weg.' : 'U ontvangt binnen één werkdag een iDEAL-betaallink per e-mail op ' + laatste.email + '. Na betaling gaat de wijn de volgende werkdag op weg.';
    }
    bijwerken(lees());
  }

  window.JB = { lees: lees, bereken: bereken, laadCatalogus: laadCatalogus, vind: vind, geld: geld };
})();
