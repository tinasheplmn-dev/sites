/* Ledenapp van Winners Circle. Eén pagina, vijf tabbladen, alles via /api. */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const euro = c => '€ ' + (Number(c || 0) / 100).toFixed(2).replace('.', ',').replace(/,00$/, ',-');
  const DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  const DAGEN_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const CREDIT_EEN = { group: 'credit voor groepslessen', private_group: 'credit voor je groepje', duo: 'duo-credit', personal: 'personal-training-credit', small_group: 'small-group-credit' };
  const lesCache = {};
  const CREDIT_NAMEN = { group: 'groepsles-credits', private_group: 'credits voor je groepje', duo: 'duo-credits', personal: 'personal-training-credits', small_group: 'small-group-credits' };
  const dagVan = iso => { const [j, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(j, m - 1, d)); };
  const kortDatum = iso => { const d = dagVan(iso); return `${DAGEN[d.getUTCDay()]} ${d.getUTCDate()} ${MAANDEN[d.getUTCMonth()]}`; };
  const langDatum = iso => { const d = dagVan(iso); return `${DAGEN_LANG[d.getUTCDay()]} ${d.getUTCDate()} ${MAANDEN[d.getUTCMonth()]}`; };
  const vandaagIso = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  const plusDagen = (iso, n) => { const d = dagVan(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const maandagVan = iso => { const d = dagVan(iso); const w = (d.getUTCDay() + 6) % 7; return plusDagen(iso, -w); };

  const api = async (pad, body) => {
    const r = await fetch(pad, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const d = await r.json().catch(() => ({ fout: 'Geen antwoord van de server.' }));
    if (r.status === 401 && !body) d.uitgelogd = true;
    return d;
  };
  let toastTimer;
  function toast(tekst) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = tekst; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3200); }

  /* dialoog */
  const dlg = $('[data-dialoog]');
  function dialoog({ kop, inhoud, knoppen }) {
    $('[data-d-kop]').textContent = kop; $('[data-d-inhoud]').innerHTML = inhoud;
    const k = $('[data-d-knoppen]'); k.innerHTML = '';
    (knoppen || [{ tekst: 'Sluiten', klasse: 'stil' }]).forEach(b => { const el = document.createElement('button'); el.className = 'knop ' + (b.klasse || ''); el.textContent = b.tekst; el.onclick = async () => { if (b.actie) { el.disabled = true; const r = await b.actie(); el.disabled = false; if (r === false) return; } dlg.close(); }; k.appendChild(el); });
    dlg.showModal();
    return dlg;
  }

  /* status */
  let ik = null, beheer = false, mijnData = null;
  const panelen = {};
  $$('[data-paneel]').forEach(p => { panelen[p.dataset.paneel] = p; });

  async function laadIk() {
    const d = await api('/api/auth');
    ik = d.lid; beheer = d.beheer;
    const wie = $('[data-wie]');
    wie.innerHTML = ik
      ? `${beheer ? '<a class="knop klein rand" href="/app/beheer">Beheer</a>' : ''}<span class="klein">${esc(ik.name || ik.email)}</span>`
      : '<a class="knop klein stil" href="/app/inloggen">Inloggen</a>';
  }

  /* ── tabbladen ── */
  function toonTab(naam) {
    if (!panelen[naam]) naam = 'vandaag';
    Object.entries(panelen).forEach(([k, p]) => { p.hidden = k !== naam; });
    $$('[data-tab]').forEach(a => a.classList.toggle('actief', a.dataset.tab === naam));
    ({ vandaag, rooster, prive, shop, mij })[naam]();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => toonTab(location.hash.slice(1).split('?')[0] || 'vandaag'));

  /* ── Vandaag ── */
  async function vandaag() {
    const p = panelen.vandaag;
    if (!ik) {
      const v = await api('/api/rooster?volgende=3');
      p.innerHTML = `<h1>Train mee</h1><p class="dim">Kies een les en schrijf je in. Je eerste training is gratis; daarna kies je een strippenkaart of abonnement.</p>
        <h2 style="margin-top:1rem">Eerstvolgende lessen</h2>${(v.lessen || []).map(lesKaart).join('') || '<p class="leeg-staat">Nog geen lessen ingepland.</p>'}
        <a class="knop breed" href="#rooster" style="margin-top:.5rem">Bekijk het hele rooster</a>
        <p class="hint" style="margin-top:1.2rem">Al lid? <a href="/app/inloggen">Log in</a> en je ziet meteen je eigen rooster en saldo.</p>`;
      koppelLesKnoppen(p); return;
    }
    mijnData = await api('/api/mij'); if (mijnData.uitgelogd) { ik = null; return vandaag(); }
    const m = mijnData; const volgende = m.agenda[0];
    const saldoRegels = Object.entries(m.saldo).filter(([, n]) => n > 0).map(([t, n]) => `<div class="kaart" style="margin:0"><div class="cijfer">${n}</div><div class="klein dim">${esc(CREDIT_NAMEN[t] || t)}</div></div>`).join('');
    p.innerHTML = `<h1>Hoi ${esc((m.lid.name || '').split(' ')[0] || 'bokser')}.</h1>
      ${volgende ? `<div class="kaart accent"><div class="label">Je volgende training</div><h2 style="margin:.3rem 0">${esc(volgende.naam)}</h2><p class="dim" style="margin:0">${esc(volgende.dag)} om ${volgende.tijd}${volgende.status === 'waitlist' ? ' · <span class="tag oranje">wachtlijst</span>' : ''}</p></div>`
        : `<div class="kaart accent"><div class="label">Niets gepland</div><h2 style="margin:.3rem 0">Wanneer train je weer?</h2><a class="knop" href="#rooster" style="margin-top:.5rem">Kies een les</a></div>`}
      <div class="raster-2" style="margin:.8rem 0">${m.onbeperkt ? `<div class="kaart" style="margin:0"><div class="cijfer verloop-tekst">∞</div><div class="klein dim">onbeperkt groepslessen</div></div>` : ''}${saldoRegels}</div>
      ${!m.onbeperkt && !saldoRegels ? `<div class="melding">Je hebt nog geen credits. ${m.lid.status === 'lead' ? 'Je eerste groepsles is gratis: kies hem in het rooster.' : '<a href="#shop">Koop een strippenkaart of abonnement</a>.'}</div>` : ''}
      <h2 style="margin-top:1.2rem">Komende afspraken</h2>
      ${m.agenda.length ? m.agenda.map(agendaRegel).join('') : '<p class="leeg-staat">Nog niets gepland. <a href="#rooster">Naar het rooster</a></p>'}`;
    koppelAgenda(p);
  }
  function agendaRegel(a) {
    return `<div class="les ${a.status === 'waitlist' ? '' : 'mijn'}" style="--kleur:${esc(a.kleur)}" data-agenda="${esc(a.id)}" data-soort="${a.soort}">
      <div class="tijd">${a.tijd}<small>${esc(kortDatum(a.datum))}</small></div>
      <div class="groei"><div class="naam">${esc(a.naam)}</div><div class="meta">${a.status === 'waitlist' ? '<span class="tag oranje">wachtlijst</span>' : a.status === 'requested' ? '<span class="tag oranje">aangevraagd</span>' : '<span class="tag groen">ingeschreven</span>'}</div></div>
      <button class="knop klein stil" data-afmelden>Afmelden</button></div>`;
  }
  function koppelAgenda(p) {
    $$('[data-afmelden]', p).forEach(b => b.onclick = () => {
      const el = b.closest('[data-agenda]'); const uren = (mijnData && mijnData.regels.annuleren_uren) || 24;
      dialoog({ kop: 'Afmelden?', inhoud: `<p>Meld je je minstens ${uren} uur van tevoren af, dan krijg je je credit terug. Daarna niet meer.</p>`,
        knoppen: [{ tekst: 'Ja, afmelden', klasse: 'rood', actie: async () => { const r = el.dataset.soort === 'les' ? await api('/api/rooster', { actie: 'af', boeking: el.dataset.agenda }) : await api('/api/mij', { actie: 'afspraak_af', id: el.dataset.agenda }); if (r.fout) { toast(r.fout); return false; } toast(r.teruggegeven ? 'Afgemeld. Je credit staat weer op je saldo.' : 'Afgemeld.'); vandaag(); } }, { tekst: 'Toch niet', klasse: 'stil' }] });
    });
  }

  /* ── Rooster ── */
  let week = maandagVan(vandaagIso()), gekozenDag = vandaagIso();
  function lesKaart(l) {
    lesCache[l.id] = l;
    const bollen = Array.from({ length: l.capaciteit }, (_, i) => `<i class="${i < l.bezet ? (l.mijn === 'booked' && i === l.bezet - 1 ? 'ik' : 'vol') : ''}"></i>`).join('');
    const vol = l.vrij === 0;
    const knop = l.status !== 'scheduled' ? '<span class="tag rood">geannuleerd</span>'
      : l.voorbij ? '<span class="tag">voorbij</span>'
      : l.mijn === 'attended' ? '<span class="tag groen">aanwezig</span>'
      : l.mijn === 'booked' ? `<button class="knop klein stil" data-af="${esc(l.mijn_boeking)}">Afmelden</button>`
      : l.mijn === 'waitlist' ? `<button class="knop klein stil" data-af="${esc(l.mijn_boeking)}">Wachtlijst ×</button>`
      : `<button class="knop klein ${vol ? 'rand' : ''}" data-boek="${esc(l.id)}">${vol ? 'Wachtlijst' : 'Inschrijven'}</button>`;
    return `<div class="les klikbaar ${l.voorbij ? 'voorbij' : ''} ${l.mijn === 'booked' ? 'mijn' : ''}" style="--kleur:${esc(l.kleur)}" role="button" tabindex="0" aria-label="Meer over ${esc(l.naam)} om ${l.tijd}" data-les="${esc(l.id)}" data-naam="${esc(l.naam)}" data-wanneer="${esc(langDatum(l.datum))} om ${l.tijd}" data-gastprijs="${l.gastprijs}">
      <div class="tijd">${l.tijd}<small>${l.eindtijd}</small></div>
      <div class="groei"><div class="naam">${esc(l.naam)}${l.zichtbaarheid === 'group' ? ' <span class="tag paars">groep</span>' : ''}</div>
        <div class="meta"><span class="bezetting"><span class="bolletjes">${bollen}</span> ${l.bezet}/${l.capaciteit}</span>${l.trainer ? `<span>${esc(l.trainer)}</span>` : ''}${l.wachtlijst ? `<span>${l.wachtlijst} op de wachtlijst</span>` : ''}${l.minimum > 1 ? `<span>vanaf ${l.minimum} pers.</span>` : ''}<span class="info-link">Meer info ›</span></div></div>
      ${knop}</div>`;
  }
  async function rooster() {
    const p = panelen.rooster;
    if (ik && !mijnData) mijnData = await api('/api/mij');
    const d = await api('/api/rooster?week=' + week);
    const dagen = Array.from({ length: 7 }, (_, i) => plusDagen(d.week, i));
    const perDag = {}; dagen.forEach(x => { perDag[x] = []; }); d.lessen.forEach(l => { (perDag[l.datum] = perDag[l.datum] || []).push(l); });
    if (!perDag[gekozenDag]) gekozenDag = dagen.find(x => perDag[x].length && x >= d.vandaag) || dagen[0];
    const eind = plusDagen(d.week, 6);
    p.innerHTML = `<div class="weeknav"><button class="knop klein stil" data-week="-1" aria-label="Vorige week">‹</button><h2>${kortDatum(d.week)} – ${kortDatum(eind)}</h2><button class="knop klein stil" data-week="1" aria-label="Volgende week">›</button></div>
      <div class="week">${dagen.map(x => `<button class="dag ${x === d.vandaag ? 'vandaag' : ''} ${x === gekozenDag ? 'actief' : ''} ${perDag[x].length ? '' : 'leeg'}" data-dag="${x}">${DAGEN[dagVan(x).getUTCDay()]}<b>${dagVan(x).getUTCDate()}</b></button>`).join('')}</div>
      <h2 style="margin:.6rem 0 .6rem">${esc(langDatum(gekozenDag))}</h2>
      <div data-lijst>${perDag[gekozenDag].map(lesKaart).join('') || '<p class="leeg-staat">Geen training op deze dag.</p>'}</div>
      ${!ik ? '<p class="hint" style="margin-top:1rem">Al lid? <a href="/app/inloggen">Log in</a> om met je credits in te schrijven.</p>' : ''}`;
    $$('[data-week]', p).forEach(b => b.onclick = () => { week = plusDagen(week, 7 * Number(b.dataset.week)); gekozenDag = week; rooster(); });
    $$('[data-dag]', p).forEach(b => b.onclick = () => { gekozenDag = b.dataset.dag; rooster(); });
    koppelLesKnoppen(p);
  }
  function koppelLesKnoppen(p) {
    $$('[data-les]', p).forEach(kaart => {
      const open = e => { if (e.target.closest('button')) return; const l = lesCache[kaart.dataset.les]; if (l) lesDetail(l); };
      kaart.addEventListener('click', open);
      kaart.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
    });
    $$('[data-boek]', p).forEach(b => b.onclick = () => ik ? boekLes(b.dataset.boek, b.closest('[data-les]')) : gastDialoog(b.closest('[data-les]')));
    $$('[data-af]', p).forEach(b => b.onclick = () => dialoog({ kop: 'Afmelden?', inhoud: `<p>Minstens ${(mijnData && mijnData.regels.annuleren_uren) || 24} uur van tevoren afmelden = credit terug.</p>`, knoppen: [{ tekst: 'Ja, afmelden', klasse: 'rood', actie: async () => { const r = await api('/api/rooster', { actie: 'af', boeking: b.dataset.af }); if (r.fout) { toast(r.fout); return false; } toast(r.teruggegeven ? 'Afgemeld, credit terug.' : 'Afgemeld.'); rooster(); } }, { tekst: 'Toch niet', klasse: 'stil' }] }));
  }

  /* Lesdetail: wat het is, voor wie, wat het kost, wat je meeneemt */
  function lesDetail(l) {
    const rij = (label, waarde) => waarde ? `<div class="detail-rij"><span class="label">${label}</span><div>${waarde}</div></div>` : '';
    const vol = l.vrij === 0;
    const inhoud = `<div class="detail-kop" style="--kleur:${esc(l.kleur)}"><strong>${esc(langDatum(l.datum))}</strong> <span class="dim">${l.tijd}–${l.eindtijd}</span></div>
      ${rij('Wat het is', esc(l.omschrijving))}
      ${rij('Plekken', `${l.bezet} van ${l.capaciteit} bezet${vol ? ' · vol' : ''}`)}
      ${rij('Neem mee', esc(l.meenemen))}`;
    const wanneer = `${langDatum(l.datum)} om ${l.tijd}`;
    const knoppen = [];
    if (l.status !== 'scheduled') knoppen.push({ tekst: 'Sluiten', klasse: 'stil' });
    else if (l.voorbij) knoppen.push({ tekst: 'Sluiten', klasse: 'stil' });
    else if (l.mijn === 'attended') knoppen.push({ tekst: 'Sluiten', klasse: 'stil' });
    else if (l.mijn) knoppen.push({ tekst: l.mijn === 'waitlist' ? 'Van de wachtlijst af' : 'Afmelden', klasse: 'rood', actie: async () => { const r = await api('/api/rooster', { actie: 'af', boeking: l.mijn_boeking }); if (r.fout) { toast(r.fout); return false; } toast(r.teruggegeven ? 'Afgemeld, credit terug.' : 'Afgemeld.'); if (ik) mijnData = await api('/api/mij'); herlaad(); } }, { tekst: 'Sluiten', klasse: 'stil' });
    else knoppen.push({ tekst: vol ? 'Op de wachtlijst' : 'Inschrijven', actie: async () => { if (!ik) { setTimeout(() => gastDialoog({ dataset: { les: l.id, naam: l.naam, wanneer, gastprijs: l.gastprijs } }), 50); return; } await boekLes(l.id, { dataset: { naam: l.naam, wanneer } }); } }, { tekst: 'Sluiten', klasse: 'stil' });
    dialoog({ kop: l.naam, inhoud, knoppen });
  }
  function herlaad() { if ((location.hash.slice(1) || 'vandaag') === 'vandaag') vandaag(); else rooster(); }

  async function boekLes(id, el) {
    const r = await api('/api/rooster', { actie: 'boek', les: id });
    if (r.geen_credits) return dialoog({ kop: 'Geen credits', inhoud: `<p>Je hebt geen ${esc(CREDIT_NAMEN[r.credit_type] || 'credits')} meer. Koop een strippenkaart of abonnement, dan sta je zo ingeschreven.</p>`, knoppen: [{ tekst: 'Naar de shop', actie: () => { location.hash = 'shop'; } }, { tekst: 'Later', klasse: 'stil' }] });
    if (r.fout) return toast(r.fout);
    toast(r.status === 'waitlist' ? 'Je staat op de wachtlijst. Komt er een plek vrij, dan hoor je het.' : `Ingeschreven voor ${el.dataset.naam}, ${el.dataset.wanneer}.`);
    if (ik) mijnData = await api('/api/mij');
    herlaad();
  }
  function gastDialoog(el) {
    dialoog({ kop: `${el.dataset.naam}, ${el.dataset.wanneer}`, inhoud: `<p class="dim">Nog geen lid? Vul je gegevens in. Je eerste les is gratis; daarna kost een losse les ${euro(el.dataset.gastprijs)}. Al lid? <a href="/app/inloggen">Log dan in</a>.</p>
      <div class="veld"><label>Naam</label><input id="g-naam" autocomplete="name"></div>
      <div class="veld"><label>E-mail</label><input id="g-email" type="email" inputmode="email" autocomplete="email"></div>
      <div class="veld"><label>Telefoon</label><input id="g-tel" type="tel" inputmode="tel" autocomplete="tel"></div>
      <div class="melding fout" id="g-fout" hidden></div>`,
      knoppen: [{ tekst: 'Schrijf me in', actie: async () => {
        const r = await api('/api/rooster', { actie: 'gast', les: el.dataset.les, naam: $('#g-naam').value, email: $('#g-email').value, telefoon: $('#g-tel').value });
        if (r.fout) { const f = $('#g-fout'); f.hidden = false; f.textContent = r.fout; return false; }
        if (r.betalen) { location.href = r.betalen; return false; }
        toast(r.proefles ? 'Je proefles staat vast. Tot dan!' : 'Je staat ingeschreven.'); rooster();
      } }, { tekst: 'Annuleren', klasse: 'stil' }] });
  }

  /* ── Privé ── */
  let priveTrainer = null, priveWeek = maandagVan(vandaagIso()), priveSoort = 'personal', gekozenBlok = null;
  async function prive() {
    const p = panelen.prive;
    const t = await api('/api/mij?trainers=1');
    if (!t.trainers || !t.trainers.length) { p.innerHTML = '<h1>Privétraining</h1><p class="dim">Personal of duo training plan je rechtstreeks met je trainer. Stuur een WhatsApp naar <a href="https://wa.me/31620590657">06 20 59 06 57</a>.</p>'; return; }
    if (!priveTrainer) priveTrainer = t.trainers[0].id;
    const d = await api(`/api/mij?blokken=${priveWeek}&trainer=${encodeURIComponent(priveTrainer)}`);
    const dagen = {}; (d.blokken || []).forEach(b => { (dagen[b.datum] = dagen[b.datum] || []).push(b); });
    const saldo = mijnData ? mijnData.saldo : {};
    p.innerHTML = `<h1>Privétraining</h1><p class="dim">Kies een trainer en een vrij blok van 45 minuten. Je ziet alleen of een blok vrij of bezet is, nooit wie er traint.</p>
      <div class="veld inline"><div><label>Trainer</label><select data-trainer>${t.trainers.map(x => `<option value="${esc(x.id)}" ${x.id === priveTrainer ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        <div><label>Soort</label><select data-soort><option value="personal" ${priveSoort === 'personal' ? 'selected' : ''}>Personal (1 pers.)</option><option value="duo" ${priveSoort === 'duo' ? 'selected' : ''}>Duo (2 pers.)</option></select></div></div>
      ${ik ? `<p class="klein dim">Je saldo: ${saldo.personal || 0} personal, ${saldo.duo || 0} duo. ${(!saldo.personal && !saldo.duo) ? '<a href="#shop">Koop een credit in de shop.</a>' : ''}</p>` : '<p class="klein dim"><a href="/app/inloggen">Log in</a> om een blok te boeken.</p>'}
      <div class="weeknav"><button class="knop klein stil" data-pweek="-1">‹</button><h2>${kortDatum(d.week)} – ${kortDatum(plusDagen(d.week, 6))}</h2><button class="knop klein stil" data-pweek="1">›</button></div>
      ${Object.keys(dagen).length ? Object.entries(dagen).map(([datum, bl]) => `<h3 style="margin-top:1rem">${esc(langDatum(datum))}</h3><div class="blokken">${bl.map(b => `<button class="blok ${b.status}" data-blok="${esc(b.start)}" ${b.status !== 'vrij' ? 'disabled' : ''}>${b.tijd}<small>${b.status === 'vrij' ? 'vrij' : b.status === 'mijn' ? 'van jou' : b.status === 'voorbij' ? '' : 'bezet'}</small></button>`).join('')}</div>`).join('') : '<p class="leeg-staat">Deze week geen vrije blokken bij deze trainer.</p>'}`;
    $('[data-trainer]', p).onchange = e => { priveTrainer = e.target.value; prive(); };
    $('[data-soort]', p).onchange = e => { priveSoort = e.target.value; };
    $$('[data-pweek]', p).forEach(b => b.onclick = () => { priveWeek = plusDagen(priveWeek, 7 * Number(b.dataset.pweek)); prive(); });
    $$('[data-blok]', p).forEach(b => b.onclick = () => {
      if (!ik) { location.href = '/app/inloggen?terug=' + encodeURIComponent('/app#prive'); return; }
      const naam = $('[data-trainer] option:checked', p).textContent;
      dialoog({ kop: 'Blok boeken', inhoud: `<p>${priveSoort === 'duo' ? 'Duo training' : 'Personal training'} met ${esc(naam)} op <strong>${esc(langDatum(b.closest('.blokken').previousElementSibling.textContent))} om ${b.textContent.slice(0, 5)}</strong>. Kost 1 ${priveSoort === 'duo' ? 'duo' : 'personal'}-credit.</p>`,
        knoppen: [{ tekst: 'Boek', actie: async () => { const r = await api('/api/mij', { actie: 'afspraak', trainer: priveTrainer, start: b.dataset.blok, soort: priveSoort }); if (r.geen_credits) { location.hash = 'shop'; toast(r.fout); return; } if (r.fout) { toast(r.fout); return false; } toast('Geboekt. Tot dan!'); prive(); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
    });
  }

  /* ── Shop ── */
  async function shop() {
    const p = panelen.shop;
    const d = await api('/api/shop');
    const groep = { subscription: 'Abonnementen', credits: 'Strippenkaart en losse credits' };
    const per = {}; (d.producten || []).forEach(x => { (per[x.kind] = per[x.kind] || []).push(x); });
    p.innerHTML = `<h1>Shop</h1><p class="dim">Kies wat bij je past. Je betaalt veilig via iDEAL; een abonnement loopt daarna per maand via automatische incasso en is maandelijks opzegbaar na de minimale looptijd.</p>
      ${d.test ? '<div class="melding">Testmodus: er wordt niets echt afgeschreven.</div>' : ''}
      ${['subscription', 'credits'].filter(k => per[k]).map(k => `<h2 style="margin-top:1rem">${groep[k]}</h2><div class="stapel">${per[k].map(x => `<div class="product"><div class="rij tussen"><h3 style="margin:0">${esc(x.name)}</h3><div class="prijs">${euro(x.price_cents)}${x.period ? '<small> /maand</small>' : ''}</div></div><p class="klein dim" style="margin:0">${esc(x.description)}${x.min_months > 1 ? ` Minimaal ${x.min_months} maanden.` : ''}</p><button class="knop klein" data-koop="${esc(x.id)}" data-naam="${esc(x.name)}" data-prijs="${x.price_cents}" style="justify-self:start;margin-top:.3rem">${x.kind === 'subscription' ? 'Afsluiten' : 'Kopen'}</button></div>`).join('')}</div>`).join('')}`;
    $$('[data-koop]', p).forEach(b => b.onclick = () => {
      const start = async extra => { const r = await api('/api/shop', { plan: b.dataset.koop, ...extra }); if (r.fout) { toast(r.fout); return false; } location.href = r.betalen; return false; };
      if (ik) return dialoog({ kop: b.dataset.naam, inhoud: `<p>Je rekent ${euro(b.dataset.prijs)} af via iDEAL. Daarna staat het meteen op je account.</p>`, knoppen: [{ tekst: 'Afrekenen', actie: () => start({}) }, { tekst: 'Annuleren', klasse: 'stil' }] });
      dialoog({ kop: b.dataset.naam, inhoud: `<p class="dim">Vul je e-mail in; daarmee log je straks in. Al lid? <a href="/app/inloggen">Log eerst in</a>.</p><div class="veld"><label>Naam</label><input id="k-naam" autocomplete="name"></div><div class="veld"><label>E-mail</label><input id="k-email" type="email" autocomplete="email"></div>`,
        knoppen: [{ tekst: `Afrekenen ${euro(b.dataset.prijs)}`, actie: () => start({ naam: $('#k-naam').value, email: $('#k-email').value }) }, { tekst: 'Annuleren', klasse: 'stil' }] });
    });
  }

  /* ── Mijn ── */
  async function mij() {
    const p = panelen.mij;
    if (!ik) { p.innerHTML = '<h1>Mijn Winners Circle</h1><p class="dim">Log in om je lidmaatschap, saldo en gegevens te zien.</p><a class="knop breed" href="/app/inloggen">Inloggen</a>'; return; }
    const m = mijnData = await api('/api/mij');
    const STATUS = { active: 'actief', paused: 'gepauzeerd', cancelled: 'opgezegd', past_due: 'betaling mislukt', pending: 'in afwachting' };
    const REDEN = { booking: 'inschrijving', cancel: 'afgemeld', purchase: 'gekocht', monthly_reset: 'nieuwe maand', manual: 'door de studio', expire: 'verlopen', trial: 'proefles' };
    p.innerHTML = `<h1>Mijn gegevens</h1>
      <div class="kaart"><h2>Lidmaatschap</h2>${m.lidmaatschappen.length ? m.lidmaatschappen.map(x => `<div class="rij tussen" style="margin-bottom:.5rem"><div><strong>${esc(x.plan_name)}</strong><div class="klein dim">${euro(x.price_cents)} per maand · ${STATUS[x.status] || x.status}${x.next_charge_at && x.status === 'active' ? ` · volgende incasso ${kortDatum(new Date(x.next_charge_at).toISOString().slice(0, 10))}` : ''}${x.ends_at ? ` · loopt tot ${kortDatum(new Date(x.ends_at).toISOString().slice(0, 10))}` : ''}</div></div>${x.status === 'active' ? `<button class="knop klein stil" data-opzeg="${esc(x.id)}">Opzeggen</button>` : ''}</div>`).join('') : '<p class="dim" style="margin:0">Geen abonnement. <a href="#shop">Bekijk de shop</a>.</p>'}</div>
      <div class="kaart"><h2>Saldo</h2>${Object.keys(m.saldo).length ? Object.entries(m.saldo).map(([t, n]) => `<div class="rij tussen"><span>${esc(CREDIT_NAMEN[t] || t)}</span><strong>${n}</strong></div>`).join('') : '<p class="dim" style="margin:0">Geen credits.</p>'}
        ${m.ledger.length ? `<details style="margin-top:.6rem"><summary class="klein dim" style="cursor:pointer">Alle mutaties</summary><table style="margin-top:.4rem">${m.ledger.map(l => `<tr><td class="klein">${kortDatum(new Date(l.created_at).toISOString().slice(0, 10))}</td><td class="klein">${esc(REDEN[l.reason] || l.reason)}${l.note ? ' · ' + esc(l.note) : ''}</td><td class="getal ${l.delta > 0 ? '' : 'dim'}">${l.delta > 0 ? '+' : ''}${l.delta}</td></tr>`).join('')}</table></details>` : ''}</div>
      <div class="kaart"><h2>Betalingen</h2>${m.betalingen.length ? `<table>${m.betalingen.map(b => `<tr><td class="klein">${kortDatum(new Date(b.created_at).toISOString().slice(0, 10))}</td><td class="klein">${esc(b.description)}</td><td class="getal">${euro(b.amount_cents)}</td><td><span class="tag ${b.status === 'paid' ? 'groen' : b.status === 'open' ? 'oranje' : 'rood'}">${b.status === 'paid' ? 'betaald' : b.status === 'open' ? 'open' : 'mislukt'}</span></td></tr>`).join('')}</table>` : '<p class="dim" style="margin:0">Nog geen betalingen.</p>'}</div>
      <div class="kaart"><h2>Profiel</h2><form data-profiel><div class="veld"><label>Naam</label><input name="naam" value="${esc(m.lid.name)}" autocomplete="name"></div><div class="veld"><label>Telefoon</label><input name="telefoon" value="${esc(m.lid.phone)}" type="tel" autocomplete="tel"></div><div class="veld"><label>E-mail</label><input value="${esc(m.lid.email)}" disabled><div class="hint">Ander adres? Vraag het aan de balie.</div></div><button class="knop klein" type="submit">Opslaan</button></form></div>
      <div class="kaart"><h2>Op je telefoon</h2><p class="klein dim">Zet deze app op je beginscherm: op iPhone via Delen → Zet op beginscherm, op Android via het menu → App installeren.</p>
        <div class="rij" style="flex-wrap:wrap"><button class="knop klein stil" data-uit>Uitloggen</button><button class="knop klein rand" data-uit-overal>Overal uitloggen</button></div></div>`;
    $$('[data-opzeg]', p).forEach(b => b.onclick = () => dialoog({ kop: 'Opzeggen?', inhoud: '<p>Je abonnement loopt nog door tot het einde van de volgende periode (opzegtermijn één maand) en niet korter dan de minimale looptijd. Daarna stopt de incasso vanzelf.</p>', knoppen: [{ tekst: 'Ja, opzeggen', klasse: 'rood', actie: async () => { const r = await api('/api/mij', { actie: 'opzeggen', lidmaatschap: b.dataset.opzeg }); if (r.fout) { toast(r.fout); return false; } toast('Opgezegd.'); mij(); } }, { tekst: 'Toch niet', klasse: 'stil' }] }));
    $('[data-profiel]', p).onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); const r = await api('/api/mij', { actie: 'profiel', naam: f.get('naam'), telefoon: f.get('telefoon') }); toast(r.ok ? 'Opgeslagen.' : r.fout); laadIk(); };
    $('[data-uit]', p).onclick = async () => { await api('/api/auth', { actie: 'uit' }); location.href = '/app'; };
    $('[data-uit-overal]', p).onclick = async () => { await api('/api/auth', { actie: 'uit', overal: true }); location.href = '/app'; };
  }

  (async () => { await laadIk(); toonTab(location.hash.slice(1).split('?')[0] || 'vandaag'); })();
})();
