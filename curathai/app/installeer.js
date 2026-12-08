/* installeer.js: uitleg "zet de app op je beginscherm", gedeeld door de klant-app en het beheer.
   - Elk element met [data-installeer] opent de uitleg (stap voor stap, per apparaat).
   - Staat de app al op het beginscherm, dan krijgt <html> de klasse ct-geinstalleerd
     en verbergt installeer.css alle [data-installeer]-knoppen.
   - Op Android en in Chrome/Edge installeert de knop direct als de browser dat aanbiedt.
   Geen afhankelijkheden; de iconen zitten in dit bestand. */
(function () {
  'use strict';

  var ua = navigator.userAgent || '';
  var android = /android/i.test(ua);
  var ios = !android && (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|LinkedInApp|GSA\/|Snapchat|TikTok/i.test(ua);
  var iosSafari = ios && /safari/i.test(ua) && !/crios|fxios|edgios|opios|duckduckgo/i.test(ua) && !inApp;
  var macSafari = !ios && /macintosh/i.test(ua) && /safari/i.test(ua) && !/chrome|chromium|edg\//i.test(ua);
  var geinstalleerd = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  var aanbod = null;   /* het installatie-aanbod van Chrome/Edge (beforeinstallprompt) */

  if (geinstalleerd) document.documentElement.classList.add('ct-geinstalleerd');
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); aanbod = e; });
  window.addEventListener('appinstalled', function () { aanbod = null; document.documentElement.classList.add('ct-geinstalleerd'); sluit(); });

  var ICOON = {
    deel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M7 10.5H6a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.500a2 2 0 0 0-2-2h-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plusvak: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    puntjes: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="19" r="1.9" fill="currentColor"/></svg>',
    vink: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    scherm: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.500v6M9.500 11l2.500 2.500 2.500-2.500M8 20h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 16.500h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    sluit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function stap(nr, icoon, titel, uitleg) {
    return '<li class="cti-stap"><span class="cti-nr">' + nr + '</span><div><b>' + titel + '</b><p>' + uitleg + '</p></div><span class="cti-icoon">' + ICOON[icoon] + '</span></li>';
  }

  function inhoud(tab, naam, beheer) {
    var html = '';
    if (tab === 'iphone') {
      if (ios && !iosSafari) {
        html += '<div class="cti-let"><b>Open deze pagina eerst in Safari.</b><p>Je zit nu in een andere app of browser. Kopieer de link, open Safari (het blauwe kompas) en plak de link bovenin.</p><button type="button" class="cti-knop cti-rand" data-cti-kopieer>Kopieer de link</button></div>';
      }
      html += '<ol class="cti-stappen">' +
        stap(1, 'deel', 'Tik op de Deel-knop', 'Het vierkantje met het pijltje omhoog, onderaan in Safari. Niet te zien? Tik eerst op de drie puntjes.') +
        stap(2, 'plusvak', 'Kies "Zet op beginscherm"', 'Schuif het lijstje een stukje omhoog tot je deze regel ziet.') +
        stap(3, 'vink', 'Tik op "Voeg toe"', 'Rechtsboven. Het icoon ' + esc(naam) + ' staat nu tussen je andere apps.') +
        '</ol>';
    } else if (tab === 'android') {
      if (aanbod) html += '<button type="button" class="cti-knop cti-vol" data-cti-nu>Installeer nu</button><p class="cti-of">Werkt de knop niet? Doe het dan zo:</p>';
      html += '<ol class="cti-stappen">' +
        stap(1, 'puntjes', 'Tik op de drie puntjes', 'Rechtsboven in Chrome.') +
        stap(2, 'plusvak', 'Kies "App installeren"', 'Soms heet het "Toevoegen aan startscherm".') +
        stap(3, 'vink', 'Tik op "Installeren"', 'Het icoon ' + esc(naam) + ' staat nu tussen je andere apps.') +
        '</ol>';
    } else {
      if (aanbod) html += '<button type="button" class="cti-knop cti-vol" data-cti-nu>Installeer nu</button><p class="cti-of">Werkt de knop niet? Doe het dan zo:</p>';
      html += '<h3 class="cti-tussen">In Safari op een Mac</h3><ol class="cti-stappen">' +
        stap(1, 'deel', 'Klik op de Deel-knop', 'Rechtsboven in Safari. Of klik in de menubalk op Bestand.') +
        stap(2, 'dock', 'Kies "Zet in Dock"', 'De app krijgt een eigen icoon onderaan je scherm.') +
        '</ol><h3 class="cti-tussen">In Chrome of Edge</h3><ol class="cti-stappen">' +
        stap(1, 'scherm', 'Klik op het installeer-icoon', 'Rechts in de adresbalk: een schermpje met een pijltje.') +
        stap(2, 'vink', 'Klik op "Installeren"', 'De app opent voortaan in een eigen venster.') +
        '</ol>';
    }
    html += '<p class="cti-na">' + (beheer
      ? 'Open daarna de app vanaf je beginscherm en log één keer in met je wachtwoord. Daarna blijf je ingelogd.'
      : 'Open de app daarna vanaf je beginscherm. Boeken gaat dan met één tik.') + '</p>';
    return html;
  }

  var venster = null;
  function sluit() { if (venster) { if (venster.open) venster.close(); venster.remove(); venster = null; } }

  function toon(opties) {
    opties = opties || {};
    var naam = opties.naam || document.querySelector('meta[name="apple-mobile-web-app-title"]') && document.querySelector('meta[name="apple-mobile-web-app-title"]').content || 'Cura Thai';
    var beheer = !!opties.beheer || /\/beheer\//.test(location.pathname);
    var tab = ios ? 'iphone' : android ? 'android' : 'computer';
    sluit();
    venster = document.createElement('dialog');
    venster.className = 'cti';
    venster.setAttribute('aria-labelledby', 'cti-titel');
    document.body.appendChild(venster);

    function teken() {
      var tabs = [['iphone', 'iPhone'], ['android', 'Android'], ['computer', 'Computer']];
      venster.innerHTML = '<div class="cti-kop"><h2 id="cti-titel">Zet ' + esc(naam) + ' op je beginscherm</h2><button type="button" class="cti-sluit" data-cti-sluit aria-label="Sluiten">' + ICOON.sluit + '</button></div>' +
        '<p class="cti-intro">Dan open je ' + (beheer ? 'het beheer' : 'de app') + ' met één tik, net als een gewone app. Het duurt een halve minuut.</p>' +
        '<div class="cti-tabs" role="group" aria-label="Kies je apparaat">' + tabs.map(function (t) { return '<button type="button" data-cti-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cti-lijf">' + inhoud(tab, naam, beheer) + '</div>' +
        '<button type="button" class="cti-knop cti-rand cti-klaar" data-cti-sluit>Sluiten</button>';
    }
    teken();

    venster.addEventListener('click', function (e) {
      if (e.target === venster) return sluit();
      var t = e.target.closest('[data-cti-sluit],[data-cti-tab],[data-cti-nu],[data-cti-kopieer]');
      if (!t) return;
      if (t.hasAttribute('data-cti-sluit')) return sluit();
      if (t.hasAttribute('data-cti-tab')) { tab = t.getAttribute('data-cti-tab'); teken(); return; }
      if (t.hasAttribute('data-cti-nu') && aanbod) { aanbod.prompt(); if (aanbod.userChoice) aanbod.userChoice.then(function (k) { if (k && k.outcome === 'accepted') sluit(); }); return; }
      if (t.hasAttribute('data-cti-kopieer')) {
        var klaar = function () { t.textContent = 'Gekopieerd. Open nu Safari'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(klaar, function () { window.prompt('Kopieer deze link:', location.href); });
        else window.prompt('Kopieer deze link:', location.href);
      }
    });
    venster.addEventListener('close', function () { if (venster) { venster.remove(); venster = null; } });
    if (venster.showModal) venster.showModal(); else venster.setAttribute('open', '');
  }

  function weg(sleutel) { try { return !!localStorage.getItem('ct_inst_' + sleutel); } catch (e) { return false; } }
  document.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('[data-installeer-weg]');
    if (w) {
      try { localStorage.setItem('ct_inst_' + w.getAttribute('data-installeer-weg'), '1'); } catch (x) {}
      var blok = w.closest('[data-installeer-blok]'); if (blok) blok.remove();
      return;
    }
    var t = e.target.closest && e.target.closest('[data-installeer]');
    if (!t) return;
    e.preventDefault();
    toon({ naam: t.getAttribute('data-installeer') || undefined });
  });

  window.CTInstalleer = { toon: toon, geinstalleerd: geinstalleerd, ios: ios, android: android, weg: weg };
})();
