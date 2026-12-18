/* ═══════════════════════════════════════════════════════════════
   Betalen via Mollie (geen dependencies).
   - Losse betaling (iDEAL enz.): strippenkaart, credits, gastles.
   - Abonnement: klant aanmaken, eerste betaling met sequenceType
     'first' (dat geeft het incassomandaat), daarna via de webhook een
     subscription per maand.
   Zonder MOLLIE_API_KEY: testmodus, de betaling geldt meteen als
   voldaan (alleen lokaal toegestaan).
   ═══════════════════════════════════════════════════════════════ */
const API = 'https://api.mollie.com/v2';
const key = () => process.env.MOLLIE_API_KEY || '';
const enabled = () => Boolean(key());
const testModus = () => key().startsWith('test_');
const euro = c => (c / 100).toFixed(2);

async function call(pad, { method = 'GET', body } = {}) {
  const r = await fetch(API + pad, { method, headers: { Authorization: 'Bearer ' + key(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('mollie ' + r.status + ': ' + (data.detail || data.title || 'onbekende fout'));
  return data;
}
const trim = m => Object.fromEntries(Object.entries(m || {}).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v).slice(0, 180)]));

async function maakBetaling({ base, cents, omschrijving, ref, terug, customerId, first }) {
  const lokaal = /^https?:\/\/(localhost|127\.|\[::1\])/.test(base);
  const p = await call('/payments', { method: 'POST', body: {
    amount: { currency: 'EUR', value: euro(cents) },
    description: String(omschrijving).slice(0, 255),
    redirectUrl: `${base}${terug}${terug.includes('?') ? '&' : '?'}ref=${ref}`,
    ...(lokaal ? {} : { webhookUrl: `${base}/api/mollie-webhook` }),
    locale: 'nl_NL',
    ...(customerId ? { customerId } : {}),
    ...(first ? { sequenceType: 'first' } : {}),
    metadata: trim({ ref }),
  } });
  const url = p._links && p._links.checkout && p._links.checkout.href;
  if (!url) throw new Error('mollie: geen betaallink');
  return { id: p.id, url };
}
async function maakKlant({ name, email }) { return (await call('/customers', { method: 'POST', body: { name: name || email, email } })).id; }
async function haalBetaling(id) { return call('/payments/' + encodeURIComponent(id)); }
async function maakAbonnement({ customerId, cents, omschrijving, startDatum, webhook, ref }) {
  const s = await call(`/customers/${encodeURIComponent(customerId)}/subscriptions`, { method: 'POST', body: {
    amount: { currency: 'EUR', value: euro(cents) }, interval: '1 month', startDate: startDatum, description: String(omschrijving).slice(0, 255),
    ...(webhook ? { webhookUrl: webhook } : {}), metadata: trim({ ref }),
  } });
  return s.id;
}
async function stopAbonnement(customerId, subId) { return call(`/customers/${encodeURIComponent(customerId)}/subscriptions/${encodeURIComponent(subId)}`, { method: 'DELETE' }); }

module.exports = { enabled, testModus, maakBetaling, maakKlant, haalBetaling, maakAbonnement, stopAbonnement };
