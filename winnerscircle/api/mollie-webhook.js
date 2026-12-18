/* Mollie stuurt alleen een id; wij halen de status zelf op (dus niets te vervalsen).
   Altijd 200 teruggeven, anders blijft Mollie het proberen. */
const L = require('./_lib');
const M = require('./_mollie');
const P = require('./_payments');

module.exports = async (req, res) => {
  try {
    const raw = await new Promise(r => { let d = ''; req.on('data', c => { d += c; }); req.on('end', () => r(d)); });
    const id = (req.body && req.body.id) || new URLSearchParams(raw).get('id') || (() => { try { return JSON.parse(raw).id; } catch (e) { return null; } })();
    if (id && M.enabled()) {
      const p = await M.haalBetaling(id);
      if (p.subscriptionId) await P.termijnBetaald(p);
      else await P.verwerk(id, L.siteUrl(req));
    }
  } catch (e) { console.error('webhook', e.message); }
  res.statusCode = 200; res.end('ok');
};
