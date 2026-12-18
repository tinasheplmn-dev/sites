/* ═══════════════════════════════════════════════════════════════
   Roosterlogica: lessen uit sjablonen maken, weekoverzicht met
   bezetting, boeken en afmelden met credits, saldo.
   Alles wat met credits gebeurt gaat via credit_ledger (som = saldo).
   ═══════════════════════════════════════════════════════════════ */
const { q, one } = require('./_db');
const L = require('./_lib');

async function regels() {
  const r = await one("select value from site_settings where key = 'regels'");
  return Object.assign({ annuleren_uren: 24, wachtlijst_auto: true, proefles_gratis: true, gast_mag_boeken: true }, r ? r.value : {});
}

/* Lessen aanmaken voor de komende `weken` weken uit de actieve sjablonen.
   Idempotent: een les die er al is (zelfde sjabloon + starttijd) blijft staan. */
async function vulRooster(weken = 4) {
  const sjablonen = await q('select t.*, c.duration_min, c.min_participants from class_templates t join class_types c on c.id = t.class_type_id where t.active');
  const vandaag = L.isoDag(Date.now());
  let nieuw = 0;
  for (let i = 0; i < weken * 7; i++) {
    const datum = L.dagPlus(vandaag, i); const wd = L.weekdag(datum);
    for (const t of sjablonen.filter(s => s.weekday === wd)) {
      const start = L.lokaalNaarDate(datum, t.start_time);
      const eind = new Date(start.getTime() + t.duration_min * 60000);
      const bestaat = await one('select id from classes where template_id = $1 and starts_at = $2', [t.id, start]);
      if (bestaat) continue;
      await q('insert into classes (id, class_type_id, template_id, starts_at, ends_at, capacity, min_participants, trainer_id, visibility, group_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
        [L.newId(12), t.class_type_id, t.id, start, eind, t.capacity, t.min_participants, t.trainer_id, t.visibility, t.group_id]);
      nieuw++;
    }
  }
  return nieuw;
}

/* Lessen tussen twee momenten, met bezetting. Voor een lid ook zijn eigen status.
   Zichtbaarheid: public voor iedereen; group alleen voor groepsleden en beheer; private alleen beheer. */
async function lessen({ van, tot, lid }) {
  const rijen = await q(`
    select c.*, t.name, t.color, t.description, t.audience, t.bring, t.duration_min, t.credits_cost, t.credit_type, t.guest_price_cents,
           m.name as trainer_name,
           (select count(*)::int from bookings b where b.class_id = c.id and b.status in ('booked','attended')) as bezet,
           (select count(*)::int from bookings b where b.class_id = c.id and b.status = 'waitlist') as wachtlijst
    from classes c join class_types t on t.id = c.class_type_id
    left join members m on m.id = c.trainer_id
    where c.starts_at >= $1 and c.starts_at < $2
    order by c.starts_at`, [van, tot]);
  let mijn = {}; let groepen = new Set();
  if (lid) {
    (await q('select class_id, status, id from bookings where member_id = $1 and status in (\'booked\',\'waitlist\',\'attended\')', [lid.id])).forEach(b => { mijn[b.class_id] = b; });
    (await q('select group_id from group_members where member_id = $1', [lid.id])).forEach(g => groepen.add(g.group_id));
  }
  const beheer = lid && (lid.role === 'admin' || lid.role === 'trainer');
  return rijen.filter(c => c.visibility === 'public' || beheer || (c.visibility === 'group' && groepen.has(c.group_id))).map(c => ({
    id: c.id, type: c.class_type_id, naam: c.name, kleur: c.color, omschrijving: c.description, voor_wie: c.audience, meenemen: c.bring, duur: Math.round((new Date(c.ends_at) - new Date(c.starts_at)) / 60000), credits: c.credits_cost, notitie: c.note, trainer: c.trainer_name || '',
    start: c.starts_at, eind: c.ends_at, datum: L.isoDag(c.starts_at), tijd: L.delen(c.starts_at).tijd, eindtijd: L.delen(c.ends_at).tijd,
    capaciteit: c.capacity, bezet: c.bezet, vrij: Math.max(0, c.capacity - c.bezet), wachtlijst: c.wachtlijst, minimum: c.min_participants,
    zichtbaarheid: c.visibility, groep: c.group_id, status: c.status, credit_type: c.credit_type, gastprijs: c.guest_price_cents,
    mijn: mijn[c.id] ? mijn[c.id].status : null, mijn_boeking: mijn[c.id] ? mijn[c.id].id : null,
    voorbij: new Date(c.starts_at).getTime() < Date.now(),
  }));
}

/* ── credits ── */
async function saldo(memberId) {
  const rijen = await q(`select credit_type, coalesce(sum(delta),0)::int as n from credit_ledger where member_id = $1 and (expires_at is null or expires_at > now() or delta < 0) group by credit_type`, [memberId]);
  const out = {}; rijen.forEach(r => { out[r.credit_type] = r.n; });
  return out;
}
async function onbeperkt(memberId) {
  return Boolean(await one(`select ms.id from memberships ms join plans p on p.id = ms.plan_id where ms.member_id = $1 and ms.status = 'active' and p.unlimited and (ms.ends_at is null or ms.ends_at > now())`, [memberId]));
}
async function boekCredit(memberId, type, delta, reason, refId, note) {
  await q('insert into credit_ledger (id, member_id, credit_type, delta, reason, ref_id, note) values ($1,$2,$3,$4,$5,$6,$7)', [L.newId(12), memberId, type, delta, reason, refId || null, note || '']);
}

/* Hoe betaalt dit lid deze les? 'unlimited' | 'credit' | 'trial' | null (geen dekking) */
async function dekking(lid, les) {
  if (les.credit_type === 'group' && await onbeperkt(lid.id)) return 'unlimited';
  const s = await saldo(lid.id);
  if ((s[les.credit_type] || 0) >= (les.credits_cost || 1)) return 'credit';
  const r = await regels();
  if (r.proefles_gratis && les.credit_type === 'group' && lid.status === 'lead') {
    const eerder = await one("select id from bookings where member_id = $1 and paid_via = 'trial'", [lid.id]);
    if (!eerder) return 'trial';
  }
  return null;
}

/* Lid schrijft zich in. Geeft { ok, status, boeking } of { fout }. */
async function boek(lid, classId) {
  const les = await one('select c.*, t.credit_type, t.credits_cost, t.name from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [classId]);
  if (!les || les.status !== 'scheduled') return { fout: 'Deze les bestaat niet of is geannuleerd.' };
  if (new Date(les.starts_at).getTime() < Date.now()) return { fout: 'Deze les is al begonnen.' };
  if (les.visibility === 'group' && !(await one('select 1 from group_members where group_id = $1 and member_id = $2', [les.group_id, lid.id])) && lid.role === 'member') return { fout: 'Deze training is alleen voor leden van die groep.' };
  const al = await one("select * from bookings where class_id = $1 and member_id = $2 and status in ('booked','waitlist')", [classId, lid.id]);
  if (al) return { ok: true, status: al.status, boeking: al.id, al: true };
  const bezet = (await one("select count(*)::int as n from bookings where class_id = $1 and status in ('booked','attended')", [classId])).n;
  const via = await dekking(lid, les);
  if (!via) return { fout: 'Je hebt geen credits voor deze les.', geen_credits: true, credit_type: les.credit_type };
  const status = bezet >= les.capacity ? 'waitlist' : 'booked';
  const id = L.newId(12);
  await q('insert into bookings (id, class_id, member_id, status, paid_via) values ($1,$2,$3,$4,$5)', [id, classId, lid.id, status, via]);
  if (status === 'booked' && via === 'credit') await boekCredit(lid.id, les.credit_type, -(les.credits_cost || 1), 'booking', id, les.name);
  if (via === 'trial' && lid.status === 'lead') await q("update members set status = 'trial' where id = $1", [lid.id]);
  return { ok: true, status, boeking: id, via };
}

/* Afmelden. Binnen de termijn: credit terug. Daarna: credit kwijt (bij unlimited telt het als no-show). */
async function meldAf(lid, bookingId) {
  const b = await one('select b.*, c.starts_at, c.id as class_id, t.credit_type, t.credits_cost from bookings b join classes c on c.id = b.class_id join class_types t on t.id = c.class_type_id where b.id = $1 and b.member_id = $2', [bookingId, lid.id]);
  if (!b || !['booked', 'waitlist'].includes(b.status)) return { fout: 'Deze inschrijving is er niet (meer).' };
  const r = await regels();
  const opTijd = new Date(b.starts_at).getTime() - Date.now() > r.annuleren_uren * 3600000;
  await q('update bookings set status = $1, cancelled_at = now() where id = $2', [opTijd || b.status === 'waitlist' ? 'cancelled' : 'no_show', bookingId]);
  let teruggegeven = false;
  if (b.status === 'booked' && b.paid_via === 'credit' && opTijd) { await boekCredit(lid.id, b.credit_type, b.credits_cost || 1, 'cancel', bookingId, 'op tijd afgemeld'); teruggegeven = true; }
  if (b.status === 'booked' && b.paid_via === 'trial') await q("update bookings set paid_via = null where id = $1", [bookingId]);
  if (b.status === 'booked') await schuifWachtlijst(b.class_id);
  return { ok: true, teruggegeven, opTijd };
}

/* Plek vrij: eerste op de wachtlijst schuift door (automatisch, als de regels dat zeggen). */
async function schuifWachtlijst(classId) {
  const r = await regels(); if (!r.wachtlijst_auto) return;
  const les = await one('select c.*, t.credit_type, t.credits_cost, t.name from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [classId]);
  const bezet = (await one("select count(*)::int as n from bookings where class_id = $1 and status in ('booked','attended')", [classId])).n;
  if (bezet >= les.capacity) return;
  const w = await one("select b.*, m.email, m.name as member_name from bookings b join members m on m.id = b.member_id where b.class_id = $1 and b.status = 'waitlist' order by b.created_at limit 1", [classId]);
  if (!w) return;
  await q("update bookings set status = 'booked' where id = $1", [w.id]);
  if (w.paid_via === 'credit') await boekCredit(w.member_id, les.credit_type, -(les.credits_cost || 1), 'booking', w.id, les.name + ' (van wachtlijst)');
  try { await require('./_mail').boekingBevestigd({ email: w.email, naam: w.member_name, les: les.name, wanneer: `${L.datumTekst(les.starts_at)} om ${L.delen(les.starts_at).tijd}`, link: (process.env.SITE_URL || '') + '/app' }); } catch (e) { /* mail mag niet blokkeren */ }
}

module.exports = { regels, vulRooster, lessen, saldo, onbeperkt, boekCredit, dekking, boek, meldAf, schuifWachtlijst };
