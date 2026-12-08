/* Demomodus voor statische hosting (bijv. GitHub Pages), powered by Mettafel.
   Draait de site zonder server.js, dan beantwoordt dit script de api-aanroepen
   zelf, zodat bestellen toch te proberen is. Bestellingen blijven dan alleen in
   deze browser (localStorage) en komen NIET bij de zaak aan. Met server.js erbij
   gaat alles gewoon naar de echte backend. */
(function () {
  'use strict';
  var echt = window.fetch.bind(window);
  var MAX_PER_KWARTIER = 6;

  function lees() { try { return JSON.parse(localStorage.getItem('beekveld-demo-bestelling')) || []; } catch (e) { return []; } }
  function schrijf(lijst) { try { localStorage.setItem('beekveld-demo-bestelling', JSON.stringify(lijst)); } catch (e) {} }
  function antwoord(status, data) {
    return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } });
  }
  function bezetting(datum) {
    var bezet = {};
    lees().forEach(function (b) {
      if (b.afhaaldatum === datum && b.tijd) bezet[b.tijd] = (bezet[b.tijd] || 0) + 1;
    });
    return bezet;
  }

  function nep(url, opties) {
    var u = new URL(url, location.href);
    var pad = u.pathname.replace(/^.*\/api\//, '');
    if (pad === 'afhaaltijden') {
      var datum = u.searchParams.get('datum') || '';
      return antwoord(200, { ok: true, datum: datum, max: MAX_PER_KWARTIER, bezet: bezetting(datum), demo: true });
    }
    if (pad === 'bestelling' && opties && String(opties.method).toUpperCase() === 'POST') {
      var item = {};
      try { item = JSON.parse(opties.body || '{}'); } catch (e) {}
      if (item.afhaaldatum && item.tijd && (bezetting(item.afhaaldatum)[item.tijd] || 0) >= MAX_PER_KWARTIER) {
        var tekst = 'Dat tijdstip zit net vol. Kies een andere afhaaltijd.';
        return antwoord(409, { ok: false, vol: true, fout: tekst, velden: { afhaaltijd: tekst } });
      }
      var lijst = lees();
      item.status = 'nieuw';
      item.id = 'B-' + new Date().getFullYear() + '-' + String(lijst.length + 1).padStart(4, '0');
      lijst.unshift(item);
      schrijf(lijst);
      return antwoord(201, { ok: true, id: item.id, status: item.status, afhaaltijd: item.afhaaltijd, totaal: item.totaal, demo: true });
    }
    return antwoord(404, { ok: false });
  }

  window.fetch = function (invoer, opties) {
    var url = typeof invoer === 'string' ? invoer : (invoer && invoer.url) || '';
    if (!/(^|\/)api\//.test(url.replace(location.origin, ''))) return echt(invoer, opties);
    return echt(invoer, opties).then(function (r) {
      var type = r.headers.get('content-type') || '';
      if (type.indexOf('application/json') === -1 || r.status === 404 || r.status === 405) return nep(url, opties);
      return r;
    }, function () { return nep(url, opties); });
  };
})();
