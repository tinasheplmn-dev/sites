/* ═══════════════════════════════════════════════════════════════
   Inloggen zonder wachtwoord.

   1. Lid vult e-mail in -> we maken een token (link) én een code van
      6 cijfers, mailen die, en bewaren alleen de hashes (15 min).
   2. Link klikken of code intikken -> sessie (90 dagen) als HttpOnly-
      cookie, ondertekend met SESSION_SECRET. Sessies staan ook in de
      database, zodat "overal uitloggen" werkt.
   Nieuw adres = nieuw lid (status lead). Het adres uit EERSTE_BEHEERDER
   wordt bij de eerste inlog beheerder; lokaal is iedereen die inlogt
   beheerder als er nog geen beheerder bestaat.
   ═══════════════════════════════════════════════════════════════ */
const crypto = require('crypto');
const { q, one } = require('./_db');
const L = require('./_lib');

const COOKIE = 'wc_sessie';
const DUUR_SESSIE = 90 * 24 * 3600;

function geheim(req) {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (L.lokaal(req)) return 'winnerscircle-lokaal';
  throw new Error('SESSION_SECRET ontbreekt');
}
const teken = (id, g) => id + '.' + crypto.createHmac('sha256', g).update(id).digest('base64url').slice(0, 32);

async function maakLoginToken(email) {
  const token = L.newId(32);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await q('delete from login_tokens where expires_at < now() or email = $1', [email]);
  await q('insert into login_tokens (token_hash, email, code_hash, expires_at) values ($1,$2,$3, now() + interval \'15 minutes\')', [L.sha(token), email, L.sha(email + ':' + code)]);
  return { token, code };
}

async function vindOfMaakLid(email, naam) {
  let lid = await one('select * from members where email = $1', [email]);
  if (!lid) {
    const eerste = (process.env.EERSTE_BEHEERDER || '').toLowerCase() === email;
    const geenAdmin = !(await one("select id from members where role = 'admin'"));
    const rol = eerste || (geenAdmin && !process.env.EERSTE_BEHEERDER) ? 'admin' : 'member';
    lid = await one('insert into members (id, email, name, role, status) values ($1,$2,$3,$4,$5) returning *', [L.newId(14), email, naam || '', rol, 'lead']);
  } else if ((process.env.EERSTE_BEHEERDER || '').toLowerCase() === email && lid.role !== 'admin') {
    lid = await one("update members set role = 'admin' where id = $1 returning *", [lid.id]);
  }
  return lid;
}

/* token uit de link, of e-mail + code */
async function verzilver({ token, email, code }) {
  let rij;
  if (token) rij = await one('select * from login_tokens where token_hash = $1 and used_at is null and expires_at > now()', [L.sha(token)]);
  else if (email && code) rij = await one('select * from login_tokens where email = $1 and code_hash = $2 and used_at is null and expires_at > now()', [email, L.sha(email + ':' + String(code).replace(/\D/g, ''))]);
  if (!rij) return null;
  await q('update login_tokens set used_at = now() where token_hash = $1', [rij.token_hash]);
  return vindOfMaakLid(rij.email);
}

async function startSessie(req, res, lid) {
  const id = L.newId(24);
  await q('insert into sessions (id, member_id, expires_at, user_agent) values ($1,$2, now() + interval \'90 days\', $3)', [id, lid.id, L.clean(req.headers['user-agent'], 120)]);
  await q('update members set last_login_at = now() where id = $1', [lid.id]);
  L.setCookie(res, COOKIE, teken(id, geheim(req)), { maxAge: DUUR_SESSIE, secure: !L.lokaal(req) });
}

async function huidigLid(req) {
  const c = L.cookies(req)[COOKIE]; if (!c) return null;
  const [id, sig] = c.split('.'); if (!id || !sig) return null;
  if (!L.gelijk(teken(id, geheim(req)), c)) return null;
  const rij = await one('select m.* from sessions s join members m on m.id = s.member_id where s.id = $1 and s.expires_at > now()', [id]);
  return rij || null;
}

async function uitloggen(req, res, overal) {
  const c = L.cookies(req)[COOKIE];
  if (c) {
    const id = c.split('.')[0];
    if (overal) await q('delete from sessions where member_id = (select member_id from sessions where id = $1)', [id]);
    else await q('delete from sessions where id = $1', [id]);
  }
  L.setCookie(res, COOKIE, '', { maxAge: 0, secure: !L.lokaal(req) });
}

const isBeheer = lid => lid && (lid.role === 'admin' || lid.role === 'trainer');
const isAdmin = lid => lid && lid.role === 'admin';

/* Nooit het hele lid teruggeven aan de browser */
const publiek = lid => lid && { id: lid.id, email: lid.email, name: lid.name, phone: lid.phone, role: lid.role, status: lid.status };

module.exports = { maakLoginToken, verzilver, vindOfMaakLid, startSessie, huidigLid, uitloggen, isBeheer, isAdmin, publiek };
