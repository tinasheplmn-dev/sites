/* demo.js: alleen in de GitHub Pages-versie.
   De scan heeft de server nodig (Google, Claude, opslag). Die draait hier
   niet, dus we zeggen dat eerlijk in plaats van een foutmelding te tonen. */
(function () {
  var en = document.documentElement.lang === 'en';
  var T = en ? {
    kop: 'This is a preview of the website',
    tekst: 'The scan itself runs on the live server, which this preview does not have. Everything else works: pages, prices and the commission checker.',
    knop: 'Back to the homepage'
  } : {
    kop: 'Dit is een voorbeeldversie van de website',
    tekst: 'De scan zelf draait op de live server, en die hoort niet bij deze voorbeeldversie. De rest werkt wel: alle pagina\u0027s, de prijzen en de commissie-checker.',
    knop: 'Terug naar de homepage'
  };

  function melding() {
    var start = document.getElementById('start');
    if (!start) return;
    var wrap = start.querySelector('.wrap') || start;
    var veld = wrap.querySelector('[data-scanveld]');
    if (veld) veld.remove();
    var hint = wrap.querySelector('.scan-hint, .voorbeelden');
    if (hint) hint.remove();
    var doos = document.createElement('div');
    doos.className = 'scan-fout';
    doos.style.cssText = 'background:rgba(255,253,248,.12);color:inherit;border:1.5px solid rgba(226,197,142,.5);max-width:620px;text-align:left';
    var b = document.createElement('b'); b.textContent = T.kop;
    var p = document.createElement('p'); p.textContent = T.tekst;
    p.style.cssText = 'margin-top:.4rem;font-weight:400;max-width:none';
    var a = document.createElement('a');
    a.className = 'knop knop-messing'; a.style.marginTop = '1rem';
    a.href = en ? 'en/index.html' : 'index.html'; a.textContent = T.knop;
    doos.appendChild(b); doos.appendChild(p); doos.appendChild(a);
    doos.hidden = false;
    wrap.appendChild(doos);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', melding);
  else melding();
})();
