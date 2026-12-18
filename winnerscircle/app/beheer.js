/* Beheer voor Sjoerd en de trainers. Alles via /api/beheer. */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const euro = c => '€ ' + (Number(c || 0) / 100).toFixed(2).replace('.', ',');
  const DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  const DAGEN_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const WEEKDAG = { 1: 'maandag', 2: 'dinsdag', 3: 'woensdag', 4: 'donderdag', 5: 'vrijdag', 6: 'zaterdag', 7: 'zondag' };
  const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const CREDIT = { group: 'Groepsles', private_group: 'Besloten groep (per persoon)', duo: 'Duo', personal: 'Personal', small_group: 'Small group (per sessie)' };
  const STATUS = { lead: 'lead', trial: 'proefles', active: 'actief', paused: 'gepauzeerd', cancelled: 'opgezegd' };
  const BOEK = { booked: 'ingeschreven', waitlist: 'wachtlijst', attended: 'aanwezig', no_show: 'niet gekomen', cancelled: 'afgemeld', pending_payment: 'wacht op betaling' };
  const dagVan = iso => { const [j, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(j, m - 1, d)); };
  const kort = iso => { const d = dagVan(String(iso).slice(0, 10)); return `${DAGEN[d.getUTCDay()]} ${d.getUTCDate()} ${MAANDEN[d.getUTCMonth()]}`; };
  const kortTs = ts => ts ? kort(new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })) : '';
  const tijdTs = ts => new Date(ts).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' });
  const vandaagIso = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  const plusDagen = (iso, n) => { const d = dagVan(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const maandagVan = iso => plusDagen(iso, -((dagVan(iso).getUTCDay() + 6) % 7));

  const api = async (pad, body) => { const r = await fetch(pad, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); return r.json().catch(() => ({ fout: 'Geen antwoord' })); };
  const lees = (wat, extra = '') => api(`/api/beheer?wat=${wat}${extra}`);
  const doe = body => api('/api/beheer', body);
  let toastTimer; function toast(t) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 3000); }
  const dlg = $('[data-dialoog]');
  function dialoog({ kop, inhoud, knoppen }) {
    $('[data-d-kop]').textContent = kop; $('[data-d-inhoud]').innerHTML = inhoud; const k = $('[data-d-knoppen]'); k.innerHTML = '';
    (knoppen || [{ tekst: 'Sluiten', klasse: 'stil' }]).forEach(b => { const el = document.createElement('button'); el.className = 'knop ' + (b.klasse || ''); el.textContent = b.tekst; el.onclick = async () => { if (b.actie) { el.disabled = true; const r = await b.actie(); el.disabled = false; if (r === false) return; } dlg.close(); }; k.appendChild(el); });
    dlg.showModal();
  }
  const veld = (label, naam, waarde = '', type = 'text', extra = '') => `<div class="veld"><label>${label}</label><input name="${naam}" type="${type}" value="${esc(waarde)}" ${extra}></div>`;
  const keuze = (label, naam, opties, waarde) => `<div class="veld"><label>${label}</label><select name="${naam}">${opties.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(waarde) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  const formData = sel => Object.fromEntries(new FormData($(sel)).entries());

  let ik = null;
  const inhoud = $('[data-inhoud]');
  const TABS = {};

  /* ── Vandaag ── */
  TABS.vandaag = async () => {
    const d = await lees('vandaag');
    inhoud.innerHTML = `<h1>${DAGEN_LANG[dagVan(d.dag).getUTCDay()]} ${dagVan(d.dag).getUTCDate()} ${MAANDEN[dagVan(d.dag).getUTCMonth()]}</h1>
      <div class="raster-2" style="margin-bottom:1rem">
        <div class="kaart" style="margin:0"><div class="cijfer">${d.cijfers.leden_actief}</div><div class="klein dim">actieve leden</div></div>
        <div class="kaart" style="margin:0"><div class="cijfer">${d.cijfers.proef_en_leads}</div><div class="klein dim">leads en proeflessen</div></div>
        <div class="kaart" style="margin:0"><div class="cijfer">${d.cijfers.boekingen_week}</div><div class="klein dim">inschrijvingen deze week</div></div>
        <div class="kaart" style="margin:0"><div class="cijfer">${euro(d.cijfers.omzet_maand)}</div><div class="klein dim">omzet deze maand</div></div></div>
      <h2>Groepslessen vandaag</h2>
      ${d.lessen.length ? d.lessen.map(l => `<div class="kaart" style="border-left:4px solid ${esc(l.color)}"><div class="rij tussen"><div><strong>${l.tijd} · ${esc(l.name)}</strong> <span class="dim klein">${l.deelnemers.filter(x => x.status !== 'waitlist').length}/${l.capacity}${l.trainer_name ? ' · ' + esc(l.trainer_name) : ''}${l.status === 'cancelled' ? ' · <span class="tag rood">geannuleerd</span>' : ''}</span></div><button class="knop klein stil" data-les-open="${esc(l.id)}">Open</button></div>
        ${l.deelnemers.length ? `<table style="margin-top:.5rem">${l.deelnemers.map(x => `<tr><td>${esc(x.name || x.email)}<div class="klein dim">${esc(x.phone || '')}</div></td><td><span class="tag ${x.status === 'attended' ? 'groen' : x.status === 'no_show' ? 'rood' : x.status === 'waitlist' ? 'oranje' : ''}">${BOEK[x.status]}</span> ${x.paid_via === 'trial' ? '<span class="tag paars">proefles</span>' : ''}</td><td class="getal">${x.status !== 'waitlist' ? `<button class="knop klein ${x.status === 'attended' ? '' : 'stil'}" data-aanwezig="${esc(x.id)}" data-status="${x.status === 'attended' ? 'booked' : 'attended'}">${x.status === 'attended' ? '✓ aanwezig' : 'Aanwezig'}</button> <button class="knop klein rand" data-aanwezig="${esc(x.id)}" data-status="no_show" title="Niet gekomen">✕</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="klein dim" style="margin:.4rem 0 0">Nog niemand ingeschreven.</p>'}</div>`).join('') : '<p class="leeg-staat">Geen groepslessen vandaag.</p>'}
      <h2 style="margin-top:1.2rem">Privétrainingen vandaag</h2>
      ${d.afspraken.length ? `<table>${d.afspraken.map(a => `<tr><td>${a.tijd}–${a.eindtijd}</td><td>${esc(a.lid_naam)}<div class="klein dim">${esc(a.phone || '')}</div></td><td>${a.kind === 'duo' ? 'duo' : 'personal'} · ${esc(a.trainer_name)}</td><td><span class="tag ${a.status === 'done' ? 'groen' : ''}">${a.status === 'done' ? 'gedaan' : a.status === 'requested' ? 'aangevraagd' : 'bevestigd'}</span></td><td class="getal"><button class="knop klein stil" data-afspraak="${esc(a.id)}" data-status="done">Gedaan</button> <button class="knop klein rand" data-afspraak="${esc(a.id)}" data-status="cancelled">Annuleer</button></td></tr>`).join('')}</table>` : '<p class="leeg-staat">Geen privétrainingen vandaag.</p>'}`;
    $$('[data-aanwezig]').forEach(b => b.onclick = async () => { await doe({ actie: 'aanwezig', boeking: b.dataset.aanwezig, status: b.dataset.status }); TABS.vandaag(); });
    $$('[data-afspraak]').forEach(b => b.onclick = async () => { const r = await doe({ actie: 'afspraak_status', id: b.dataset.afspraak, status: b.dataset.status }); toast(r.ok ? 'Bijgewerkt.' : r.fout); TABS.vandaag(); });
    $$('[data-les-open]').forEach(b => b.onclick = () => lesDialoog(b.dataset.lesOpen, TABS.vandaag));
  };

  /* ── Rooster ── */
  function lesRegel(l) {
    const extra = l.wachtlijst ? ' (+' + l.wachtlijst + ' wachtlijst)' : '';
    return '<div class="les ' + (l.status !== 'scheduled' ? 'voorbij' : '') + '" style="--kleur:' + esc(l.kleur) + '"><div class="tijd">' + l.tijd + '<small>' + l.eindtijd + '</small></div><div class="groei"><div class="naam">' + esc(l.naam)
      + (l.zichtbaarheid === 'group' ? ' <span class="tag paars">groep</span>' : '') + (l.status !== 'scheduled' ? ' <span class="tag rood">geannuleerd</span>' : '') + '</div><div class="meta"><span>' + l.bezet + '/' + l.capaciteit + extra + '</span>'
      + (l.trainer ? '<span>' + esc(l.trainer) + '</span>' : '') + (l.minimum > 1 ? '<span>min. ' + l.minimum + '</span>' : '') + '</div></div><button class="knop klein stil" data-les-open="' + esc(l.id) + '">Open</button></div>';
  }
  function dagBlok(dag, ls) {
    const d = dagVan(dag);
    return '<h3 style="margin-top:1rem">' + DAGEN_LANG[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MAANDEN[d.getUTCMonth()] + (dag === vandaagIso() ? ' <span class="tag oranje">vandaag</span>' : '') + '</h3>' + (ls.length ? ls.map(lesRegel).join('') : '<p class="klein dim">Geen les.</p>');
  }
  let week = maandagVan(vandaagIso());
  TABS.rooster = async () => {
    const d = await lees('rooster', '&week=' + week);
    const dagen = Array.from({ length: 7 }, (_, i) => plusDagen(d.week, i));
    inhoud.innerHTML = `<div class="rij tussen" style="flex-wrap:wrap;gap:.6rem"><h1 style="margin:0">Rooster</h1><div class="rij"><button class="knop klein stil" data-nieuw-les>+ Les</button><button class="knop klein rand" data-sjablonen>Vaste lessen</button></div></div>
      <div class="weeknav"><button class="knop klein stil" data-week="-1">‹</button><h2>${kort(d.week)} – ${kort(plusDagen(d.week, 6))}</h2><button class="knop klein stil" data-week="1">›</button></div>
      ${dagen.map(dag => dagBlok(dag, d.lessen.filter(l => l.datum === dag))).join('')}`;
    $$('[data-week]').forEach(b => b.onclick = () => { week = plusDagen(week, 7 * Number(b.dataset.week)); TABS.rooster(); });
    $$('[data-les-open]').forEach(b => b.onclick = () => lesDialoog(b.dataset.lesOpen, TABS.rooster));
    $('[data-nieuw-les]').onclick = () => lesFormulier(null, d, TABS.rooster);
    $('[data-sjablonen]').onclick = () => sjablonenDialoog(d);
  };
  function lesFormulier(les, d, terug) {
    dialoog({ kop: les ? 'Les aanpassen' : 'Nieuwe les', inhoud: `<form id="f-les">${keuze('Type', 'type', d.types.map(t => [t.id, t.name]), les ? les.class_type_id : d.types[0].id)}<div class="veld inline"><div>${veld('Datum', 'datum', les ? kortTsIso(les.starts_at) : vandaagIso(), 'date')}</div><div>${veld('Tijd', 'tijd', les ? tijdTs(les.starts_at) : '19:00', 'time')}</div></div><div class="veld inline"><div>${veld('Duur (min)', 'duur', les ? Math.round((new Date(les.ends_at) - new Date(les.starts_at)) / 60000) : 45, 'number')}</div><div>${veld('Plekken', 'capaciteit', les ? les.capacity : 8, 'number')}</div></div><div class="veld inline"><div>${veld('Minimum', 'minimum', les ? les.min_participants : 1, 'number')}</div><div>${keuze('Trainer', 'trainer', [['', '—']].concat(d.trainers.map(t => [t.id, t.name])), les ? les.trainer_id || '' : '')}</div></div>${keuze('Voor wie', 'groep', [['', 'Iedereen (openbaar)']].concat(d.groepen.map(g => [g.id, 'Groep: ' + g.name])), les ? les.group_id || '' : '')}${veld('Notitie', 'notitie', les ? les.note : '')}</form>`,
      knoppen: [{ tekst: 'Opslaan', actie: async () => { const f = formData('#f-les'); const r = await doe({ actie: les ? 'les_wijzig' : 'les_maak', id: les && les.id, ...f }); if (r.fout) { toast(r.fout); return false; } toast('Opgeslagen.'); terug(); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
  }
  const kortTsIso = ts => new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
  async function lesDialoog(id, terug) {
    const d = await lees('les', '&id=' + encodeURIComponent(id));
    const l = d.les;
    dialoog({ kop: `${esc(l.name)} · ${kort(kortTsIso(l.starts_at))} ${tijdTs(l.starts_at)}`, inhoud: `<p class="klein dim">${d.deelnemers.filter(x => x.status !== 'waitlist').length}/${l.capacity} plekken${l.status === 'cancelled' ? ' · geannuleerd' : ''}${l.note ? ' · ' + esc(l.note) : ''}</p>
      ${d.deelnemers.length ? `<table>${d.deelnemers.map(x => `<tr><td>${esc(x.name || x.email)}</td><td><span class="tag">${BOEK[x.status]}</span></td><td class="getal"><button class="knop klein rand" data-afmeld="${esc(x.id)}">×</button></td></tr>`).join('')}</table>` : '<p class="dim">Nog niemand.</p>'}
      <div class="rij" style="margin-top:.8rem;flex-wrap:wrap"><input id="zoek-lid" placeholder="Lid inboeken: naam of e-mail" style="flex:1;min-width:160px;min-height:40px;padding:.4rem .7rem;border-radius:10px;border:1px solid var(--lijn);background:var(--inkt);color:var(--tekst)"><button class="knop klein stil" id="zoek-knop">Zoek</button></div><div id="zoek-uit"></div>`,
      knoppen: [{ tekst: 'Aanpassen', klasse: 'stil', actie: async () => { const rd = await lees('rooster', '&week=' + kortTsIso(l.starts_at)); setTimeout(() => lesFormulier(l, rd, terug), 50); } }, ...(l.status === 'scheduled' ? [{ tekst: 'Les annuleren', klasse: 'rood', actie: async () => { if (!confirm('Les annuleren? Iedereen krijgt zijn credit terug.')) return false; const r = await doe({ actie: 'les_annuleer', id: l.id }); toast(r.ok ? `Geannuleerd, ${r.teruggegeven} credits terug.` : r.fout); terug(); } }] : []), { tekst: 'Sluiten', klasse: 'stil', actie: () => { terug(); } }] });
    $$('[data-afmeld]').forEach(b => b.onclick = async () => { await doe({ actie: 'afmelden', boeking: b.dataset.afmeld }); dlg.close(); lesDialoog(id, terug); });
    $('#zoek-knop').onclick = async () => { const r = await lees('klanten', '&zoek=' + encodeURIComponent($('#zoek-lid').value)); $('#zoek-uit').innerHTML = r.klanten.slice(0, 6).map(k => `<div class="rij tussen" style="padding:.3rem 0"><span>${esc(k.name || k.email)} <span class="klein dim">${Object.entries(k.saldo).map(([t, n]) => `${n} ${CREDIT[t] || t}`).join(', ') || 'geen credits'}</span></span><button class="knop klein" data-inboek="${esc(k.id)}">Inboeken</button></div>`).join('') || '<p class="klein dim">Niemand gevonden.</p>';
      $$('[data-inboek]').forEach(x => x.onclick = async () => { const r = await doe({ actie: 'inboeken', lid: x.dataset.inboek, les: id, reden: 'via beheer' }); toast(r.fout || (r.gratis ? 'Ingeboekt zonder credit.' : 'Ingeboekt.')); dlg.close(); lesDialoog(id, terug); }); };
  }
  async function sjablonenDialoog(d) {
    const s = await lees('sjablonen');
    dialoog({ kop: 'Vaste wekelijkse lessen', inhoud: `<p class="klein dim">Hieruit vult het systeem elke dag het rooster 4 weken vooruit. Een losse les aanpassen of annuleren doe je in het rooster zelf.</p>
      <table>${s.sjablonen.filter(x => x.active).map(x => `<tr><td>${WEEKDAG[x.weekday]} ${x.start_time}</td><td>${esc(x.name)}<div class="klein dim">${x.capacity} plekken${x.group_id ? ' · groep' : ''}</div></td><td class="getal"><button class="knop klein rand" data-sjabloon-weg="${esc(x.id)}">×</button></td></tr>`).join('')}</table>
      <h3 style="margin-top:1rem">Nieuwe vaste les</h3><form id="f-sjabloon"><div class="veld inline"><div>${keuze('Dag', 'weekdag', Object.entries(WEEKDAG), 2)}</div><div>${veld('Tijd', 'tijd', '19:00', 'time')}</div></div><div class="veld inline"><div>${keuze('Type', 'type', s.types.map(t => [t.id, t.name]))}</div><div>${veld('Plekken', 'capaciteit', 8, 'number')}</div></div>${keuze('Trainer', 'trainer', [['', '—']].concat(s.trainers.map(t => [t.id, t.name])))}${keuze('Voor wie', 'groep', [['', 'Iedereen (openbaar)']].concat(s.groepen.map(g => [g.id, 'Groep: ' + g.name])))}</form>`,
      knoppen: [{ tekst: 'Toevoegen', actie: async () => { const r = await doe({ actie: 'sjabloon_bewaar', ...formData('#f-sjabloon') }); if (r.fout) { toast(r.fout); return false; } toast('Toegevoegd.'); TABS.rooster(); } }, { tekst: 'Sluiten', klasse: 'stil' }] });
    $$('[data-sjabloon-weg]').forEach(b => b.onclick = async () => { if (!confirm('Deze vaste les stoppen? Toekomstige lessen zonder inschrijvingen verdwijnen.')) return; await doe({ actie: 'sjabloon_weg', id: b.dataset.sjabloonWeg }); dlg.close(); TABS.rooster(); });
  }

  /* ── Klanten ── */
  let zoek = '', filterStatus = '';
  TABS.klanten = async () => {
    const d = await lees('klanten', `&zoek=${encodeURIComponent(zoek)}&status=${filterStatus}`);
    inhoud.innerHTML = `<div class="rij tussen" style="flex-wrap:wrap;gap:.6rem"><h1 style="margin:0">Klanten <span class="dim" style="font-size:1rem">(${d.klanten.length})</span></h1><button class="knop klein" data-nieuw-klant>+ Klant</button></div>
      <div class="rij" style="margin:.8rem 0;flex-wrap:wrap"><input data-zoek value="${esc(zoek)}" placeholder="Zoek op naam of e-mail" style="flex:1;min-width:180px;min-height:44px;padding:.5rem .8rem;border-radius:12px;border:1px solid var(--lijn);background:var(--inkt-2);color:var(--tekst)"><select data-status style="min-height:44px;padding:.5rem .8rem;border-radius:12px;border:1px solid var(--lijn);background:var(--inkt-2);color:var(--tekst)"><option value="">Alle statussen</option>${Object.entries(STATUS).map(([v, t]) => `<option value="${v}" ${v === filterStatus ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="scroll-x"><table><thead><tr><th>Naam</th><th>Status</th><th>Plan</th><th>Saldo</th><th>Laatste les</th><th>Laatst online</th></tr></thead><tbody>${d.klanten.map(k => `<tr class="klik" data-klant="${esc(k.id)}"><td><strong>${esc(k.name || '—')}</strong><div class="klein dim">${esc(k.email)}${k.role !== 'member' ? ` · <span class="tag paars">${k.role === 'admin' ? 'beheerder' : 'trainer'}</span>` : ''}</div></td><td><span class="tag ${k.status === 'active' ? 'groen' : k.status === 'trial' ? 'oranje' : ''}">${STATUS[k.status] || k.status}</span></td><td class="klein">${esc(k.plan || '—')}</td><td class="klein">${Object.entries(k.saldo).filter(([, n]) => n).map(([t, n]) => `${n} ${(CREDIT[t] || t).toLowerCase()}`).join('<br>') || '—'}</td><td class="klein">${k.laatste_les ? kortTs(k.laatste_les) : '—'}</td><td class="klein">${k.last_login_at ? kortTs(k.last_login_at) : '—'}</td></tr>`).join('')}</tbody></table></div>`;
    const z = $('[data-zoek]'); let t; z.oninput = () => { clearTimeout(t); t = setTimeout(() => { zoek = z.value; TABS.klanten(); }, 300); };
    $('[data-status]').onchange = e => { filterStatus = e.target.value; TABS.klanten(); };
    $$('[data-klant]').forEach(r => r.onclick = () => klant(r.dataset.klant));
    $('[data-nieuw-klant]').onclick = () => dialoog({ kop: 'Nieuwe klant', inhoud: `<form id="f-klant">${veld('Naam', 'naam')}${veld('E-mail', 'email', '', 'email')}${veld('Telefoon', 'telefoon', '', 'tel')}${keuze('Status', 'status', Object.entries(STATUS).slice(0, 3), 'lead')}</form>`, knoppen: [{ tekst: 'Toevoegen', actie: async () => { const r = await doe({ actie: 'klant_nieuw', ...formData('#f-klant') }); if (r.fout) { toast(r.fout); return false; } klant(r.id); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
  };
  async function klant(id) {
    const d = await lees('klant', '&id=' + encodeURIComponent(id));
    if (d.fout) return toast(d.fout);
    const m = d.lid; const pr = await lees('producten').catch(() => ({ producten: [] }));
    const abos = (pr.producten || []).filter(p => p.kind === 'subscription');
    inhoud.innerHTML = `<button class="tekstknop" data-terug>‹ Alle klanten</button>
      <div class="rij tussen" style="flex-wrap:wrap;gap:.6rem;margin:.4rem 0 1rem"><div><h1 style="margin:0">${esc(m.name || m.email)}</h1><div class="dim klein">${esc(m.email)} · ${esc(m.phone || 'geen telefoon')} · lid sinds ${kortTs(m.created_at)}</div></div><span class="tag ${m.status === 'active' ? 'groen' : m.status === 'trial' ? 'oranje' : ''}" style="font-size:.85rem">${STATUS[m.status] || m.status}</span></div>
      <div class="raster-2">
        <div class="kaart" style="margin:0"><h2>Gegevens</h2><form id="f-gegevens">${veld('Naam', 'naam', m.name)}${veld('E-mail', 'email', m.email, 'email')}${veld('Telefoon', 'telefoon', m.phone, 'tel')}${keuze('Status', 'status', Object.entries(STATUS), m.status)}${ik && ik.role === 'admin' ? keuze('Rol', 'rol', [['member', 'lid'], ['trainer', 'trainer'], ['admin', 'beheerder']], m.role) : ''}<div class="veld"><label>Notitie (alleen voor de studio)</label><textarea name="notitie">${esc(m.note)}</textarea></div><button class="knop klein" type="submit">Opslaan</button></form></div>
        <div>
          <div class="kaart"><div class="rij tussen"><h2 style="margin:0">Credits</h2><button class="knop klein stil" data-credits>+/−</button></div>${d.onbeperkt ? '<p class="klein" style="margin:.4rem 0 0">Onbeperkt groepslessen (abonnement).</p>' : ''}${Object.keys(d.saldo).length ? `<table style="margin-top:.4rem">${Object.entries(d.saldo).map(([t, n]) => `<tr><td>${CREDIT[t] || t}</td><td class="getal"><strong>${n}</strong></td></tr>`).join('')}</table>` : '<p class="klein dim" style="margin:.4rem 0 0">Geen credits.</p>'}</div>
          <div class="kaart"><div class="rij tussen"><h2 style="margin:0">Lidmaatschap</h2><button class="knop klein stil" data-abo>+ Toekennen</button></div>${d.lidmaatschappen.length ? `<table style="margin-top:.4rem">${d.lidmaatschappen.map(x => `<tr><td>${esc(x.plan_name)}<div class="klein dim">${euro(x.price_cents)}/mnd · sinds ${kortTs(x.started_at)}${x.ends_at ? ' · tot ' + kortTs(x.ends_at) : ''}${x.mollie_subscription_id ? ' · incasso via Mollie' : ' · handmatig'}</div></td><td><span class="tag ${x.status === 'active' ? 'groen' : x.status === 'past_due' ? 'rood' : ''}">${x.status}</span></td><td class="getal">${x.status === 'active' ? `<button class="knop klein rand" data-abo-status="${esc(x.id)}" data-naar="paused">Pauze</button> <button class="knop klein rand" data-abo-status="${esc(x.id)}" data-naar="cancelled">Stop</button>` : x.status === 'paused' ? `<button class="knop klein stil" data-abo-status="${esc(x.id)}" data-naar="active">Hervat</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="klein dim" style="margin:.4rem 0 0">Geen abonnement.</p>'}</div>
        </div></div>
      <div class="kaart" style="margin-top:.8rem"><h2>Lessen en afspraken</h2>${d.boekingen.length || d.afspraken.length ? `<table>${[...d.boekingen.map(b => ({ t: b.starts_at, w: b.name, s: BOEK[b.status] || b.status, v: b.paid_via })), ...d.afspraken.map(a => ({ t: a.starts_at, w: `${a.kind} met ${a.trainer_name}`, s: a.status, v: a.paid_via }))].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 40).map(x => `<tr><td class="klein">${kortTs(x.t)} ${tijdTs(x.t)}</td><td>${esc(x.w)}</td><td><span class="tag">${esc(x.s)}</span> ${x.v === 'trial' ? '<span class="tag paars">proefles</span>' : x.v === 'free' ? '<span class="tag">gratis</span>' : ''}</td></tr>`).join('')}</table>` : '<p class="klein dim">Nog niets.</p>'}</div>
      <div class="raster-2" style="margin-top:.8rem"><div class="kaart" style="margin:0"><h2>Betalingen</h2>${d.betalingen.length ? `<table>${d.betalingen.map(b => `<tr><td class="klein">${kortTs(b.created_at)}</td><td class="klein">${esc(b.description)}</td><td class="getal">${euro(b.amount_cents)}</td><td><span class="tag ${b.status === 'paid' ? 'groen' : b.status === 'open' ? 'oranje' : 'rood'}">${b.status}</span></td></tr>`).join('')}</table>` : '<p class="klein dim">Geen betalingen.</p>'}</div>
      <div class="kaart" style="margin:0"><h2>Creditmutaties</h2>${d.ledger.length ? `<table>${d.ledger.slice(0, 25).map(l => `<tr><td class="klein">${kortTs(l.created_at)}</td><td class="klein">${(CREDIT[l.credit_type] || l.credit_type).toLowerCase()} · ${esc(l.reason)}${l.note ? ' · ' + esc(l.note) : ''}</td><td class="getal">${l.delta > 0 ? '+' : ''}${l.delta}</td></tr>`).join('')}</table>` : '<p class="klein dim">Geen mutaties.</p>'}</div></div>`;
    $('[data-terug]').onclick = () => TABS.klanten();
    $('#f-gegevens').onsubmit = async e => { e.preventDefault(); const r = await doe({ actie: 'klant_bewaar', id, ...formData('#f-gegevens') }); toast(r.ok ? 'Opgeslagen.' : r.fout); if (r.ok) klant(id); };
    $('[data-credits]').onclick = () => dialoog({ kop: 'Credits aanpassen', inhoud: `<form id="f-credits">${keuze('Soort', 'type', Object.entries(CREDIT), 'group')}${veld('Aantal (negatief = eraf)', 'aantal', 1, 'number')}${veld('Geldig (maanden, leeg = onbeperkt)', 'geldig_maanden', '', 'number')}${veld('Reden', 'notitie', 'overgezet uit Virtuagym')}</form>`, knoppen: [{ tekst: 'Boek', actie: async () => { const r = await doe({ actie: 'credits', lid: id, ...formData('#f-credits') }); if (r.fout) { toast(r.fout); return false; } klant(id); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
    $('[data-abo]').onclick = () => dialoog({ kop: 'Abonnement toekennen', inhoud: `<p class="klein dim">Zonder incasso via Mollie: handig voor leden die je overzet of die anders betalen. De incasso regel je dan zelf.</p><form id="f-abo">${keuze('Abonnement', 'plan', abos.map(p => [p.id, `${p.name} (${euro(p.price_cents)})`]))}${veld('Notitie', 'notitie', 'overgezet uit Virtuagym')}</form>`, knoppen: [{ tekst: 'Toekennen', actie: async () => { const r = await doe({ actie: 'lidmaatschap_zet', lid: id, ...formData('#f-abo') }); if (r.fout) { toast(r.fout); return false; } klant(id); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
    $$('[data-abo-status]').forEach(b => b.onclick = async () => { const r = await doe({ actie: 'lidmaatschap_status', id: b.dataset.aboStatus, status: b.dataset.naar }); toast(r.ok ? 'Bijgewerkt.' : r.fout); klant(id); });
  }

  /* ── Geld ── */
  let maand = vandaagIso().slice(0, 7);
  TABS.geld = async () => {
    const d = await lees('geld', '&maand=' + maand);
    if (d.fout) { inhoud.innerHTML = `<p class="melding fout">${esc(d.fout)}</p>`; return; }
    const [j, mm] = maand.split('-').map(Number); const vorige = mm === 1 ? `${j - 1}-12` : `${j}-${String(mm - 1).padStart(2, '0')}`; const volgende = mm === 12 ? `${j + 1}-01` : `${j}-${String(mm + 1).padStart(2, '0')}`;
    const max = Math.max(1, ...d.per_product.map(x => x.cents));
    inhoud.innerHTML = `<h1>Geld</h1><div class="weeknav"><button class="knop klein stil" data-maand="${vorige}">‹</button><h2>${['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][mm - 1]} ${j}</h2><button class="knop klein stil" data-maand="${volgende}">›</button></div>
      <div class="raster-2" style="margin-bottom:1rem"><div class="kaart" style="margin:0"><div class="cijfer">${euro(d.totaal)}</div><div class="klein dim">ontvangen (incl. btw)</div></div><div class="kaart" style="margin:0"><div class="cijfer">${euro(d.btw)}</div><div class="klein dim">waarvan btw (9%)</div></div><div class="kaart" style="margin:0"><div class="cijfer">${d.aantal}</div><div class="klein dim">betalingen</div></div><div class="kaart" style="margin:0"><div class="cijfer ${d.openstaand ? 'verloop-tekst' : ''}">${d.openstaand}</div><div class="klein dim">mislukte incasso's</div></div></div>
      <div class="kaart"><h2>Per product</h2>${d.per_product.length ? d.per_product.map(x => `<div style="margin:.5rem 0"><div class="rij tussen klein"><span>${esc(x.naam)}</span><strong>${euro(x.cents)}</strong></div><div class="balk"><i style="width:${Math.round(x.cents / max * 100)}%"></i></div></div>`).join('') : '<p class="klein dim">Nog niets ontvangen deze maand.</p>'}</div>
      <div class="kaart"><div class="rij tussen"><h2 style="margin:0">Alle betalingen</h2><button class="knop klein stil" data-csv>Download CSV</button></div>${d.betalingen.length ? `<div class="scroll-x"><table style="margin-top:.5rem"><thead><tr><th>Datum</th><th>Wie</th><th>Wat</th><th class="getal">Bedrag</th></tr></thead>${d.betalingen.map(b => `<tr><td class="klein">${kortTs(b.paid_at)}</td><td class="klein">${esc(b.name || b.email || '')}</td><td class="klein">${esc(b.description)}</td><td class="getal">${euro(b.amount_cents)}</td></tr>`).join('')}</table></div>` : ''}</div>
      <p class="hint">Alleen betalingen via het systeem (Mollie). Btw gerekend als 9% (sportlessen). Klopt dat niet voor een product, zeg het dan: dan maken we het per product instelbaar.</p>`;
    $$('[data-maand]').forEach(b => b.onclick = () => { maand = b.dataset.maand; TABS.geld(); });
    $('[data-csv]').onclick = () => { const rijen = [['datum', 'naam', 'email', 'omschrijving', 'bedrag_eur', 'soort']].concat(d.betalingen.map(b => [kortTsIso(b.paid_at), b.name || '', b.email || '', b.description, (b.amount_cents / 100).toFixed(2).replace('.', ','), b.kind])); const csv = rijen.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = `winnerscircle-${maand}.csv`; a.click(); };
  };

  /* ── Producten ── */
  TABS.producten = async () => {
    const d = await lees('producten');
    if (d.fout) { inhoud.innerHTML = `<p class="melding fout">${esc(d.fout)}</p>`; return; }
    const form = p => `<form id="f-product">${veld('Naam', 'naam', p ? p.name : '')}${keuze('Soort', 'soort', [['credits', 'Credits / strippenkaart / losse sessie'], ['subscription', 'Abonnement (per maand)']], p ? p.kind : 'credits')}${keuze('Geeft credits voor', 'credit_type', Object.entries(CREDIT), p ? p.credit_type : 'group')}<div class="veld inline"><div>${veld('Prijs (€)', 'prijs', p ? (p.price_cents / 100).toFixed(2).replace('.', ',') : '')}</div><div>${veld('Aantal credits (per maand bij abonnement)', 'credits', p ? p.credits : 1, 'number')}</div></div><div class="veld inline"><div>${veld('Geldig (maanden)', 'geldig_maanden', p ? p.valid_months || '' : '', 'number')}</div><div>${veld('Min. looptijd (maanden)', 'min_maanden', p ? p.min_months : 0, 'number')}</div></div><div class="veld"><label><input type="checkbox" name="onbeperkt" ${p && p.unlimited ? 'checked' : ''}> Onbeperkt groepslessen</label></div><div class="veld"><label><input type="checkbox" name="zichtbaar" ${!p || p.visible ? 'checked' : ''}> Zichtbaar in de shop</label></div><div class="veld"><label>Omschrijving</label><textarea name="omschrijving">${esc(p ? p.description : '')}</textarea></div>${veld('Volgorde', 'volgorde', p ? p.sort : 100, 'number')}</form>`;
    const open = p => dialoog({ kop: p ? 'Product aanpassen' : 'Nieuw product', inhoud: form(p), knoppen: [{ tekst: 'Opslaan', actie: async () => { const f = formData('#f-product'); f.onbeperkt = $('#f-product [name=onbeperkt]').checked; f.zichtbaar = $('#f-product [name=zichtbaar]').checked; const r = await doe({ actie: 'product_bewaar', id: p && p.id, ...f }); if (r.fout) { toast(r.fout); return false; } toast('Opgeslagen.'); TABS.producten(); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
    inhoud.innerHTML = `<div class="rij tussen" style="flex-wrap:wrap;gap:.6rem"><h1 style="margin:0">Producten</h1><button class="knop klein" data-nieuw>+ Product</button></div><p class="dim klein">Dit is wat leden in de shop zien en kopen. Prijzen pas je hier aan; vanaf dat moment gelden ze voor nieuwe aankopen.</p>
      <div class="scroll-x"><table><thead><tr><th>Naam</th><th>Soort</th><th class="getal">Prijs</th><th>Credits</th><th></th></tr></thead>${d.producten.map(p => `<tr class="klik" data-product="${esc(p.id)}"><td><strong>${esc(p.name)}</strong>${p.visible ? '' : ' <span class="tag">verborgen</span>'}<div class="klein dim">${esc(p.description)}</div></td><td class="klein">${p.kind === 'subscription' ? 'abonnement' : 'credits'}</td><td class="getal">${euro(p.price_cents)}${p.period ? '<span class="klein dim">/mnd</span>' : ''}</td><td class="klein">${p.unlimited ? 'onbeperkt' : `${p.credits} × ${(CREDIT[p.credit_type] || p.credit_type).toLowerCase()}`}${p.valid_months ? `<br>${p.valid_months} mnd geldig` : ''}${p.min_months > 1 ? `<br>min. ${p.min_months} mnd` : ''}</td><td class="getal"><button class="knop klein stil">Wijzig</button></td></tr>`).join('')}</table></div>
      <h2 style="margin-top:1.5rem">Lestypes</h2><div class="scroll-x"><table>${d.types.map(t => `<tr class="klik" data-type="${esc(t.id)}"><td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(t.color)};margin-right:.4rem"></span><strong>${esc(t.name)}</strong><div class="klein dim">${esc(t.description)}</div></td><td class="klein">${t.duration_min} min · ${t.capacity_default} plekken${t.min_participants > 1 ? ` · min. ${t.min_participants}` : ''}</td><td class="klein">${t.credits_cost || 1} × ${(CREDIT[t.credit_type] || t.credit_type).toLowerCase()}<br>gast ${euro(t.guest_price_cents)}</td></tr>`).join('')}</table></div><button class="knop klein stil" data-nieuw-type style="margin-top:.6rem">+ Lestype</button>`;
    $('[data-nieuw]').onclick = () => open(null);
    $$('[data-product]').forEach(r => r.onclick = () => open(d.producten.find(p => p.id === r.dataset.product)));
    const typeForm = t => `<form id="f-type">${veld('Naam', 'naam', t ? t.name : '')}<div class="veld inline"><div>${veld('Duur (min)', 'duur', t ? t.duration_min : 45, 'number')}</div><div>${veld('Plekken', 'capaciteit', t ? t.capacity_default : 8, 'number')}</div></div><div class="veld inline"><div>${veld('Minimum deelnemers', 'minimum', t ? t.min_participants : 1, 'number')}</div><div>${veld('Gastprijs (€)', 'gastprijs', t ? (t.guest_price_cents / 100).toFixed(2).replace('.', ',') : '12,00')}</div></div>${keuze('Kost credit', 'credit_type', Object.entries(CREDIT), t ? t.credit_type : 'group')}${keuze('Zichtbaar voor', 'zichtbaarheid', [['public', 'iedereen'], ['group', 'alleen groep'], ['private', 'alleen beheer']], t ? t.visibility : 'public')}${veld('Credits per les', 'credits', t ? t.credits_cost : 1, 'number', 'min="1" max="10"')}${veld('Kleur', 'kleur', t ? t.color : '#ff9900', 'color')}<div class="veld"><label>Wat het is (zien leden bij de les, kort houden)</label><textarea name="omschrijving">${esc(t ? t.description : '')}</textarea></div><div class="veld"><label>Neem mee</label><textarea name="meenemen">${esc(t ? t.bring : '')}</textarea></div></form>`;
    const openType = t => dialoog({ kop: t ? 'Lestype aanpassen' : 'Nieuw lestype', inhoud: typeForm(t), knoppen: [{ tekst: 'Opslaan', actie: async () => { const r = await doe({ actie: 'lestype_bewaar', id: t && t.id, ...formData('#f-type') }); if (r.fout) { toast(r.fout); return false; } TABS.producten(); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
    $$('[data-type]').forEach(r => r.onclick = () => openType(d.types.find(t => t.id === r.dataset.type)));
    $('[data-nieuw-type]').onclick = () => openType(null);
  };

  /* ── Groepen ── */
  TABS.groepen = async () => {
    const d = await lees('groepen'); const s = await lees('sjablonen');
    const open = async g => {
      const k = await lees('klanten');
      dialoog({ kop: g ? g.name : 'Nieuwe groep', inhoud: `<form id="f-groep">${veld('Naam', 'naam', g ? g.name : '')}${keuze('Trainer', 'trainer', [['', '—']].concat(s.trainers.map(t => [t.id, t.name])), g ? g.trainer_id || '' : '')}<div class="veld"><label>Leden</label><div style="max-height:260px;overflow:auto;border:1px solid var(--lijn);border-radius:12px;padding:.5rem">${k.klanten.map(x => `<label style="display:flex;gap:.5rem;padding:.25rem 0"><input type="checkbox" name="leden" value="${esc(x.id)}" ${g && g.leden.some(l => l.id === x.id) ? 'checked' : ''}> ${esc(x.name || x.email)}</label>`).join('')}</div></div></form>`,
        knoppen: [{ tekst: 'Opslaan', actie: async () => { const f = formData('#f-groep'); f.leden = $$('#f-groep [name=leden]:checked').map(x => x.value); const r = await doe({ actie: 'groep_bewaar', id: g && g.id, ...f }); if (r.fout) { toast(r.fout); return false; } TABS.groepen(); } }, ...(g ? [{ tekst: 'Verwijder', klasse: 'rood', actie: async () => { if (!confirm('Groep verwijderen?')) return false; await doe({ actie: 'groep_weg', id: g.id }); TABS.groepen(); } }] : []), { tekst: 'Annuleren', klasse: 'stil' }] });
    };
    inhoud.innerHTML = `<div class="rij tussen" style="flex-wrap:wrap;gap:.6rem"><h1 style="margin:0">Besloten groepen</h1><button class="knop klein" data-nieuw>+ Groep</button></div><p class="dim klein">Een groep ziet alleen zijn eigen trainingen in het rooster. Ieder lid schrijft zich zelf in en betaalt per persoon. Plan de training via Rooster → Vaste lessen of + Les, met "Voor wie: groep".</p>
      ${d.groepen.length ? d.groepen.map(g => `<div class="kaart klik" data-groep="${esc(g.id)}" style="cursor:pointer"><div class="rij tussen"><div><strong>${esc(g.name)}</strong><div class="klein dim">${g.leden.length} leden${g.trainer_name ? ' · ' + esc(g.trainer_name) : ''}</div></div><span class="dim">›</span></div><div class="klein dim" style="margin-top:.3rem">${g.leden.map(l => esc(l.name || l.email)).join(', ')}</div></div>`).join('') : '<p class="leeg-staat">Nog geen groepen.</p>'}`;
    $('[data-nieuw]').onclick = () => open(null);
    $$('[data-groep]').forEach(el => el.onclick = () => open(d.groepen.find(g => g.id === el.dataset.groep)));
  };

  /* ── Beschikbaarheid ── */
  TABS.beschikbaarheid = async () => {
    const d = await lees('beschikbaarheid');
    inhoud.innerHTML = `<div class="rij tussen" style="flex-wrap:wrap;gap:.6rem"><h1 style="margin:0">Beschikbaarheid</h1><button class="knop klein" data-nieuw>+ Blok</button></div><p class="dim klein">Werkblokken waarin leden een personal of duo training kunnen boeken, in stukken van 45 minuten. Leden zien alleen vrij of bezet, nooit namen.</p>
      ${d.blokken.length ? `<table>${d.blokken.map(b => `<tr><td>${esc(b.trainer_name)}</td><td>${b.date ? kort(String(b.date).slice(0, 10)) : 'elke ' + WEEKDAG[b.weekday]}</td><td>${b.start_time}–${b.end_time}</td><td class="klein dim">${b.slot_min} min</td><td class="getal"><button class="knop klein rand" data-weg="${esc(b.id)}">×</button></td></tr>`).join('')}</table>` : '<p class="leeg-staat">Nog geen blokken. Voeg er een toe, dan kunnen leden privétrainingen boeken.</p>'}`;
    $('[data-nieuw]').onclick = () => dialoog({ kop: 'Nieuw werkblok', inhoud: `<form id="f-blok">${ik.role === 'admin' ? keuze('Trainer', 'trainer', d.trainers.map(t => [t.id, t.name]), ik.id) : ''}${keuze('Herhaling', 'weekdag', [['', 'Eenmalig (kies datum)']].concat(Object.entries(WEEKDAG).map(([v, t]) => [v, 'elke ' + t])), 2)}${veld('Datum (alleen bij eenmalig)', 'datum', '', 'date')}<div class="veld inline"><div>${veld('Van', 'van', '19:00', 'time')}</div><div>${veld('Tot', 'tot', '21:15', 'time')}</div></div>${veld('Bloklengte (min)', 'slot', 45, 'number')}</form>`, knoppen: [{ tekst: 'Opslaan', actie: async () => { const f = formData('#f-blok'); if (f.weekdag) f.datum = ''; const r = await doe({ actie: 'blok_bewaar', ...f }); if (r.fout) { toast(r.fout); return false; } TABS.beschikbaarheid(); } }, { tekst: 'Annuleren', klasse: 'stil' }] });
    $$('[data-weg]').forEach(b => b.onclick = async () => { await doe({ actie: 'blok_weg', id: b.dataset.weg }); TABS.beschikbaarheid(); });
  };

  /* ── Instellingen ── */
  TABS.instellingen = async () => {
    const d = await lees('instellingen'); const r = d.regels || {};
    inhoud.innerHTML = `<h1>Instellingen</h1><form id="f-regels" class="kaart">${veld('Afmelden met credit terug tot (uren vooraf)', 'annuleren_uren', r.annuleren_uren, 'number')}
      <div class="veld"><label><input type="checkbox" name="wachtlijst_auto" ${r.wachtlijst_auto ? 'checked' : ''}> Wachtlijst schuift automatisch door als er een plek vrijkomt</label></div>
      <div class="veld"><label><input type="checkbox" name="proefles_gratis" ${r.proefles_gratis ? 'checked' : ''}> Eerste groepsles gratis voor nieuwe mensen</label></div>
      <div class="veld"><label><input type="checkbox" name="gast_mag_boeken" ${r.gast_mag_boeken ? 'checked' : ''}> Niet-leden mogen zich via de site inschrijven (als gast)</label></div>
      <button class="knop klein" type="submit">Opslaan</button></form>
      <div class="kaart"><h2>Jij</h2><p class="klein dim">Ingelogd als ${esc(ik.name || ik.email)} (${ik.role === 'admin' ? 'beheerder' : 'trainer'}).</p><button class="knop klein stil" data-uit>Uitloggen</button></div>`;
    $('#f-regels').onsubmit = async e => { e.preventDefault(); const f = formData('#f-regels'); ['wachtlijst_auto', 'proefles_gratis', 'gast_mag_boeken'].forEach(k => { f[k] = $(`#f-regels [name=${k}]`).checked; }); const x = await doe({ actie: 'instellingen', ...f }); toast(x.ok ? 'Opgeslagen.' : x.fout); };
    $('[data-uit]').onclick = async () => { await api('/api/auth', { actie: 'uit' }); location.href = '/app'; };
  };

  function toonTab(naam) {
    if (!TABS[naam]) naam = 'vandaag';
    $$('[data-tab]').forEach(a => a.classList.toggle('actief', a.dataset.tab === naam));
    inhoud.innerHTML = '<div class="laden"></div>';
    TABS[naam]().catch(e => { inhoud.innerHTML = `<p class="melding fout">${esc(e.message)}</p>`; });
  }
  window.addEventListener('hashchange', () => toonTab(location.hash.slice(1) || 'vandaag'));
  (async () => {
    const d = await api('/api/auth');
    if (!d.beheer) { location.href = '/app/inloggen?naar=beheer'; return; }
    ik = d.lid; $('[data-wie]').innerHTML = `<a class="knop klein stil" href="/app">Ledenapp</a><span class="klein">${esc(ik.name || ik.email)}</span>`;
    toonTab(location.hash.slice(1) || 'vandaag');
  })();
})();
