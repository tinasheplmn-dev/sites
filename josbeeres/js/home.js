/* Jos Beeres: het drieluik op de homepage (aanbiedingen, populair, wijnpakketten) met een schuivende tab-indicator. */
(function () {
  'use strict';
  var tabs = document.querySelector('[data-tabs]'); if (!tabs) return;
  var knoppen = [].slice.call(tabs.querySelectorAll('[data-tab]'));
  var schuif = tabs.querySelector('.schuif');
  var panelen = [].slice.call(document.querySelectorAll('.tabpaneel'));
  function zet(knop) {
    knoppen.forEach(function (k) { k.setAttribute('aria-selected', String(k === knop)); });
    panelen.forEach(function (p) { p.classList.toggle('actief', p.id === knop.getAttribute('aria-controls')); });
    if (schuif) { schuif.style.left = knop.offsetLeft + 'px'; schuif.style.width = knop.offsetWidth + 'px'; }
  }
  knoppen.forEach(function (k) { k.addEventListener('click', function () { zet(k); }); });
  window.addEventListener('resize', function () { zet(knoppen.find(function (k) { return k.getAttribute('aria-selected') === 'true'; }) || knoppen[0]); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { zet(knoppen[0]); });
  zet(knoppen[0]);
})();
