/* /api/auth
   POST {actie:'link', email, naam?}      -> mail met link + code (lokaal: link in antwoord)
   POST {actie:'code', email, code}       -> sessie
   GET  ?token=...                        -> sessie en door naar /app
   GET  ?ik=1                             -> wie ben ik
   POST {actie:'uit', overal?}            -> uitloggen */
const L = require('./_lib');
const A = require('./_auth');
const mail = require('./_mail');

module.exports = async (req, res) => {
  const qs = L.query(req);
  if (req.method === 'GET' && qs.token) {
    const lid = await A.verzilver({ token: String(qs.token) });
    if (!lid) { res.writeHead(302, { Location: '/app/inloggen?fout=verlopen' }); return res.end(); }
    await A.startSessie(req, res, lid);
    res.writeHead(302, { Location: A.isBeheer(lid) && qs.naar === 'beheer' ? '/app/beheer' : '/app' }); return res.end();
  }
  if (req.method === 'GET') {
    const lid = await A.huidigLid(req);
    return L.send(res, 200, { lid: A.publiek(lid), beheer: A.isBeheer(lid) });
  }
  if (req.method !== 'POST') return L.fout(res, 405, 'Alleen POST');
  const body = await L.readJson(req);
  const ip = L.clientIp(req);

  if (body.actie === 'link') {
    const email = L.clean(body.email, 120).toLowerCase();
    if (!L.isEmail(email)) return L.fout(res, 400, 'Vul een geldig e-mailadres in.');
    if (L.teVaak('link:' + ip, 10, 15 * 60000) || L.teVaak('link:' + email, 5, 15 * 60000)) return L.fout(res, 429, 'Even wachten; je hebt net al een link gekregen.');
    const { token, code } = await A.maakLoginToken(email);
    const link = `${L.siteUrl(req)}/api/auth?token=${token}${body.naar === 'beheer' ? '&naar=beheer' : ''}`;
    const verstuurd = await mail.inloglink(email, link, code);
    if (!verstuurd && !L.lokaal(req) && mail.enabled()) return L.fout(res, 500, 'De mail kon niet verstuurd worden. Probeer het zo nog eens.');
    console.log(`[inloggen] ${email}: ${link}  code ${code}`);
    return L.send(res, 200, { ok: true, ...(L.lokaal(req) && !mail.enabled() ? { lokaal: true, link, code } : {}) });
  }
  if (body.actie === 'code') {
    const email = L.clean(body.email, 120).toLowerCase();
    if (L.teVaak('code:' + ip, 15, 15 * 60000)) return L.fout(res, 429, 'Te veel pogingen. Vraag een nieuwe code aan.');
    const lid = await A.verzilver({ email, code: L.clean(body.code, 10) });
    if (!lid) return L.fout(res, 400, 'Die code klopt niet of is verlopen.');
    await A.startSessie(req, res, lid);
    return L.send(res, 200, { ok: true, lid: A.publiek(lid), beheer: A.isBeheer(lid) });
  }
  if (body.actie === 'uit') { await A.uitloggen(req, res, Boolean(body.overal)); return L.send(res, 200, { ok: true }); }
  return L.fout(res, 400, 'Onbekende actie');
};
