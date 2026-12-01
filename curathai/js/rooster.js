/* rooster.js: haalt het actuele weekrooster op uit het boekingssysteem, zodat de website
   altijd gelijk loopt met wat Juniska in het beheer aanpast. Lukt het niet (bijvoorbeeld op
   een statische host), dan blijft het rooster uit de laatste bouw gewoon staan. */
(function () {
  'use strict';
  var doos = document.querySelector('[data-rooster]');
  if (!doos || !window.fetch) return;
  var DAGEN = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  fetch('api/app/rooster', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.ok || !j.rooster || !j.rooster.length) return;
      var html = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
        var lessen = j.rooster.filter(function (l) { return l.dag === d; });
        if (!lessen.length) return '';
        return '<div class="dag"><h3>' + DAGEN[d] + '</h3>' + lessen.map(function (l) {
          return '<div class="les' + (/pilates/i.test(l.activiteit) ? ' pilates' : '') + '"><b>' + esc(l.tijd.replace(':', '.')) + '</b><span>' + esc(l.activiteit) + '</span><small>' + esc(l.locatie) + ' · tot ' + esc(l.eind.replace(':', '.')) + '</small></div>';
        }).join('') + '</div>';
      }).join('');
      if (html) doos.innerHTML = html;
    })
    .catch(function () {});
})();
