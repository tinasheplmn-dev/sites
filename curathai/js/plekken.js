/* plekken.js: zet bij elke retraite hoeveel plekken er nog vrij zijn, uit het boekingssysteem.
   Lukt het ophalen niet (statische host), dan blijft de stand uit de laatste bouw staan. */
(function () {
  'use strict';
  var vakken = document.querySelectorAll('[data-plekken]');
  if (!vakken.length || !window.fetch) return;
  fetch('api/app/info', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.ok || !j.producten) return;
      Array.prototype.forEach.call(vakken, function (el) {
        var p = j.producten.filter(function (x) { return x.id === el.getAttribute('data-plekken'); })[0];
        if (!p || p.vrij == null) return;
        var span = el.querySelector('span');
        if (!span) return;
        span.textContent = p.vrij > 0 ? 'Nog ' + p.vrij + ' van de ' + (p.max || 10) + ' plekken vrij' : 'Vol: app Juniska voor de wachtlijst';
        el.classList.toggle('weinig', p.vrij > 0 && p.vrij <= 3);
        el.classList.toggle('vol', p.vrij === 0);
      });
    })
    .catch(function () {});
})();
