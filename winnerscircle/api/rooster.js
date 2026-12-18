/* /api/rooster  — het openbare rooster, ook zonder inlog
   GET  ?week=YYYY-MM-DD (maandag; standaard deze week)  -> lessen met bezetting
   GET  ?volgende=3                                      -> de eerstvolgende lessen
   POST {actie:'boek', les}                              -> lid schrijft zich in
   POST {actie:'af', boeking}                            -> lid meldt zich af
   POST {actie:'gast', les, naam, email, telefoon}       -> gast: proefles (gratis) of losse les (betalen) */
const L = require('./_lib');
const A = require('./_auth');
const R = require('./_rooster');
const { q, one } = require('./_db');
const mail = require('./_mail');

module.exports = async (req, res) => {
  const lid = await A.huidigLid(req);
  if (req.method === 'GET') {
    const qs = L.query(req);
    await R.vulRooster(4);
    if (qs.volgende) {
      const alles = await R.lessen({ van: new Date(), tot: new Date(Date.now() + 21 * 86400000), lid });
      return L.send(res, 200, { lessen: alles.filter(l => l.status === 'scheduled' && l.zichtbaarheid === 'public').slice(0, Math.min(10, Number(qs.volgende) || 3)) });
    }
    const maandag = /^\d{4}-\d{2}-\d{2}$/.test(qs.week || '') ? L.maandagVan(qs.week) : L.maandagVan(L.isoDag(Date.now()));
    const van = L.lokaalNaarDate(maandag, '00:00'); const tot = L.lokaalNaarDate(L.dagPlus(maandag, 7), '00:00');
    const lessen = await R.lessen({ van, tot, lid });
    return L.send(res, 200, { week: maandag, vandaag: L.isoDag(Date.now()), lessen, ingelogd: Boolean(lid), regels: await R.regels() });
  }
  if (req.method !== 'POST') return L.fout(res, 405, 'Alleen GET of POST');
  const body = await L.readJson(req);

  if (body.actie === 'boek') {
    if (!lid) return L.fout(res, 401, 'Log eerst in.');
    const r = await R.boek(lid, L.clean(body.les, 40));
    if (r.fout) return L.send(res, 400, r);
    const les = await one('select c.starts_at, t.name from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [L.clean(body.les, 40)]);
    if (!r.al && r.status === 'booked') mail.boekingBevestigd({ email: lid.email, naam: lid.name, les: les.name, wanneer: `${L.datumTekst(les.starts_at)} om ${L.delen(les.starts_at).tijd}`, link: L.siteUrl(req) + '/app' }).catch(() => {});
    return L.send(res, 200, r);
  }
  if (body.actie === 'af') {
    if (!lid) return L.fout(res, 401, 'Log eerst in.');
    const r = await R.meldAf(lid, L.clean(body.boeking, 40));
    return L.send(res, r.fout ? 400 : 200, r);
  }
  if (body.actie === 'gast') {
    const regels = await R.regels();
    if (!regels.gast_mag_boeken) return L.fout(res, 403, 'Inschrijven als gast staat uit. Log in of plan een proefles.');
    if (L.teVaak('gast:' + L.clientIp(req), 8, 3600000)) return L.fout(res, 429, 'Even rustig aan.');
    const naam = L.clean(body.naam, 80), email = L.clean(body.email, 120).toLowerCase(), tel = L.clean(body.telefoon, 30);
    if (naam.length < 2 || !L.isEmail(email) || !L.isPhone(tel)) return L.fout(res, 400, 'Vul je naam, e-mail en telefoonnummer in.');
    const les = await one('select c.*, t.name, t.credit_type, t.guest_price_cents from classes c join class_types t on t.id = c.class_type_id where c.id = $1', [L.clean(body.les, 40)]);
    if (!les || les.status !== 'scheduled' || les.visibility !== 'public') return L.fout(res, 400, 'Deze les is niet beschikbaar.');
    if (new Date(les.starts_at).getTime() < Date.now()) return L.fout(res, 400, 'Deze les is al begonnen.');
    /* een gast wordt meteen een lid met status lead; zo kan hij later inloggen en ziet Sjoerd hem bij de klanten */
    const gast = await A.vindOfMaakLid(email, naam);
    if (tel && !gast.phone) await q('update members set phone = $1, name = coalesce(nullif(name,\'\'), $2) where id = $3', [tel, naam, gast.id]);
    const r = await R.boek(gast, les.id);
    if (r.geen_credits) {
      /* geen proefles meer over: betalen voor een losse les */
      const M = require('./_mollie');
      const pid = L.newId(12);
      await q("insert into payments (id, member_id, guest_email, amount_cents, status, description, plan_id, kind) values ($1,$2,$3,$4,'open',$5,$6,'guest_booking')", [pid, gast.id, email, les.guest_price_cents, `Losse groepsles ${les.name}`, 'losse-groepsles']);
      await q("insert into bookings (id, class_id, member_id, status, paid_via, payment_id) values ($1,$2,$3,'pending_payment','ideal',$4)", [L.newId(12), les.id, gast.id, pid]);
      if (!M.enabled()) {
        if (!L.lokaal(req)) return L.fout(res, 500, 'Betalen is nog niet ingesteld.');
        return L.send(res, 200, { ok: true, betalen: `/api/shop?bevestig=${pid}&test=1`, bedrag: les.guest_price_cents });
      }
      const p = await M.maakBetaling({ base: L.siteUrl(req), cents: les.guest_price_cents, omschrijving: `Winners Circle: ${les.name}`, ref: pid, terug: '/app/bedankt' });
      await q('update payments set mollie_id = $1 where id = $2', [p.id, pid]);
      return L.send(res, 200, { ok: true, betalen: p.url, bedrag: les.guest_price_cents });
    }
    if (r.fout) return L.send(res, 400, r);
    mail.boekingBevestigd({ email, naam, les: les.name, wanneer: `${L.datumTekst(les.starts_at)} om ${L.delen(les.starts_at).tijd}`, link: L.siteUrl(req) + '/app' }).catch(() => {});
    mail.melding(`Nieuwe ${r.via === 'trial' ? 'proefles' : 'gastinschrijving'}: ${naam}`, [`${les.name}, ${L.datumTekst(les.starts_at)} ${L.delen(les.starts_at).tijd}`, `${email} · ${tel}`]).catch(() => {});
    return L.send(res, 200, { ...r, proefles: r.via === 'trial' });
  }
  return L.fout(res, 400, 'Onbekende actie');
};
