/* ═══════════════════════════════════════════════════════════════
   Een betaling is binnen: credits bijschrijven, lidmaatschap starten,
   gastboeking bevestigen. Eén keer, ook als webhook en bedankpagina
   tegelijk binnenkomen (tabel `once`).
   ═══════════════════════════════════════════════════════════════ */
const { q, one } = require('./_db');
const L = require('./_lib');
const R = require('./_rooster');
const M = require('./_mollie');

async function eenmalig(key) {
  try { await q('insert into once (key) values ($1)', [key]); return true; } catch (e) { return false; }
}

/* Mollie-status ophalen en verwerken */
async function verwerk(mollieId, base) {
  const p = await M.haalBetaling(mollieId);
  const rij = await one('select * from payments where mollie_id = $1', [mollieId]);
  if (!rij) return null;
  if (p.status === 'paid') await markeerBetaald(rij.id, base, p);
  else if (['failed', 'expired', 'canceled'].includes(p.status) && rij.status === 'open') {
    await q('update payments set status = $1 where id = $2', [p.status, rij.id]);
    await q("update bookings set status = 'cancelled', cancelled_at = now() where payment_id = $1 and status = 'pending_payment'", [rij.id]);
  }
  return p.status;
}

async function markeerBetaald(paymentId, base, mollie) {
  const rij = await one('select * from payments where id = $1', [paymentId]);
  if (!rij) return;
  if (!(await eenmalig('paid:' + paymentId))) return;
  await q("update payments set status = 'paid', paid_at = now() where id = $1", [paymentId]);
  const plan = rij.plan_id ? await one('select * from plans where id = $1', [rij.plan_id]) : null;
  const lid = rij.member_id ? await one('select * from members where id = $1', [rij.member_id]) : null;

  if (rij.kind === 'guest_booking') {
    const b = await one("select * from bookings where payment_id = $1", [paymentId]);
    if (b) {
      const vol = (await one("select c.capacity, (select count(*)::int from bookings x where x.class_id = c.id and x.status in ('booked','attended')) as n from classes c where c.id = $1", [b.class_id]));
      await q('update bookings set status = $1 where id = $2', [vol && vol.n >= vol.capacity ? 'waitlist' : 'booked', b.id]);
      const les = await one('select c.starts_at, t.name from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [b.class_id]);
      if (lid) require('./_mail').boekingBevestigd({ email: lid.email, naam: lid.name, les: les.name, wanneer: `${L.datumTekst(les.starts_at)} om ${L.delen(les.starts_at).tijd}`, link: (base || '') + '/app' }).catch(() => {});
    }
  } else if (plan && lid && plan.kind === 'credits') {
    await q('insert into credit_ledger (id, member_id, credit_type, delta, reason, ref_id, expires_at, note) values ($1,$2,$3,$4,$5,$6,$7,$8)',
      [L.newId(12), lid.id, plan.credit_type, plan.credits, 'purchase', paymentId, plan.valid_months ? new Date(Date.now() + plan.valid_months * 30.5 * 86400000) : null, plan.name]);
    if (lid.status === 'lead' || lid.status === 'trial') await q("update members set status = 'active' where id = $1", [lid.id]);
  } else if (plan && lid && plan.kind === 'subscription') {
    const start = new Date(); const volgende = new Date(start); volgende.setMonth(volgende.getMonth() + 1);
    const id = L.newId(12);
    let subId = null;
    if (mollie && mollie.customerId && M.enabled()) {
      try { subId = await M.maakAbonnement({ customerId: mollie.customerId, cents: plan.price_cents, omschrijving: `Winners Circle: ${plan.name}`, startDatum: volgende.toISOString().slice(0, 10), webhook: base && !/localhost/.test(base) ? base + '/api/mollie-webhook' : undefined, ref: id }); } catch (e) { console.error('abonnement', e.message); }
    }
    await q("insert into memberships (id, member_id, plan_id, status, started_at, next_charge_at, mollie_subscription_id, mandate_id) values ($1,$2,$3,'active',$4,$5,$6,$7)", [id, lid.id, plan.id, start, volgende, subId, mollie && mollie.mandateId || null]);
    if (!plan.unlimited && plan.credits) await R.boekCredit(lid.id, plan.credit_type, plan.credits, 'monthly_reset', id, plan.name);
    await q("update members set status = 'active' where id = $1", [lid.id]);
  }
}

/* Maandelijkse incasso binnen (Mollie-betaling met subscriptionId) */
async function termijnBetaald(p) {
  const ms = await one('select ms.*, p.credits, p.unlimited, p.credit_type, p.name as plan_name from memberships ms join plans p on p.id = ms.plan_id where ms.mollie_subscription_id = $1', [p.subscriptionId]);
  if (!ms) return;
  if (!(await eenmalig('termijn:' + p.id))) return;
  const volgende = new Date(ms.next_charge_at || Date.now()); volgende.setMonth(volgende.getMonth() + 1);
  await q("insert into payments (id, member_id, mollie_id, amount_cents, status, description, plan_id, kind, paid_at) values ($1,$2,$3,$4,$5,$6,$7,'subscription_charge', case when $5 = 'paid' then now() else null end)", [L.newId(12), ms.member_id, p.id, Math.round(Number(p.amount.value) * 100), p.status, ms.plan_name, ms.plan_id]);
  if (p.status === 'paid') {
    await q("update memberships set status = 'active', next_charge_at = $1 where id = $2", [volgende, ms.id]);
    if (!ms.unlimited && ms.credits) {
      /* "x per maand": resterende credits vervallen, nieuwe erbij */
      const s = await R.saldo(ms.member_id); const rest = s[ms.credit_type] || 0;
      if (rest > 0) await R.boekCredit(ms.member_id, ms.credit_type, -rest, 'expire', ms.id, 'nieuwe maand');
      await R.boekCredit(ms.member_id, ms.credit_type, ms.credits, 'monthly_reset', ms.id, ms.plan_name);
    }
  } else if (['failed', 'expired', 'canceled'].includes(p.status)) {
    await q("update memberships set status = 'past_due' where id = $1", [ms.id]);
  }
}

module.exports = { verwerk, markeerBetaald, termijnBetaald, eenmalig };
