(function () {
  const $ = s => document.querySelector(s);
  const naar = new URLSearchParams(location.search).get('naar') || '';
  const terug = new URLSearchParams(location.search).get('terug') || '';
  let email = '';
  function toon(stap) { document.querySelectorAll('[data-stap]').forEach(s => { s.hidden = s.dataset.stap !== stap; }); }
  function fout(tekst) { document.querySelectorAll('[data-fout]').forEach(f => { f.hidden = !tekst; f.textContent = tekst || ''; }); }
  if (new URLSearchParams(location.search).get('fout') === 'verlopen') fout('Die link is verlopen of al gebruikt. Vraag een nieuwe aan.');

  async function post(body) {
    const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json();
  }
  async function stuur() {
    fout('');
    const d = await post({ actie: 'link', email, naar });
    if (d.fout) return fout(d.fout);
    $('[data-email]').textContent = email;
    const lok = $('[data-lokaal]');
    if (d.lokaal) { lok.hidden = false; lok.innerHTML = `Lokaal, zonder mailsleutel: je code is <strong>${d.code}</strong> of <a href="${d.link}">klik hier</a>.`; }
    toon('code'); $('#code').focus();
  }
  $('[data-form-email]').addEventListener('submit', e => {
    e.preventDefault(); email = $('#email').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fout('Vul een geldig e-mailadres in.');
    stuur();
  });
  $('[data-opnieuw]').addEventListener('click', stuur);
  $('[data-form-code]').addEventListener('submit', async e => {
    e.preventDefault(); fout('');
    const d = await post({ actie: 'code', email, code: $('#code').value });
    if (d.fout) return fout(d.fout);
    location.href = terug || (d.beheer && naar === 'beheer' ? '/app/beheer' : '/app');
  });
})();
