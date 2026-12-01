/* Werk en merken: de sites in ontwikkeling draaien live in een frame, zodat elke update
   op die sites hier vanzelf zichtbaar is. Frames laden pas als ze in beeld komen. */
(function () {
  'use strict';
  var schermen = [].slice.call(document.querySelectorAll('[data-live]'));
  if (!schermen.length) return;

  function schaal(el) {
    var f = el.querySelector('iframe'); if (!f) return;
    f.style.transform = 'scale(' + (el.clientWidth / Number(el.getAttribute('data-w'))) + ')';
  }
  function laad(el) {
    if (el.querySelector('iframe') || !el.offsetWidth) return;
    var f = document.createElement('iframe');
    f.src = el.getAttribute('data-src');
    f.width = el.getAttribute('data-w'); f.height = el.getAttribute('data-h');
    f.title = 'Voorbeeld van de site van ' + (el.closest('[aria-label]') || {}).getAttribute('aria-label');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    f.setAttribute('tabindex', '-1');
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.addEventListener('load', function () { el.classList.add('geladen'); });
    el.appendChild(f); schaal(el);
  }

  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function (it) { it.forEach(function (x) { schaal(x.target); laad(x.target); }); }); schermen.forEach(function (el) { ro.observe(el); }); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (it) { it.forEach(function (x) { if (x.isIntersecting) { laad(x.target); } }); }, { rootMargin: '500px 0px' });
    schermen.forEach(function (el) { io.observe(el); });
  } else schermen.forEach(laad);

  /* proberen: pas na een klik reageert de site, zodat de pagina gewoon blijft scrollen */
  function zet(kaart, aan) {
    kaart.classList.toggle('actief', aan);
    kaart.querySelectorAll('iframe').forEach(function (f) { f.setAttribute('tabindex', aan ? '0' : '-1'); });
    var k = kaart.querySelector('[data-probeer]');
    if (k) { k.setAttribute('aria-pressed', aan ? 'true' : 'false'); k.querySelector('span').textContent = aan ? 'Klaar met proberen' : 'Probeer de site'; }
    if (aan && 'IntersectionObserver' in window) {
      var weg = new IntersectionObserver(function (it) { if (!it[0].isIntersecting) { zet(kaart, false); weg.disconnect(); } });
      weg.observe(kaart);
    }
  }
  document.querySelectorAll('.komt').forEach(function (kaart) {
    var t = kaart.querySelector('.toestellen');
    t.addEventListener('click', function () { if (!kaart.classList.contains('actief')) zet(kaart, true); });
    var k = kaart.querySelector('[data-probeer]');
    if (k) k.addEventListener('click', function () { zet(kaart, !kaart.classList.contains('actief')); if (kaart.classList.contains('actief')) { var f = kaart.querySelector('.scherm iframe'); var r = t.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
  });
})();
