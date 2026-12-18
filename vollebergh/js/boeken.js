/* Boekingssysteem Vollebergh Kappers, powered by Mettafel.
   Eén paneel dat op twee plekken draait: in de pagina op afspraak.html en als
   venster rechtsonder op elke andere pagina. Vier stappen: behandeling, kapper,
   dag en tijd, gegevens.
   Beschikbaarheid komt van de eigen server (/api/beschikbaar), de boeking gaat
   naar /api/boeking. Draait er geen server (statische hosting), dan rekent het
   paneel zelf de tijden uit op basis van openingstijden en werkdagen, en gaat de
   aanvraag als kant-en-klaar bericht naar WhatsApp. Er wordt dan nooit gedaan
   alsof de afspraak al vaststaat. */
(function () {
  'use strict';
  var TEL = '073 613 6458', TELLINK = 'tel:+31736136458', WA = 'https://wa.me/31645217235';
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var DAGVOL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAANDKORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var MAANDVOL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var CATS = [['dames', 'Dames'], ['heren', 'Heren'], ['kleuren', 'Kleur'], ['treatment', 'Treatment'], ['opsteken', 'Opsteken']];
  var TITELS = ['', 'Kies je behandeling', 'Kies je kapper', 'Kies dag en tijd', 'Je gegevens', 'Je afspraak'];

  var data = null, dataBelofte = null;
  var online = null; /* null = nog niet geprobeerd, true = server antwoordt, false = geen server */

  var ico = function (n) { return '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"></use></svg>'; };
  var euro = function (p) { return p == null ? 'op aanvraag' : '€ ' + p.toFixed(2).replace('.', ','); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var minuten = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
  var hhmm = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  var punt = function (t) { return t.replace(':', '.'); };
  var isoVan = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var datumVan = function (iso) { return new Date(iso + 'T12:00:00'); };
  var datumTekst = function (iso) { var d = datumVan(iso); return DAGVOL[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDVOL[d.getMonth()]; };
  var datumKort = function (iso) { var d = datumVan(iso); return DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDKORT[d.getMonth()]; };
  var duurTekst = function (m) { return m < 60 ? m + ' min' : m % 60 === 0 ? (m / 60) + ' uur' : Math.floor(m / 60) + ' uur ' + (m % 60) + ' min'; };

  /* Behandelduren in minuten: aanname, te bevestigen door de salon (zie README). */
  function duurVan(cat, naam) {
    var n = naam.toLowerCase();
    if (cat === 'dames') return /lang haar/.test(n) ? 60 : /föhnen$/.test(n) && !/knippen/.test(n) ? 30 : 45;
    if (cat === 'heren') return 30;
    if (cat === 'kleuren') return /full head/.test(n) ? 180 : /3\/4|balayage/.test(n) ? 150 : /1\/2/.test(n) ? 120 : /duo|1\/4/.test(n) ? 105 : /uitgroei/.test(n) ? 90 : 60;
    if (cat === 'treatment') return 30;
    if (cat === 'opsteken') return 60;
    return 45;
  }
  function laadData() {
    if (!dataBelofte) dataBelofte = fetch('assets/boekdata.json').then(function (r) { if (!r.ok) throw new Error('geen data'); return r.json(); }).then(function (j) { data = j; return j; });
    return dataBelofte;
  }
  function lid(key) { return data.team.filter(function (m) { return m.key === key; })[0]; }
  function naamVan(key) { var t = lid(key); return t ? t.naam : key; }
  /* Eugenie heeft een eigen prijslijst: zoek daar dezelfde behandeling op */
  function prijsVoor(beh, med) {
    if (!beh) return null;
    if (med && med !== 'geen' && med.tarief) {
      var lijst = data.tarieven.filter(function (c) { return c.key === med.tarief; })[0];
      var norm = function (s) { return s.toLowerCase().replace(' kleuren', '').replace(/\s+/g, ' ').trim(); };
      var m = lijst && lijst.regels.filter(function (r) { return norm(r[0]) === norm(beh.naam); })[0];
      if (m) return m[1];
    }
    return beh.prijs;
  }
  var kaleNaam = function (n) { return n.replace(/, vanaf$/, ''); };
  var isVanaf = function (n) { return /vanaf$/.test(n); };

  /* ------------------------------------------------------------------ het paneel */
  function maak(root, isWidget, sluit) {
    var k = { cat: 'dames', beh: null, med: null, datum: null, tijd: null, tijdMed: null };
    var stap = 0, vastMed = false;
    var s = isWidget ? 'w' : 'i';
    root.innerHTML =
      '<div class="bk-kop"><button type="button" class="bk-rond" data-bk-terug aria-label="Vorige stap" hidden>' + ico('terug') + '</button>' +
      '<div class="bk-titel"><small data-bk-nr>Stap 1 van 4</small><strong data-bk-titel>Kies je behandeling</strong></div>' +
      (isWidget ? '<button type="button" class="bk-rond" data-bk-sluit aria-label="Venster sluiten">' + ico('sluit') + '</button>' : '') + '</div>' +
      '<div class="bk-voortgang" aria-hidden="true"><span></span><span></span><span></span><span></span></div>' +
      '<div class="bk-inhoud" data-bk-inhoud tabindex="-1"><p class="bk-noot">Even geduld, de behandelingen laden.</p></div>' +
      '<div class="bk-voet"><span class="bk-keuze" data-bk-keuze>Nog niets gekozen</span><span class="bk-prijs" data-bk-prijs></span><span class="bk-powered">Powered by ServeMore.nl</span></div>';
    var inhoud = root.querySelector('[data-bk-inhoud]');
    var elTitel = root.querySelector('[data-bk-titel]'), elNr = root.querySelector('[data-bk-nr]');
    var elTerug = root.querySelector('[data-bk-terug]'), elKeuze = root.querySelector('[data-bk-keuze]'), elPrijs = root.querySelector('[data-bk-prijs]');
    var balkjes = root.querySelectorAll('.bk-voortgang span');
    if (isWidget) root.querySelector('[data-bk-sluit]').addEventListener('click', sluit);
    elTerug.addEventListener('click', function () { if (stap === 2) zet(1); else if (stap === 3) zet(vastMed ? 1 : 2); else if (stap === 4) zet(3); });

    function open() { return online === false && k.med === 'geen'; } /* aanvraag zonder toegewezen kapper */
    function medNaam() { return k.med === 'geen' ? (k.tijdMed && !open() ? naamVan(k.tijdMed) : 'geen voorkeur') : k.med ? k.med.naam : ''; }
    function voet() {
      var delen = [];
      if (k.beh) delen.push(kaleNaam(k.beh.naam));
      if (k.med) delen.push(medNaam());
      if (k.datum && k.tijd) delen.push(datumKort(k.datum) + ', ' + punt(k.tijd));
      elKeuze.textContent = delen.length ? delen.join(' · ') : 'Nog niets gekozen';
      elPrijs.textContent = k.beh ? (isVanaf(k.beh.naam) ? 'vanaf ' : '') + euro(prijsVoor(k.beh, k.med)) : '';
    }
    function naarBoven() { inhoud.scrollTop = 0; if (!isWidget && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    function zet(n) {
      stap = n;
      elTitel.textContent = TITELS[n];
      elNr.textContent = 'Stap ' + n + ' van 4';
      elTerug.hidden = n === 1;
      balkjes.forEach(function (b, i) { b.classList.toggle('aan', i < n); });
      if (n === 1) stap1(); else if (n === 2) stap2(); else if (n === 3) stap3(); else if (n === 4) stap4();
      voet(); naarBoven();
    }

    /* stap 1: behandeling */
    function stap1() {
      var cat = data.tarieven.filter(function (c) { return c.key === k.cat; })[0];
      var h = '';
      if (vastMed && k.med && k.med !== 'geen') h += '<p class="bk-noot bk-bij">' + ico('persoon') + '<span>Je boekt bij <strong>' + esc(k.med.naam) + '</strong>.</span> <button type="button" class="bk-link" data-actie="wis-med">Andere kapper</button></p>';
      h += '<div class="bk-tabs">' + CATS.map(function (c) { return '<button type="button" class="bk-tab' + (c[0] === k.cat ? ' aan' : '') + '" aria-pressed="' + (c[0] === k.cat) + '" data-actie="cat" data-cat="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>';
      if (k.cat === 'kleuren') h += '<p class="bk-noot">Kleur vraag je aan: je kiest een tijd en wij bevestigen hem persoonlijk, zodat we genoeg tijd voor je inplannen.</p>';
      h += '<div class="bk-lijst">' + cat.regels.map(function (r) {
        var aan = k.beh && k.beh.cat === k.cat && k.beh.naam === r[0];
        var p = prijsVoor({ naam: r[0], prijs: r[1] }, vastMed ? k.med : null);
        return '<button type="button" class="bk-rij' + (aan ? ' aan' : '') + '" data-actie="beh" data-naam="' + esc(r[0]) + '"><strong>' + esc(kaleNaam(r[0])) + '</strong><small>ongeveer ' + duurTekst(duurVan(k.cat, r[0])) + '</small><span class="prijs">' + (isVanaf(r[0]) ? 'vanaf ' : '') + euro(p) + '</span></button>';
      }).join('') + '</div>';
      h += '<p class="bk-noot onder">Extensions? Bel <a href="' + TELLINK + '">' + TEL + '</a> voor een prijsindicatie.</p>';
      inhoud.innerHTML = h;
    }
    /* stap 2: kapper */
    function stap2() {
      var h = '<p class="bk-noot">Elke kapper heeft eigen werkdagen. Geen voorkeur? Dan zie je de eerste vrije tijd.</p><div class="bk-mensen">';
      h += '<button type="button" class="bk-mens' + (k.med === 'geen' ? ' aan' : '') + '" data-actie="med" data-key="geen"><span class="foto">' + ico('groep') + '</span><strong>Geen voorkeur</strong><small>eerste vrije tijd</small></button>';
      data.team.filter(function (m) { return m.boekbaar !== false; }).forEach(function (m) {
        var dagen = m.dagen.map(function (d) { return DAGKORT[d]; }).join(' ');
        var eigen = m.tarief ? prijsVoor(k.beh, m) : null;
        h += '<button type="button" class="bk-mens' + (k.med && k.med.key === m.key ? ' aan' : '') + '" data-actie="med" data-key="' + m.key + '"><span class="foto"><img src="assets/img/' + m.foto + '" alt="" width="64" height="64" loading="lazy"></span><strong>' + esc(m.naam) + '</strong><small>' + dagen + (m.tot ? ', tot ' + punt(m.tot) : '') + '</small>' + (eigen != null ? '<small class="eigen">' + euro(eigen) + '</small>' : '') + '</button>';
      });
      inhoud.innerHTML = h + '</div>';
    }
    /* stap 3: dag en tijd */
    function werkt(m, d) { return m.boekbaar !== false && m.dagen.indexOf(d.getDay()) !== -1; }
    function sluitTijd(d, m) { var t = data.tijden[(d.getDay() + 6) % 7][1]; if (!t) return 0; var e = minuten(t[1]); return m && m.tot ? Math.min(e, minuten(m.tot)) : e; }
    function kanOp(d, vandaag) {
      var t = data.tijden[(d.getDay() + 6) % 7][1];
      if (!t) return false;
      var wie = k.med === 'geen' ? data.team.filter(function (m) { return werkt(m, d); }) : werkt(k.med, d) ? [k.med] : [];
      if (!wie.length) return false;
      if (!vandaag) return true;
      var nu = new Date(); var vroegst = nu.getHours() * 60 + nu.getMinutes() + 60;
      return wie.some(function (m) { return vroegst + k.beh.duur <= sluitTijd(d, m); });
    }
    function dagenlijst() {
      var uit = [], basis = new Date(); basis.setHours(12, 0, 0, 0);
      for (var i = 0; i < 56 && uit.length < 16; i++) { var d = new Date(basis); d.setDate(basis.getDate() + i); if (kanOp(d, i === 0)) uit.push(d); }
      return uit;
    }
    function stap3() {
      var dagen = dagenlijst();
      if (!dagen.length) { inhoud.innerHTML = '<div class="bk-melding">We vinden de komende weken geen vrije dag. Bel <a href="' + TELLINK + '">' + TEL + '</a>, dan kijken we mee.</div>'; return; }
      if (!k.datum || !dagen.some(function (d) { return isoVan(d) === k.datum; })) { k.datum = isoVan(dagen[0]); k.tijd = null; k.tijdMed = null; }
      inhoud.innerHTML = '<div class="bk-dagen">' + dagen.map(function (d) {
        var iso = isoVan(d);
        return '<button type="button" class="bk-dag' + (iso === k.datum ? ' aan' : '') + '" aria-pressed="' + (iso === k.datum) + '" data-actie="dag" data-datum="' + iso + '" aria-label="' + DAGVOL[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDVOL[d.getMonth()] + '"><span>' + DAGKORT[d.getDay()] + '</span><b>' + d.getDate() + '</b><span>' + MAANDKORT[d.getMonth()] + '</span></button>';
      }).join('') + '</div><div data-bk-tijden></div>';
      var gekozen = inhoud.querySelector('.bk-dag.aan'); if (gekozen) gekozen.parentNode.scrollLeft = Math.max(0, gekozen.offsetLeft - 40);
      laadTijden();
    }
    function lokaleTijden(iso) {
      var d = datumVan(iso), t = data.tijden[(d.getDay() + 6) % 7][1];
      if (!t) return [];
      var nu = new Date(); var vroegst = isoVan(nu) === iso ? nu.getHours() * 60 + nu.getMinutes() + 60 : 0;
      var wie = k.med === 'geen' ? data.team.filter(function (m) { return werkt(m, d); }) : [k.med];
      var uit = [];
      for (var m = minuten(t[0]); m + k.beh.duur <= minuten(t[1]); m += 30) {
        if (m < vroegst) continue;
        for (var i = 0; i < wie.length; i++) { if (m + k.beh.duur <= sluitTijd(d, wie[i])) { uit.push({ tijd: hhmm(m), medewerker: wie[i].key }); break; } }
      }
      return uit;
    }
    function toonTijden(slots, iso) {
      var vak = inhoud.querySelector('[data-bk-tijden]');
      if (!vak || iso !== k.datum) return;
      if (!slots.length) { vak.innerHTML = '<div class="bk-melding">Op ' + datumTekst(iso) + ' is er geen plek meer' + (k.med !== 'geen' ? ' bij ' + esc(k.med.naam) : '') + '. Kies een andere dag, of bel <a href="' + TELLINK + '">' + TEL + '</a>.</div>'; return; }
      var knop = function (x) { return '<button type="button" class="bk-tijd" data-actie="tijd" data-tijd="' + x.tijd + '" data-med="' + x.medewerker + '">' + punt(x.tijd) + (k.med === 'geen' && online !== false ? '<small>' + esc(naamVan(x.medewerker)) + '</small>' : '') + '</button>'; };
      var ochtend = slots.filter(function (x) { return minuten(x.tijd) < 720; }), middag = slots.filter(function (x) { return minuten(x.tijd) >= 720; });
      var h = online === false ? '<p class="bk-noot">Kies je voorkeurstijd op ' + datumTekst(iso) + '. Je stuurt je aanvraag daarna via WhatsApp en wij bevestigen hem.</p>' : '<p class="bk-noot">Vrije tijden op ' + datumTekst(iso) + (k.med !== 'geen' ? ' bij ' + esc(k.med.naam) : '') + '.</p>';
      if (ochtend.length) h += '<div class="bk-dagdeel">Ochtend</div><div class="bk-tijden">' + ochtend.map(knop).join('') + '</div>';
      if (middag.length) h += '<div class="bk-dagdeel">Middag</div><div class="bk-tijden">' + middag.map(knop).join('') + '</div>';
      vak.innerHTML = h;
    }
    function laadTijden() {
      var iso = k.datum, vak = inhoud.querySelector('[data-bk-tijden]');
      if (online === false) { toonTijden(lokaleTijden(iso), iso); return; }
      vak.innerHTML = '<p class="bk-noot">Vrije tijden ophalen voor ' + datumTekst(iso) + '.</p>';
      var med = k.med === 'geen' ? 'geen' : k.med.key;
      fetch('/api/beschikbaar?datum=' + iso + '&medewerker=' + med + '&duur=' + k.beh.duur)
        .then(function (r) { if (!r.ok) throw new Error('geen server'); return r.json(); })
        .then(function (j) { if (!j || !j.ok || !j.slots) throw new Error('geen server'); online = true; toonTijden(j.slots, iso); })
        .catch(function () { online = false; toonTijden(lokaleTijden(iso), iso); });
    }
    /* stap 4: gegevens */
    function overzicht(extra) {
      return '<div class="bk-overzicht"><div><span>Behandeling</span><span>' + esc(kaleNaam(k.beh.naam)) + '</span></div><div><span>Kapper</span><span>' + (open() ? 'Geen voorkeur' : esc(naamVan(k.tijdMed))) + '</span></div><div><span>Wanneer</span><span>' + datumTekst(k.datum) + ', ' + punt(k.tijd) + ' uur</span></div><div><span>Prijs</span><span>' + (isVanaf(k.beh.naam) ? 'vanaf ' : '') + euro(prijsVoor(k.beh, open() ? null : lid(k.tijdMed))) + '</span></div>' + (extra || '') + '</div>';
    }
    function stap4() {
      var kleur = k.beh.soort === 'kleur';
      var knoptekst = online === false ? 'Stuur via WhatsApp' : kleur ? 'Vraag deze afspraak aan' : 'Bevestig je afspraak';
      inhoud.innerHTML = overzicht() + '<form class="formulier" data-bk-form novalidate>' +
        '<div class="veld"><label for="bk-naam-' + s + '">Je naam</label><input id="bk-naam-' + s + '" name="naam" type="text" autocomplete="name" required></div>' +
        '<div class="veld"><label for="bk-tel-' + s + '">Telefoonnummer</label><input id="bk-tel-' + s + '" name="telefoon" type="tel" autocomplete="tel" required></div>' +
        '<div class="veld"><label for="bk-mail-' + s + '">E-mailadres (mag leeg)</label><input id="bk-mail-' + s + '" name="email" type="email" autocomplete="email"></div>' +
        '<div class="veld"><label for="bk-opm-' + s + '">Iets wat we moeten weten? (mag leeg)</label><textarea id="bk-opm-' + s + '" name="opmerking" placeholder="Bijvoorbeeld: eerste keer kleuren."></textarea></div>' +
        '<button class="knop knop-vol knop-groot" type="submit">' + knoptekst + ' ' + ico('pijl') + '</button>' +
        '<p class="nadien">' + (online === false ? 'Je aanvraag staat pas vast als wij hem hebben bevestigd.' : kleur ? 'We bevestigen je kleurafspraak persoonlijk, meestal dezelfde werkdag.' : 'Je afspraak staat direct vast.') + ' Verzetten kan tot twee werkdagen vooraf.</p></form>';
      var form = inhoud.querySelector('[data-bk-form]');
      try { var oud = JSON.parse(localStorage.getItem('vollebergh-klant') || 'null'); if (oud) { form.naam.value = oud.naam || ''; form.telefoon.value = oud.telefoon || ''; form.email.value = oud.email || ''; } } catch (e) {}
      form.addEventListener('submit', function (e) { e.preventDefault(); verstuur(form); });
    }
    function waBericht(b) {
      return 'Hallo Vollebergh Kappers, ik wil graag een afspraak maken.\n\nBehandeling: ' + kaleNaam(b.behandeling) + '\nKapper: ' + (b.voorkeur === 'geen' ? 'geen voorkeur' : naamVan(b.medewerker)) + '\nVoorkeur: ' + datumTekst(b.datum) + ' om ' + punt(b.tijd) + ' uur\nNaam: ' + b.naam + '\nTelefoon: ' + b.telefoon + (b.opmerking ? '\nOpmerking: ' + b.opmerking : '');
    }
    function verstuur(form) {
      var goed = true;
      form.querySelectorAll('[required]').forEach(function (veld) {
        var v = veld.closest('.veld'); var f = v.querySelector('.fout'); if (f) f.remove(); v.classList.remove('mis');
        if (!veld.value.trim()) { goed = false; v.classList.add('mis'); var m = document.createElement('span'); m.className = 'fout'; m.textContent = veld.type === 'tel' ? 'We hebben je nummer nodig om je te bereiken als er iets verandert.' : 'Vul je naam in.'; v.appendChild(m); }
      });
      if (!goed) { var mis = form.querySelector('.mis input'); if (mis) mis.focus(); return; }
      var body = {
        naam: form.naam.value.trim(), telefoon: form.telefoon.value.trim(), email: form.email.value.trim(), opmerking: form.opmerking.value.trim(),
        behandeling: k.beh.naam, categorie: k.beh.cat, soort: k.beh.soort, duur: k.beh.duur, prijs: prijsVoor(k.beh, lid(k.tijdMed)),
        medewerker: k.tijdMed, datum: k.datum, tijd: k.tijd, voorkeur: k.med === 'geen' ? 'geen' : k.med.key,
      };
      try { localStorage.setItem('vollebergh-klant', JSON.stringify({ naam: body.naam, telefoon: body.telefoon, email: body.email })); } catch (e) {}
      var waLink = WA + '?text=' + encodeURIComponent(waBericht(body));
      if (online === false) { window.open(waLink, '_blank', 'noopener'); klaarWhatsApp(waLink); return; }
      var knop = form.querySelector('[type="submit"]'); knop.disabled = true; knop.textContent = 'Even geduld';
      var oudeMelding = form.querySelector('.bk-melding'); if (oudeMelding) oudeMelding.remove();
      fetch('/api/boeking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (a) {
          if (a.j && a.j.ok) { klaarGeboekt(a.j, body); return; }
          if (a.status === 409 || /bezet|vol/i.test((a.j && a.j.fout) || '')) {
            k.tijd = null; k.tijdMed = null; zet(3);
            var vak = inhoud.querySelector('[data-bk-tijden]'); if (vak) vak.insertAdjacentHTML('beforebegin', '<div class="bk-melding" style="margin-bottom:.8rem">Die tijd is net door iemand anders geboekt. Kies een andere tijd.</div>');
            return;
          }
          throw new Error('mislukt');
        })
        .catch(function () {
          knop.disabled = false; knop.innerHTML = 'Probeer opnieuw ' + ico('pijl');
          var m = document.createElement('div'); m.className = 'bk-melding';
          m.innerHTML = 'Het boeken lukte even niet. <a href="' + waLink + '" target="_blank" rel="noopener">Stuur je aanvraag via WhatsApp</a> of bel <a href="' + TELLINK + '">' + TEL + '</a>.';
          form.appendChild(m);
        });
    }
    function afronden(html) {
      stap = 5; elTitel.textContent = TITELS[5]; elNr.textContent = 'Klaar'; elTerug.hidden = true;
      balkjes.forEach(function (b) { b.classList.add('aan'); });
      inhoud.innerHTML = html; naarBoven();
    }
    function icsVan(body, id) {
      var start = body.datum.replace(/-/g, '') + 'T' + body.tijd.replace(':', '') + '00';
      var e = new Date(body.datum + 'T' + body.tijd + ':00'); e.setMinutes(e.getMinutes() + body.duur);
      var eind = isoVan(e).replace(/-/g, '') + 'T' + String(e.getHours()).padStart(2, '0') + String(e.getMinutes()).padStart(2, '0') + '00';
      return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vollebergh Kappers//ServeMore.nl//NL', 'BEGIN:VEVENT', 'UID:' + id + '@volleberghkappers.nl', 'DTSTART:' + start, 'DTEND:' + eind,
        'SUMMARY:Kapper: ' + kaleNaam(body.behandeling) + ' bij ' + naamVan(body.medewerker), 'LOCATION:Vollebergh Kappers, Brede Haven 8, 5211 TL \'s-Hertogenbosch',
        'DESCRIPTION:Verzetten of annuleren tot twee werkdagen vooraf via 073 613 6458.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    }
    function klaarGeboekt(j, body) {
      var kleur = body.soort === 'kleur';
      var voornaam = esc(body.naam.split(' ')[0]);
      var ics = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsVan(body, j.id));
      afronden('<div class="bk-klaar"><span class="vinkje">' + ico('vink') + '</span><h3>' + (kleur ? 'Je aanvraag is binnen' : 'Je afspraak staat vast') + '</h3>' +
        '<p>' + (kleur ? 'Dank je, ' + voornaam + '. We bellen of appen je om de kleurafspraak te bevestigen, meestal dezelfde werkdag.' : 'Tot dan, ' + voornaam + '. Kun je toch niet? Laat het ons minimaal twee werkdagen vooraf weten.') + '</p>' +
        overzicht('<div><span>Afspraaknummer</span><span>' + esc(j.id) + '</span></div>') +
        '<div class="knoppen">' + (kleur ? '' : '<a class="knop knop-vol" href="' + ics + '" download="afspraak-vollebergh-kappers.ics">' + ico('kalender') + ' Zet in je agenda</a>') + '<button type="button" class="knop knop-lijn" data-actie="opnieuw">Nog een afspraak plannen</button></div></div>');
    }
    function klaarWhatsApp(waLink) {
      afronden('<div class="bk-klaar"><span class="vinkje">' + ico('whatsapp') + '</span><h3>Verstuur je bericht</h3>' +
        '<p>Je aanvraag staat klaar in WhatsApp. Verstuur het bericht, dan bevestigen we je afspraak zo snel mogelijk. Pas na onze bevestiging staat hij vast.</p>' + overzicht() +
        '<div class="knoppen"><a class="knop knop-vol" href="' + waLink + '" target="_blank" rel="noopener">' + ico('whatsapp') + ' Open WhatsApp opnieuw</a><a class="knop knop-lijn" href="' + TELLINK + '">' + ico('telefoon') + ' Liever bellen: ' + TEL + '</a></div></div>');
    }
    function opnieuw() { k.beh = null; k.datum = null; k.tijd = null; k.tijdMed = null; if (!vastMed) k.med = null; zet(1); }

    inhoud.addEventListener('click', function (e) {
      var b = e.target.closest('[data-actie]'); if (!b) return;
      var a = b.dataset.actie;
      if (a === 'cat') { k.cat = b.dataset.cat; stap1(); }
      else if (a === 'wis-med') { vastMed = false; k.med = null; stap1(); voet(); }
      else if (a === 'beh') {
        var c = data.tarieven.filter(function (x) { return x.key === k.cat; })[0];
        var r = c.regels.filter(function (x) { return x[0] === b.dataset.naam; })[0];
        k.beh = { cat: c.key, naam: r[0], prijs: r[1], duur: duurVan(c.key, r[0]), soort: c.key === 'kleuren' ? 'kleur' : 'knip' };
        k.datum = null; k.tijd = null; k.tijdMed = null;
        zet(vastMed && k.med ? 3 : 2);
      }
      else if (a === 'med') { k.med = b.dataset.key === 'geen' ? 'geen' : lid(b.dataset.key); vastMed = false; k.datum = null; k.tijd = null; k.tijdMed = null; zet(3); }
      else if (a === 'dag') {
        k.datum = b.dataset.datum; k.tijd = null; k.tijdMed = null;
        inhoud.querySelectorAll('.bk-dag').forEach(function (x) { x.classList.toggle('aan', x === b); x.setAttribute('aria-pressed', x === b); });
        voet(); laadTijden();
      }
      else if (a === 'tijd') { k.tijd = b.dataset.tijd; k.tijdMed = b.dataset.med; zet(4); }
      else if (a === 'opnieuw') { opnieuw(); }
    });

    return {
      open: function (pre) {
        pre = pre || {};
        return laadData().then(function () {
          var gewijzigd = false;
          if (pre.kapper) { var m = lid(pre.kapper); if (m && m.boekbaar !== false) { k.med = m; vastMed = true; k.beh = null; k.datum = null; k.tijd = null; k.tijdMed = null; gewijzigd = true; } }
          if (pre.cat && CATS.some(function (c) { return c[0] === pre.cat; })) { k.cat = pre.cat; gewijzigd = true; }
          if (gewijzigd || stap === 0) zet(1); else if (stap === 5) opnieuw();
        }).catch(function () {
          inhoud.innerHTML = '<div class="bk-melding">Het boekingssysteem laadt niet. Bel <a href="' + TELLINK + '">' + TEL + '</a> of stuur een <a href="' + WA + '" target="_blank" rel="noopener">WhatsApp</a>, dan plannen we je in.</div>';
        });
      },
    };
  }

  /* ------------------------------------------------------- inbouw en venster */
  var inlineEl = document.querySelector('[data-boeken-inline]');
  var inline = inlineEl ? maak(inlineEl, false) : null;
  var widget = null, startknop = null, scrim = null, widgetEl = null, sluitTimer = null;
  var smal = function () { return window.matchMedia('(max-width: 860px)').matches; };

  function sluitWidget() {
    if (!widgetEl || widgetEl.hidden) return;
    widgetEl.classList.remove('open'); scrim.classList.remove('open'); startknop.classList.remove('weg'); startknop.setAttribute('aria-expanded', 'false');
    clearTimeout(sluitTimer);
    sluitTimer = setTimeout(function () { widgetEl.hidden = true; scrim.hidden = true; }, 320);
    if (!smal()) startknop.focus({ preventScroll: true });
  }
  function bouwWidget() {
    startknop = document.createElement('button');
    startknop.type = 'button'; startknop.className = 'bk-start'; startknop.setAttribute('aria-expanded', 'false'); startknop.setAttribute('aria-controls', 'boekvenster');
    startknop.innerHTML = '<span class="rondje">' + ico('kalender') + '</span><span>Plan je afspraak</span>';
    scrim = document.createElement('div'); scrim.className = 'bk-scrim'; scrim.hidden = true;
    widgetEl = document.createElement('section');
    widgetEl.className = 'bk bk-widget'; widgetEl.id = 'boekvenster'; widgetEl.hidden = true;
    widgetEl.setAttribute('role', 'dialog'); widgetEl.setAttribute('aria-label', 'Afspraak plannen');
    document.body.appendChild(startknop); document.body.appendChild(scrim); document.body.appendChild(widgetEl);
    widget = maak(widgetEl, true, sluitWidget);
    startknop.addEventListener('click', function () { openWidget(); });
    scrim.addEventListener('click', sluitWidget);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !widgetEl.hidden) sluitWidget(); });
  }
  function openWidget(pre) {
    clearTimeout(sluitTimer);
    widgetEl.hidden = false; scrim.hidden = false;
    widget.open(pre);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      widgetEl.classList.add('open'); scrim.classList.add('open'); startknop.classList.add('weg'); startknop.setAttribute('aria-expanded', 'true');
      var x = widgetEl.querySelector('[data-bk-sluit]'); if (x) x.focus({ preventScroll: true });
    }); });
  }
  function voorkeurUit(url) { var p = new URL(url, location.href).searchParams; return { kapper: p.get('kapper'), cat: p.get('cat') || (p.get('soort') === 'kleur' ? 'kleuren' : null) }; }

  if (inline) inline.open(voorkeurUit(location.href)); else bouwWidget();

  /* Elke knop naar de afspraakpagina opent het venster (of scrolt naar het paneel
     op de afspraakpagina zelf). Zonder JavaScript blijft het een gewone link. */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !/^afspraak\.html(?:[?#]|$)/.test(a.getAttribute('href'))) return;
    e.preventDefault();
    var menuknop = document.querySelector('[data-menuknop][aria-expanded="true"]'); if (menuknop) menuknop.click();
    var pre = voorkeurUit(a.href);
    if (inline) { inline.open(pre); inlineEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    else openWidget(pre);
  });
})();
