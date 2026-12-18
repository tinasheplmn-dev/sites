/* /api/shop
   GET                      -> producten (zichtbaar)
   GET ?status=<payment id> -> status van een betaling (bedankpagina)
   GET ?bevestig=id&test=1  -> alleen lokaal zonder Mollie: betaling als voldaan afhandelen
   POST {plan, email?, naam?} -> betaling aanmaken; ingelogd lid, of gast met e-mail (wordt lead) */
const L = require('./_lib');
const A = require('./_auth');
const M = require('./_mollie');
const P = require('./_payments');
const { q, one } = require('./_db');

module.exports = async (req, res) => {
  const qs = L.query(req);
  const lid = await A.huidigLid(req);
  if (req.method === 'GET' && qs.status) {
    const p = await one('select id, status, amount_cents, description, plan_id, kind from payments where id = $1', [L.clean(qs.status, 40)]);
    if (!p) return L.fout(res, 404, 'Betaling niet gevonden');
    if (p.status === 'open' && M.enabled()) { const m = await one('select mollie_id from payments where id = $1', [p.id]); if (m.mollie_id) await P.verwerk(m.mollie_id, L.siteUrl(req)); }
    return L.send(res, 200, await one('select id, status, amount_cents, description, plan_id, kind from payments where id = $1', [p.id]));
  }
  if (req.method === 'GET' && qs.bevestig) {
    if (!L.lokaal(req) || M.enabled()) return L.fout(res, 403, 'Alleen lokaal in testmodus');
    await P.markeerBetaald(L.clean(qs.bevestig, 40), L.siteUrl(req));
    res.writeHead(302, { Location: '/app/bedankt?ref=' + encodeURIComponent(qs.bevestig) }); return res.end();
  }
  if (req.method === 'GET') {
    const plans = await q('select id, name, kind, credit_type, price_cents, credits, period, min_months, valid_months, unlimited, description from plans where visible order by sort');
    return L.send(res, 200, { producten: plans, mollie: M.enabled(), test: M.testModus() });
  }
  if (req.method !== 'POST') return L.fout(res, 405, 'Alleen GET of POST');
  const body = await L.readJson(req);
  const plan = await one('select * from plans where id = $1 and visible', [L.clean(body.plan, 40)]);
  if (!plan) return L.fout(res, 400, 'Onbekend product');
  let koper = lid;
  if (!koper) {
    const email = L.clean(body.email, 120).toLowerCase();
    if (!L.isEmail(email)) return L.fout(res, 400, 'Vul je e-mailadres in; daarmee log je straks in.');
    koper = await A.vindOfMaakLid(email, L.clean(body.naam, 80));
  }
  if (L.teVaak('shop:' + L.clientIp(req), 20, 3600000)) return L.fout(res, 429, 'Even rustig aan.');
  const pid = L.newId(12);
  const abonnement = plan.kind === 'subscription';
  await q("insert into payments (id, member_id, amount_cents, status, description, plan_id, kind) values ($1,$2,$3,'open',$4,$5,$6)", [pid, koper.id, plan.price_cents, plan.name, plan.id, abonnement ? 'subscription_first' : 'purchase']);
  if (!M.enabled()) {
    if (!L.lokaal(req)) return L.fout(res, 500, 'Betalen is nog niet ingesteld (MOLLIE_API_KEY ontbreekt).');
    return L.send(res, 200, { ok: true, betalen: `/api/shop?bevestig=${pid}&test=1`, test: true });
  }
  let customerId = koper.mollie_customer_id;
  if (abonnement && !customerId) { customerId = await M.maakKlant({ name: koper.name, email: koper.email }); await q('update members set mollie_customer_id = $1 where id = $2', [customerId, koper.id]); }
  const p = await M.maakBetaling({ base: L.siteUrl(req), cents: plan.price_cents, omschrijving: `Winners Circle: ${plan.name}`, ref: pid, terug: '/app/bedankt', customerId: abonnement ? customerId : undefined, first: abonnement });
  await q('update payments set mollie_id = $1 where id = $2', [p.id, pid]);
  return L.send(res, 200, { ok: true, betalen: p.url });
};
