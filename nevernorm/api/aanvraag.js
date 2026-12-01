/* Nevernorm: aanvraag voor een gratis websiteconcept, een gesprek of een vraag uit de chat.
   POST /api/aanvraag  { naam, bedrijf, email, telefoon, site, onderwerp, bericht, website }
   (het veld "website" is de honeypot; het echte webadres staat in "site")
   Verstuurt de aanvraag per mail via Resend. Nodig in Vercel (productie):
     RESEND_API_KEY   sleutel van Resend
     AANVRAAG_NAAR    ontvanger, bijvoorbeeld info@nevernorm.nl
     AANVRAAG_VAN     afzender op een bij Resend bevestigd domein (optioneel)
   Zonder die variabelen antwoordt de functie 503 en opent de site het mailprogramma
   van de bezoeker als vangnet. Er wordt niets opgeslagen. */
const LIMIET = new Map();
function teVaak(req) {
  const ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim() || 'onbekend';
  const nu = Date.now();
  const lijst = (LIMIET.get(ip) || []).filter((t) => nu - t < 60 * 60 * 1000);
  lijst.push(nu); LIMIET.set(ip, lijst);
  if (LIMIET.size > 5000) LIMIET.clear();
  return lijst.length > 5;
}
const schoon = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const html = (v) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function stuur(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function lichaam(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let ruw = '';
  for await (const stuk of req) { ruw += stuk; if (ruw.length > 20000) throw new Error('te groot'); }
  return JSON.parse(ruw || '{}');
}

module.exports = async function aanvraag(req, res) {
  if (req.method !== 'POST') return stuur(res, 405, { fout: 'alleen POST' });
  const herkomst = req.headers.origin;
  if (herkomst) { try { if (new URL(herkomst).host !== req.headers.host) return stuur(res, 403, { fout: 'herkomst' }); } catch (e) { return stuur(res, 403, { fout: 'herkomst' }); } }
  if (teVaak(req)) return stuur(res, 429, { fout: 'te vaak' });
  let d;
  try { d = await lichaam(req); } catch (e) { return stuur(res, 400, { fout: 'ongeldig' }); }
  if (schoon(d.website, 100)) return stuur(res, 200, { ok: true });   /* honeypot: doe alsof het gelukt is */
  const v = {
    naam: schoon(d.naam, 120), bedrijf: schoon(d.bedrijf, 160), site: schoon(d.site, 200), email: schoon(d.email, 200), telefoon: schoon(d.telefoon, 40),
    onderwerp: schoon(d.onderwerp, 120), bericht: schoon(d.bericht, 4000),
  };
  if (!v.naam || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return stuur(res, 400, { fout: 'verplichte velden' });

  const sleutel = process.env.RESEND_API_KEY, naar = process.env.AANVRAAG_NAAR;
  if (!sleutel || !naar) return stuur(res, 503, { fout: 'niet ingesteld' });
  const regels = [['Naam', v.naam], ['Bedrijf', v.bedrijf], ['Website', v.site], ['E-mail', v.email], ['Telefoon', v.telefoon], ['Onderwerp', v.onderwerp], ['Bericht', v.bericht]].filter((r) => r[1]);
  const stop = new AbortController(); const t = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: stop.signal,
      headers: { Authorization: 'Bearer ' + sleutel, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.AANVRAAG_VAN || 'Nevernorm website <onboarding@resend.dev>',
        to: [naar], reply_to: v.email,
        subject: (v.onderwerp || 'Aanvraag via de website') + (v.bedrijf ? ' (' + v.bedrijf + ')' : ''),
        text: regels.map((r) => r[0] + ': ' + r[1]).join('\n'),
        html: '<table cellpadding="6">' + regels.map((r) => '<tr><td valign="top"><b>' + r[0] + '</b></td><td>' + html(r[1]).replace(/\n/g, '<br>') + '</td></tr>').join('') + '</table>',
      }),
    });
    if (!r.ok) return stuur(res, 502, { fout: 'versturen mislukt' });
    return stuur(res, 200, { ok: true });
  } catch (e) { return stuur(res, 502, { fout: 'versturen mislukt' }); } finally { clearTimeout(t); }
};
