/* /api/mij — alles van het ingelogde lid
   GET                                   -> overzicht: lid, saldo, lidmaatschap, komende afspraken, betalingen
   GET ?blokken=YYYY-MM-DD&trainer=id    -> vrije/bezette privéblokken per trainer voor die week (zonder namen)
   POST {actie:'profiel', naam, telefoon}
   POST {actie:'afspraak', trainer, start, soort: personal|duo}   -> privétraining boeken op een vrij blok
   POST {actie:'afspraak_af', id}
   POST {actie:'opzeggen', lidmaatschap} */
const L = require('./_lib');
const A = require('./_auth');
const R = require('./_rooster');
const { q, one } = require('./_db');

async function overzicht(lid) {
  const [saldo, lidmaatschappen, lessen, afspraken, betalingen, groepen] = await Promise.all([
    R.saldo(lid.id),
    q(`select ms.*, p.name as plan_name, p.unlimited, p.price_cents, p.period from memberships ms join plans p on p.id = ms.plan_id where ms.member_id = $1 and ms.status in ('active','paused','past_due','pending') order by ms.started_at desc`, [lid.id]),
    q(`select b.id as boeking, b.status, b.paid_via, c.id as les, c.starts_at, c.ends_at, t.name, t.color from bookings b join classes c on c.id = b.class_id join class_types t on t.id = c.class_type_id where b.member_id = $1 and b.status in ('booked','waitlist') and c.starts_at > now() - interval '2 hours' order by c.starts_at`, [lid.id]),
    q(`select a.*, m.name as trainer_name from appointments a join members m on m.id = a.trainer_id where a.member_id = $1 and a.status in ('requested','confirmed') and a.starts_at > now() - interval '2 hours' order by a.starts_at`, [lid.id]),
    q(`select id, amount_cents, status, description, created_at, paid_at from payments where member_id = $1 order by created_at desc limit 20`, [lid.id]),
    q(`select g.id, g.name from groups g join group_members gm on gm.group_id = g.id where gm.member_id = $1`, [lid.id]),
  ]);
  const ledger = await q('select credit_type, delta, reason, note, created_at, expires_at from credit_ledger where member_id = $1 order by created_at desc limit 30', [lid.id]);
  return {
    lid: A.publiek(lid), saldo, onbeperkt: await R.onbeperkt(lid.id), lidmaatschappen, groepen,
    agenda: [
      ...lessen.map(x => ({ soort: 'les', id: x.boeking, les: x.les, naam: x.name, kleur: x.color, start: x.starts_at, eind: x.ends_at, status: x.status, tijd: L.delen(x.starts_at).tijd, dag: L.relatief(x.starts_at), datum: L.isoDag(x.starts_at) })),
      ...afspraken.map(a => ({ soort: 'afspraak', id: a.id, naam: (a.kind === 'duo' ? 'Duo training' : 'Personal training') + ' met ' + a.trainer_name, kleur: '#7a2bff', start: a.starts_at, eind: a.ends_at, status: a.status, tijd: L.delen(a.starts_at).tijd, dag: L.relatief(a.starts_at), datum: L.isoDag(a.starts_at) })),
    ].sort((a, b) => new Date(a.start) - new Date(b.start)),
    betalingen, ledger, regels: await R.regels(),
  };
}

/* Blokken van een trainer in een week: beschikbaarheid in stukken van slot_min, met 'vrij' of 'bezet'. */
async function blokken(trainerId, maandag, lid) {
  const trainer = await one("select id, name from members where id = $1 and role in ('trainer','admin')", [trainerId]);
  if (!trainer) return null;
  const av = await q('select * from availability where trainer_id = $1 and active', [trainerId]);
  const van = L.lokaalNaarDate(maandag, '00:00'), tot = L.lokaalNaarDate(L.dagPlus(maandag, 7), '00:00');
  const bezet = await q(`select starts_at, ends_at, member_id, kind from appointments where trainer_id = $1 and status in ('requested','confirmed') and starts_at >= $2 and starts_at < $3`, [trainerId, van, tot]);
  const lessen = await q(`select starts_at, ends_at from classes where trainer_id = $1 and status = 'scheduled' and starts_at >= $2 and starts_at < $3`, [trainerId, van, tot]);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const datum = L.dagPlus(maandag, i); const wd = L.weekdag(datum);
    for (const a of av.filter(x => (x.date && String(x.date).slice(0, 10) === datum) || (!x.date && x.weekday === wd))) {
      let t = L.lokaalNaarDate(datum, a.start_time); const eind = L.lokaalNaarDate(datum, a.end_time);
      while (t.getTime() + a.slot_min * 60000 <= eind.getTime()) {
        const e = new Date(t.getTime() + a.slot_min * 60000);
        const botst = x => new Date(x.starts_at) < e && new Date(x.ends_at) > t;
        const afspraak = bezet.find(botst);
        out.push({ start: t, eind: e, datum, tijd: L.delen(t).tijd, eindtijd: L.delen(e).tijd,
          status: t < new Date() ? 'voorbij' : afspraak ? (lid && afspraak.member_id === lid.id ? 'mijn' : 'bezet') : lessen.some(botst) ? 'bezet' : 'vrij' });
        t = e;
      }
    }
  }
  return { trainer, blokken: out.sort((a, b) => a.start - b.start) };
}

module.exports = async (req, res) => {
  const lid = await A.huidigLid(req);
  const qs = L.query(req);
  if (req.method === 'GET' && qs.trainers) {
    return L.send(res, 200, { trainers: await q("select id, name from members where role in ('trainer','admin') and exists (select 1 from availability a where a.trainer_id = members.id and a.active) order by name") });
  }
  if (req.method === 'GET' && qs.blokken) {
    const maandag = L.maandagVan(/^\d{4}-\d{2}-\d{2}$/.test(qs.blokken) ? qs.blokken : L.isoDag(Date.now()));
    const b = await blokken(L.clean(qs.trainer, 40), maandag, lid);
    if (!b) return L.fout(res, 404, 'Trainer niet gevonden');
    return L.send(res, 200, { week: maandag, ...b });
  }
  if (!lid) return L.fout(res, 401, 'Log eerst in.');
  if (req.method === 'GET') return L.send(res, 200, await overzicht(lid));
  if (req.method !== 'POST') return L.fout(res, 405, 'Alleen GET of POST');
  const body = await L.readJson(req);

  if (body.actie === 'profiel') {
    const naam = L.clean(body.naam, 80), tel = L.clean(body.telefoon, 30);
    await q('update members set name = $1, phone = $2 where id = $3', [naam, tel, lid.id]);
    return L.send(res, 200, { ok: true });
  }
  if (body.actie === 'afspraak') {
    const soort = body.soort === 'duo' ? 'duo' : 'personal';
    const start = new Date(body.start); if (isNaN(start) || start < new Date()) return L.fout(res, 400, 'Kies een moment in de toekomst.');
    const trainerId = L.clean(body.trainer, 40);
    const maandag = L.maandagVan(L.isoDag(start));
    const b = await blokken(trainerId, maandag, lid); if (!b) return L.fout(res, 404, 'Trainer niet gevonden');
    const blok = b.blokken.find(x => x.start.getTime() === start.getTime());
    if (!blok || blok.status !== 'vrij') return L.fout(res, 400, 'Dit blok is niet (meer) vrij.');
    const saldo = await R.saldo(lid.id);
    if ((saldo[soort] || 0) < 1) return L.send(res, 400, { fout: `Je hebt geen ${soort === 'duo' ? 'duo' : 'personal training'}-credit. Koop er een in de shop.`, geen_credits: true, credit_type: soort });
    const id = L.newId(12);
    await q("insert into appointments (id, member_id, trainer_id, starts_at, ends_at, kind, participants, status, paid_via) values ($1,$2,$3,$4,$5,$6,$7,'confirmed','credit')", [id, lid.id, trainerId, blok.start, blok.eind, soort, soort === 'duo' ? 2 : 1]);
    await R.boekCredit(lid.id, soort, -1, 'booking', id, `${soort} met ${b.trainer.name}`);
    require('./_mail').melding(`Nieuwe ${soort === 'duo' ? 'duo' : 'personal'} training: ${lid.name || lid.email}`, [`${L.datumTekst(blok.start)} ${blok.tijd}–${blok.eindtijd} met ${b.trainer.name}`]).catch(() => {});
    return L.send(res, 200, { ok: true, id });
  }
  if (body.actie === 'afspraak_af') {
    const a = await one('select * from appointments where id = $1 and member_id = $2 and status in (\'requested\',\'confirmed\')', [L.clean(body.id, 40), lid.id]);
    if (!a) return L.fout(res, 404, 'Afspraak niet gevonden.');
    const r = await R.regels(); const opTijd = new Date(a.starts_at) - Date.now() > r.annuleren_uren * 3600000;
    await q("update appointments set status = 'cancelled', cancelled_at = now() where id = $1", [a.id]);
    if (opTijd && a.paid_via === 'credit') await R.boekCredit(lid.id, a.kind, 1, 'cancel', a.id, 'op tijd afgemeld');
    return L.send(res, 200, { ok: true, teruggegeven: opTijd && a.paid_via === 'credit' });
  }
  if (body.actie === 'opzeggen') {
    const ms = await one("select ms.*, p.min_months from memberships ms join plans p on p.id = ms.plan_id where ms.id = $1 and ms.member_id = $2 and ms.status = 'active'", [L.clean(body.lidmaatschap, 40), lid.id]);
    if (!ms) return L.fout(res, 404, 'Lidmaatschap niet gevonden.');
    /* opzegtermijn 1 maand: loopt tot het einde van de volgende periode, en niet eerder dan de minimale looptijd */
    const eind = new Date(Math.max(new Date(ms.next_charge_at || Date.now()).getTime() + 30 * 86400000, new Date(ms.started_at).getTime() + ms.min_months * 30 * 86400000));
    await q("update memberships set status = 'cancelled', ends_at = $1 where id = $2", [eind, ms.id]);
    if (ms.mollie_subscription_id && lid.mollie_customer_id) { try { await require('./_mollie').stopAbonnement(lid.mollie_customer_id, ms.mollie_subscription_id); } catch (e) { console.error(e.message); } }
    await q("insert into audit_log (id, actor_id, action, subject, after) values ($1,$2,'opzeggen',$3,$4)", [L.newId(12), lid.id, ms.id, JSON.stringify({ ends_at: eind })]);
    return L.send(res, 200, { ok: true, eind });
  }
  return L.fout(res, 400, 'Onbekende actie');
};
