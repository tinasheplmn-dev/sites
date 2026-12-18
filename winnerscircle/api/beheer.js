/* /api/beheer — alleen voor rol admin (en trainer voor rooster/vandaag).
   GET ?wat=vandaag | klanten | klant&id= | rooster&week= | producten | geld&maand=YYYY-MM | instellingen | sjablonen | groepen | beschikbaarheid
   POST {actie: ...}  zie onderaan */
const L = require('./_lib');
const A = require('./_auth');
const R = require('./_rooster');
const { q, one } = require('./_db');

const log = (actor, action, subject, before, after) => q('insert into audit_log (id, actor_id, action, subject, before, after) values ($1,$2,$3,$4,$5,$6)', [L.newId(12), actor, action, String(subject || ''), before ? JSON.stringify(before) : null, after ? JSON.stringify(after) : null]);

const LEZEN = {
  async vandaag() {
    const dag = L.isoDag(Date.now());
    const van = L.lokaalNaarDate(dag, '00:00'), tot = L.lokaalNaarDate(L.dagPlus(dag, 1), '00:00');
    const lessen = await q(`select c.*, t.name, t.color, m.name as trainer_name from classes c join class_types t on t.id = c.class_type_id left join members m on m.id = c.trainer_id where c.starts_at >= $1 and c.starts_at < $2 order by c.starts_at`, [van, tot]);
    for (const l of lessen) {
      l.deelnemers = await q(`select b.id, b.status, b.paid_via, m.id as member_id, m.name, m.email, m.phone from bookings b join members m on m.id = b.member_id where b.class_id = $1 and b.status in ('booked','waitlist','attended','no_show') order by b.status, b.created_at`, [l.id]);
      l.tijd = L.delen(l.starts_at).tijd;
    }
    const afspraken = await q(`select a.*, m.name as lid_naam, m.phone, t.name as trainer_name from appointments a join members m on m.id = a.member_id join members t on t.id = a.trainer_id where a.starts_at >= $1 and a.starts_at < $2 and a.status in ('requested','confirmed','done') order by a.starts_at`, [van, tot]);
    afspraken.forEach(a => { a.tijd = L.delen(a.starts_at).tijd; a.eindtijd = L.delen(a.ends_at).tijd; });
    const cijfers = {
      leden_actief: (await one("select count(*)::int as n from members where status = 'active'")).n,
      proef_en_leads: (await one("select count(*)::int as n from members where status in ('lead','trial')")).n,
      omzet_maand: (await one("select coalesce(sum(amount_cents),0)::int as n from payments where status = 'paid' and paid_at >= date_trunc('month', now())")).n,
      boekingen_week: (await one("select count(*)::int as n from bookings b join classes c on c.id = b.class_id where b.status in ('booked','attended') and c.starts_at >= date_trunc('week', now()) and c.starts_at < date_trunc('week', now()) + interval '7 days'")).n,
    };
    return { dag, lessen, afspraken, cijfers };
  },
  async klanten({ zoek, status }) {
    const rijen = await q(`select m.id, m.name, m.email, m.phone, m.role, m.status, m.created_at, m.last_login_at,
        (select p.name from memberships ms join plans p on p.id = ms.plan_id where ms.member_id = m.id and ms.status = 'active' order by ms.started_at desc limit 1) as plan,
        (select max(c.starts_at) from bookings b join classes c on c.id = b.class_id where b.member_id = m.id and b.status in ('booked','attended')) as laatste_les
      from members m where ($1 = '' or lower(m.name) like $2 or lower(m.email) like $2) and ($3 = '' or m.status = $3) order by m.name, m.email limit 300`, [zoek || '', '%' + (zoek || '').toLowerCase() + '%', status || '']);
    for (const r of rijen) r.saldo = await R.saldo(r.id);
    return { klanten: rijen };
  },
  async klant({ id }) {
    const lid = await one('select * from members where id = $1', [id]); if (!lid) return { fout: 'Niet gevonden' };
    return {
      lid: { ...lid, mollie_customer_id: lid.mollie_customer_id ? 'gekoppeld' : null },
      saldo: await R.saldo(id), onbeperkt: await R.onbeperkt(id),
      lidmaatschappen: await q('select ms.*, p.name as plan_name, p.price_cents from memberships ms join plans p on p.id = ms.plan_id where ms.member_id = $1 order by ms.started_at desc', [id]),
      boekingen: await q(`select b.id, b.status, b.paid_via, b.created_at, c.starts_at, t.name from bookings b join classes c on c.id = b.class_id join class_types t on t.id = c.class_type_id where b.member_id = $1 order by c.starts_at desc limit 40`, [id]),
      afspraken: await q('select a.*, t.name as trainer_name from appointments a join members t on t.id = a.trainer_id where a.member_id = $1 order by a.starts_at desc limit 20', [id]),
      ledger: await q('select * from credit_ledger where member_id = $1 order by created_at desc limit 60', [id]),
      betalingen: await q('select id, amount_cents, status, description, kind, created_at, paid_at from payments where member_id = $1 order by created_at desc limit 40', [id]),
      groepen: await q('select g.id, g.name from groups g join group_members gm on gm.group_id = g.id where gm.member_id = $1', [id]),
    };
  },
  async rooster({ week }, lid) {
    await R.vulRooster(4);
    const maandag = L.maandagVan(/^\d{4}-\d{2}-\d{2}$/.test(week || '') ? week : L.isoDag(Date.now()));
    const lessen = await R.lessen({ van: L.lokaalNaarDate(maandag, '00:00'), tot: L.lokaalNaarDate(L.dagPlus(maandag, 7), '00:00'), lid });
    return { week: maandag, lessen, types: await q('select * from class_types order by name'), trainers: await q("select id, name from members where role in ('trainer','admin') order by name"), groepen: await q('select * from groups order by name') };
  },
  async les({ id }) {
    const les = await one('select c.*, t.name from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [id]);
    const deelnemers = await q(`select b.id, b.status, b.paid_via, b.created_at, m.id as member_id, m.name, m.email, m.phone from bookings b join members m on m.id = b.member_id where b.class_id = $1 and b.status <> 'cancelled' order by b.status, b.created_at`, [id]);
    return { les, deelnemers };
  },
  async producten() { return { producten: await q('select * from plans order by sort, name'), types: await q('select * from class_types order by name') }; },
  async sjablonen() { return { sjablonen: await q('select t.*, c.name from class_templates t join class_types c on c.id = t.class_type_id order by weekday, start_time'), types: await q('select * from class_types order by name'), trainers: await q("select id, name from members where role in ('trainer','admin') order by name"), groepen: await q('select * from groups order by name') }; },
  async groepen() {
    const groepen = await q('select g.*, t.name as trainer_name from groups g left join members t on t.id = g.trainer_id order by g.name');
    for (const g of groepen) g.leden = await q('select m.id, m.name, m.email from group_members gm join members m on m.id = gm.member_id where gm.group_id = $1 order by m.name', [g.id]);
    return { groepen };
  },
  async beschikbaarheid() { return { blokken: await q('select a.*, m.name as trainer_name from availability a join members m on m.id = a.trainer_id order by m.name, weekday, date, start_time'), trainers: await q("select id, name from members where role in ('trainer','admin') order by name") }; },
  async geld({ maand }) {
    const m = /^\d{4}-\d{2}$/.test(maand || '') ? maand : L.isoDag(Date.now()).slice(0, 7);
    const van = L.lokaalNaarDate(m + '-01', '00:00'); const [j, mm] = m.split('-').map(Number); const tot = L.lokaalNaarDate(`${mm === 12 ? j + 1 : j}-${String(mm === 12 ? 1 : mm + 1).padStart(2, '0')}-01`, '00:00');
    const betalingen = await q(`select p.id, p.amount_cents, p.description, p.kind, p.paid_at, p.status, m.name, m.email from payments p left join members m on m.id = p.member_id where p.status = 'paid' and p.paid_at >= $1 and p.paid_at < $2 order by p.paid_at desc`, [van, tot]);
    const perProduct = {}; betalingen.forEach(b => { perProduct[b.description] = (perProduct[b.description] || 0) + b.amount_cents; });
    const totaal = betalingen.reduce((s, b) => s + b.amount_cents, 0);
    return { maand: m, totaal, btw: Math.round(totaal - totaal / 1.09), aantal: betalingen.length, per_product: Object.entries(perProduct).map(([naam, cents]) => ({ naam, cents })).sort((a, b) => b.cents - a.cents), betalingen,
      openstaand: await q("select count(*)::int as n from memberships where status = 'past_due'").then(r => r[0].n) };
  },
  async instellingen() { return { regels: await R.regels(), teksten: (await one("select value from site_settings where key = 'teksten'") || {}).value || {} }; },
  async logboek() { return { log: await q('select a.*, m.name as actor from audit_log a left join members m on m.id = a.actor_id order by a.created_at desc limit 200') }; },
};

const SCHRIJVEN = {
  /* rooster */
  async les_maak(b, lid) {
    const type = await one('select * from class_types where id = $1', [L.clean(b.type, 40)]); if (!type) throw new Error('Onbekend lestype');
    const start = L.lokaalNaarDate(L.clean(b.datum, 10), L.clean(b.tijd, 5)); const eind = new Date(start.getTime() + (Number(b.duur) || type.duration_min) * 60000);
    const id = L.newId(12);
    await q('insert into classes (id, class_type_id, starts_at, ends_at, capacity, min_participants, trainer_id, visibility, group_id, note) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [id, type.id, start, eind, Number(b.capaciteit) || type.capacity_default, Number(b.minimum) || type.min_participants, b.trainer || null, b.groep ? 'group' : (b.zichtbaarheid || type.visibility), b.groep || null, L.clean(b.notitie, 200)]);
    await log(lid.id, 'les_maak', id, null, b); return { id };
  },
  async les_wijzig(b, lid) {
    const oud = await one('select * from classes where id = $1', [L.clean(b.id, 40)]); if (!oud) throw new Error('Les niet gevonden');
    const start = b.datum && b.tijd ? L.lokaalNaarDate(L.clean(b.datum, 10), L.clean(b.tijd, 5)) : new Date(oud.starts_at);
    const duur = Number(b.duur) || Math.round((new Date(oud.ends_at) - new Date(oud.starts_at)) / 60000);
    await q('update classes set starts_at=$1, ends_at=$2, capacity=$3, min_participants=$4, trainer_id=$5, note=$6 where id=$7', [start, new Date(start.getTime() + duur * 60000), Number(b.capaciteit) || oud.capacity, Number(b.minimum) || oud.min_participants, b.trainer === undefined ? oud.trainer_id : (b.trainer || null), b.notitie === undefined ? oud.note : L.clean(b.notitie, 200), oud.id]);
    await log(lid.id, 'les_wijzig', oud.id, oud, b); return { ok: true };
  },
  async les_annuleer(b, lid) {
    const les = await one('select c.*, t.credit_type, t.credits_cost, t.name from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [L.clean(b.id, 40)]); if (!les) throw new Error('Les niet gevonden');
    await q("update classes set status = 'cancelled' where id = $1", [les.id]);
    const boekingen = await q("select * from bookings where class_id = $1 and status in ('booked','waitlist')", [les.id]);
    for (const bk of boekingen) {
      await q("update bookings set status = 'cancelled', cancelled_at = now() where id = $1", [bk.id]);
      if (bk.status === 'booked' && bk.paid_via === 'credit') await R.boekCredit(bk.member_id, les.credit_type, les.credits_cost || 1, 'cancel', bk.id, 'les geannuleerd door de studio');
      if (bk.status === 'booked' && bk.paid_via === 'trial') await q('update bookings set paid_via = null where id = $1', [bk.id]);
    }
    await log(lid.id, 'les_annuleer', les.id, null, { reden: L.clean(b.reden, 200), terug: boekingen.length }); return { ok: true, teruggegeven: boekingen.length };
  },
  async aanwezig(b, lid) {
    const status = ['attended', 'no_show', 'booked'].includes(b.status) ? b.status : 'attended';
    await q('update bookings set status = $1 where id = $2 and status in (\'booked\',\'attended\',\'no_show\')', [status, L.clean(b.boeking, 40)]); return { ok: true };
  },
  async inboeken(b, lid) {
    /* beheerder zet een lid op een les; zonder credits mag ook (reden verplicht) */
    const m = await one('select * from members where id = $1', [L.clean(b.lid, 40)]); if (!m) throw new Error('Lid niet gevonden');
    const r = await R.boek(m, L.clean(b.les, 40));
    if (r.geen_credits) {
      const id = L.newId(12);
      await q("insert into bookings (id, class_id, member_id, status, paid_via) values ($1,$2,$3,'booked','free')", [id, L.clean(b.les, 40), m.id]);
      await log(lid.id, 'inboeken_gratis', id, null, { reden: L.clean(b.reden, 200) }); return { ok: true, status: 'booked', gratis: true };
    }
    if (r.fout) throw new Error(r.fout); return r;
  },
  async afmelden(b, lid) {
    const bk = await one('select b.*, c.id as class_id, t.credit_type, t.credits_cost from bookings b join classes c on c.id = b.class_id join class_types t on t.id = c.class_type_id where b.id = $1', [L.clean(b.boeking, 40)]); if (!bk) throw new Error('Niet gevonden');
    await q("update bookings set status = 'cancelled', cancelled_at = now() where id = $1", [bk.id]);
    if (bk.status === 'booked' && bk.paid_via === 'credit' && b.terug !== false) await R.boekCredit(bk.member_id, bk.credit_type, bk.credits_cost || 1, 'cancel', bk.id, 'afgemeld door de studio');
    await R.schuifWachtlijst(bk.class_id); await log(lid.id, 'afmelden', bk.id); return { ok: true };
  },
  /* sjablonen */
  async sjabloon_bewaar(b, lid) {
    const id = b.id ? L.clean(b.id, 40) : L.newId(10);
    await q(`insert into class_templates (id, class_type_id, weekday, start_time, capacity, trainer_id, group_id, visibility, active) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      on conflict (id) do update set class_type_id=$2, weekday=$3, start_time=$4, capacity=$5, trainer_id=$6, group_id=$7, visibility=$8, active=$9`,
      [id, L.clean(b.type, 40), Number(b.weekdag), L.clean(b.tijd, 5), Number(b.capaciteit) || 8, b.trainer || null, b.groep || null, b.groep ? 'group' : (b.zichtbaarheid || 'public'), b.actief !== false]);
    await log(lid.id, 'sjabloon', id, null, b); return { id };
  },
  async sjabloon_weg(b, lid) { await q('update class_templates set active = false where id = $1', [L.clean(b.id, 40)]); await q("delete from classes where template_id = $1 and starts_at > now() and not exists (select 1 from bookings x where x.class_id = classes.id and x.status in ('booked','waitlist'))", [L.clean(b.id, 40)]); return { ok: true }; },
  /* klanten en credits */
  async klant_bewaar(b, lid) {
    const oud = await one('select * from members where id = $1', [L.clean(b.id, 40)]); if (!oud) throw new Error('Niet gevonden');
    const rol = ['member', 'trainer', 'admin'].includes(b.rol) ? b.rol : oud.role;
    if (rol !== oud.role && lid.role !== 'admin') throw new Error('Alleen een beheerder wijzigt rollen');
    const status = ['lead', 'trial', 'active', 'paused', 'cancelled'].includes(b.status) ? b.status : oud.status;
    await q('update members set name=$1, phone=$2, email=$3, role=$4, status=$5, note=$6 where id=$7', [L.clean(b.naam ?? oud.name, 80), L.clean(b.telefoon ?? oud.phone, 30), L.clean(b.email ?? oud.email, 120).toLowerCase(), rol, status, L.clean(b.notitie ?? oud.note, 1000), oud.id]);
    await log(lid.id, 'klant_bewaar', oud.id, { name: oud.name, phone: oud.phone, email: oud.email, role: oud.role, status: oud.status }, b); return { ok: true };
  },
  async klant_nieuw(b, lid) {
    const email = L.clean(b.email, 120).toLowerCase(); if (!L.isEmail(email)) throw new Error('E-mailadres klopt niet');
    const m = await A.vindOfMaakLid(email, L.clean(b.naam, 80));
    await q('update members set phone = $1, status = $2 where id = $3', [L.clean(b.telefoon, 30), ['lead', 'trial', 'active'].includes(b.status) ? b.status : m.status, m.id]);
    await log(lid.id, 'klant_nieuw', m.id); return { id: m.id };
  },
  async credits(b, lid) {
    const n = Number(b.aantal); if (!n || !b.type) throw new Error('Aantal en soort zijn verplicht');
    await q('insert into credit_ledger (id, member_id, credit_type, delta, reason, expires_at, note) values ($1,$2,$3,$4,$5,$6,$7)', [L.newId(12), L.clean(b.lid, 40), L.clean(b.type, 30), n, 'manual', b.geldig_maanden ? new Date(Date.now() + Number(b.geldig_maanden) * 30.5 * 86400000) : null, L.clean(b.notitie, 200) || 'handmatig door ' + (lid.name || lid.email)]);
    await log(lid.id, 'credits', b.lid, null, { type: b.type, n, notitie: b.notitie }); return { ok: true };
  },
  async lidmaatschap_zet(b, lid) {
    const plan = await one("select * from plans where id = $1 and kind = 'subscription'", [L.clean(b.plan, 40)]); if (!plan) throw new Error('Onbekend abonnement');
    const id = L.newId(12); const volgende = new Date(); volgende.setMonth(volgende.getMonth() + 1);
    await q("insert into memberships (id, member_id, plan_id, status, started_at, next_charge_at) values ($1,$2,$3,'active',now(),$4)", [id, L.clean(b.lid, 40), plan.id, volgende]);
    if (!plan.unlimited && plan.credits) await R.boekCredit(L.clean(b.lid, 40), plan.credit_type, plan.credits, 'monthly_reset', id, plan.name);
    await q("update members set status = 'active' where id = $1", [L.clean(b.lid, 40)]);
    await log(lid.id, 'lidmaatschap_zet', id, null, { plan: plan.id, lid: b.lid, notitie: L.clean(b.notitie, 200) }); return { id };
  },
  async lidmaatschap_status(b, lid) {
    const status = ['active', 'paused', 'cancelled'].includes(b.status) ? b.status : null; if (!status) throw new Error('Onbekende status');
    await q('update memberships set status = $1, ends_at = $2 where id = $3', [status, status === 'cancelled' ? (b.eind ? new Date(b.eind) : new Date()) : null, L.clean(b.id, 40)]);
    await log(lid.id, 'lidmaatschap_status', b.id, null, b); return { ok: true };
  },
  /* producten */
  async product_bewaar(b, lid) {
    if (lid.role !== 'admin') throw new Error('Alleen een beheerder');
    const id = b.id ? L.clean(b.id, 40) : L.clean(b.naam, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const oud = await one('select * from plans where id = $1', [id]);
    await q(`insert into plans (id, name, kind, credit_type, price_cents, credits, period, min_months, valid_months, unlimited, description, sort, visible) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      on conflict (id) do update set name=$2, kind=$3, credit_type=$4, price_cents=$5, credits=$6, period=$7, min_months=$8, valid_months=$9, unlimited=$10, description=$11, sort=$12, visible=$13`,
      [id, L.clean(b.naam, 80), ['subscription', 'credits'].includes(b.soort) ? b.soort : 'credits', L.clean(b.credit_type, 30) || 'group', Math.round(Number(String(b.prijs).replace(',', '.')) * 100) || 0, Number(b.credits) || 0, b.soort === 'subscription' ? 'month' : null, Number(b.min_maanden) || 0, b.geldig_maanden ? Number(b.geldig_maanden) : null, Boolean(b.onbeperkt), L.clean(b.omschrijving, 400), Number(b.volgorde) || 0, b.zichtbaar !== false]);
    await log(lid.id, 'product', id, oud, b); return { id };
  },
  async lestype_bewaar(b, lid) {
    if (lid.role !== 'admin') throw new Error('Alleen een beheerder');
    const id = b.id ? L.clean(b.id, 40) : L.clean(b.naam, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await q(`insert into class_types (id, name, duration_min, capacity_default, min_participants, credit_type, guest_price_cents, description, color, visibility, audience, bring, credits_cost) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      on conflict (id) do update set name=$2, duration_min=$3, capacity_default=$4, min_participants=$5, credit_type=$6, guest_price_cents=$7, description=$8, color=$9, visibility=$10, audience=$11, bring=$12, credits_cost=$13`,
      [id, L.clean(b.naam, 80), Number(b.duur) || 45, Number(b.capaciteit) || 8, Number(b.minimum) || 1, L.clean(b.credit_type, 30) || 'group', Math.round(Number(String(b.gastprijs || 12).replace(',', '.')) * 100), L.clean(b.omschrijving, 600), L.clean(b.kleur, 9) || '#ff9900', ['public', 'group', 'private'].includes(b.zichtbaarheid) ? b.zichtbaarheid : 'public', L.clean(b.voor_wie, 600), L.clean(b.meenemen, 400), Math.max(1, Math.min(10, Number(b.credits) || 1))]);
    await log(lid.id, 'lestype', id, null, b); return { id };
  },
  /* groepen */
  async groep_bewaar(b, lid) {
    const id = b.id ? L.clean(b.id, 40) : L.newId(10);
    await q('insert into groups (id, name, trainer_id) values ($1,$2,$3) on conflict (id) do update set name=$2, trainer_id=$3', [id, L.clean(b.naam, 80), b.trainer || null]);
    if (Array.isArray(b.leden)) { await q('delete from group_members where group_id = $1', [id]); for (const m of b.leden.slice(0, 50)) await q('insert into group_members (group_id, member_id) values ($1,$2) on conflict do nothing', [id, L.clean(m, 40)]); }
    await log(lid.id, 'groep', id, null, b); return { id };
  },
  async groep_weg(b, lid) { await q('delete from groups where id = $1', [L.clean(b.id, 40)]); return { ok: true }; },
  /* beschikbaarheid privétrainingen */
  async blok_bewaar(b, lid) {
    const trainer = lid.role === 'admin' ? (b.trainer || lid.id) : lid.id;
    const id = b.id ? L.clean(b.id, 40) : L.newId(10);
    await q('insert into availability (id, trainer_id, weekday, date, start_time, end_time, slot_min, active) values ($1,$2,$3,$4,$5,$6,$7,true) on conflict (id) do update set trainer_id=$2, weekday=$3, date=$4, start_time=$5, end_time=$6, slot_min=$7, active=true',
      [id, trainer, b.datum ? null : Number(b.weekdag) || null, b.datum ? L.clean(b.datum, 10) : null, L.clean(b.van, 5), L.clean(b.tot, 5), Number(b.slot) || 45]);
    return { id };
  },
  async blok_weg(b, lid) { await q('delete from availability where id = $1 and ($2 or trainer_id = $3)', [L.clean(b.id, 40), lid.role === 'admin', lid.id]); return { ok: true }; },
  async afspraak_status(b, lid) {
    const a = await one('select * from appointments where id = $1', [L.clean(b.id, 40)]); if (!a) throw new Error('Niet gevonden');
    const status = ['confirmed', 'done', 'cancelled'].includes(b.status) ? b.status : a.status;
    await q('update appointments set status = $1, cancelled_at = case when $1 = \'cancelled\' then now() else cancelled_at end where id = $2', [status, a.id]);
    if (status === 'cancelled' && a.paid_via === 'credit' && b.terug !== false) await R.boekCredit(a.member_id, a.kind, 1, 'cancel', a.id, 'geannuleerd door de studio');
    return { ok: true };
  },
  /* instellingen */
  async instellingen(b, lid) {
    if (lid.role !== 'admin') throw new Error('Alleen een beheerder');
    const oud = await R.regels();
    const nieuw = { ...oud, annuleren_uren: Math.max(0, Number(b.annuleren_uren ?? oud.annuleren_uren)), wachtlijst_auto: Boolean(b.wachtlijst_auto ?? oud.wachtlijst_auto), proefles_gratis: Boolean(b.proefles_gratis ?? oud.proefles_gratis), gast_mag_boeken: Boolean(b.gast_mag_boeken ?? oud.gast_mag_boeken) };
    await q("insert into site_settings (key, value, updated_at) values ('regels', $1, now()) on conflict (key) do update set value = $1, updated_at = now()", [JSON.stringify(nieuw)]);
    if (b.teksten && typeof b.teksten === 'object') await q("insert into site_settings (key, value, updated_at) values ('teksten', $1, now()) on conflict (key) do update set value = $1, updated_at = now()", [JSON.stringify(b.teksten)]);
    await log(lid.id, 'instellingen', 'regels', oud, nieuw); return { ok: true };
  },
};

module.exports = async (req, res) => {
  const lid = await A.huidigLid(req);
  if (!A.isBeheer(lid)) return L.fout(res, 401, 'Geen toegang');
  if (req.method === 'GET') {
    const qs = L.query(req); const f = LEZEN[qs.wat];
    if (!f) return L.fout(res, 400, 'Onbekende vraag');
    if (lid.role !== 'admin' && ['geld', 'logboek', 'producten'].includes(qs.wat)) return L.fout(res, 403, 'Alleen voor de beheerder');
    const uit = await f(qs, lid);
    return L.send(res, uit && uit.fout ? 404 : 200, uit);
  }
  if (req.method !== 'POST') return L.fout(res, 405, 'Alleen GET of POST');
  const body = await L.readJson(req); const f = SCHRIJVEN[body.actie];
  if (!f) return L.fout(res, 400, 'Onbekende actie');
  try { return L.send(res, 200, await f(body, lid)); } catch (e) { return L.fout(res, 400, e.message); }
};
