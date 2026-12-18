/* ═══════════════════════════════════════════════════════════════
   Gedeelde hulpjes voor alle API-functies (bestanden met _ publiceert
   Vercel niet als endpoint).
   ═══════════════════════════════════════════════════════════════ */
const crypto = require('crypto');

/* ── HTTP ── */
function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
const fout = (res, status, melding, extra) => send(res, status, { fout: melding, ...(extra || {}) });

function readRaw(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 5e5) reject(new Error('te groot')); });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(await readRaw(req)); } catch (e) { return {}; }
}
function query(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  const u = new URL(req.url, 'http://x');
  return Object.fromEntries(u.searchParams.entries());
}
function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  const proto = req.headers['x-forwarded-proto'] || (/^(localhost|127\.|\[::1\])/.test(host) ? 'http' : 'https');
  return `${proto}://${host}`;
}
const lokaal = req => /^(localhost|127\.|\[::1\])/.test(req.headers.host || '');
const clientIp = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

function cookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
function setCookie(res, naam, waarde, { maxAge, secure } = {}) {
  const delen = [`${naam}=${encodeURIComponent(waarde)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (secure) delen.push('Secure');
  if (maxAge !== undefined) delen.push(`Max-Age=${maxAge}`);
  const bestaand = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', [].concat(bestaand || [], delen.join('; ')));
}

/* ── invoer ── */
const clean = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isPhone = v => String(v).replace(/\D/g, '').length >= 10;
const newId = (n = 12) => crypto.randomBytes(n).toString('base64url').slice(0, n);
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const gelijk = (a, b) => { try { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); } catch (e) { return false; } };

/* ── geld ── */
const euro = c => '€ ' + (Number(c || 0) / 100).toFixed(2).replace('.', ',').replace(/,00$/, ',-');

/* ── tijd (Europe/Amsterdam) ── */
const TZ = 'Europe/Amsterdam';
const DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const DAGEN_KORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

/* onderdelen van een tijdstip in Amsterdamse tijd */
function delen(d) {
  const f = new Intl.DateTimeFormat('nl-NL', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' });
  const o = {}; f.formatToParts(new Date(d)).forEach(p => { o[p.type] = p.value; });
  return { jaar: +o.year, maand: +o.month, dag: +o.day, uur: +o.hour % 24, minuut: +o.minute, datum: `${o.year}-${o.month}-${o.day}`, tijd: `${String(+o.hour % 24).padStart(2, '0')}:${o.minute}` };
}
/* 'YYYY-MM-DD' + 'HH:MM' in Amsterdam -> Date (houdt rekening met zomertijd) */
function lokaalNaarDate(datum, tijd) {
  const [j, m, d] = datum.split('-').map(Number); const [u, mi] = tijd.split(':').map(Number);
  const doel = Date.UTC(j, m - 1, d, u, mi);
  let gok = doel;
  for (let i = 0; i < 3; i++) {
    const p = delen(gok);
    const verschil = Date.UTC(p.jaar, p.maand - 1, p.dag, p.uur, p.minuut) - doel;
    if (!verschil) break; gok -= verschil;
  }
  return new Date(gok);
}
const isoDag = d => delen(d).datum;
function dagPlus(datum, n) { const [j, m, d] = datum.split('-').map(Number); const x = new Date(Date.UTC(j, m - 1, d + n)); return x.toISOString().slice(0, 10); }
function weekdag(datum) { const [j, m, d] = datum.split('-').map(Number); const w = new Date(Date.UTC(j, m - 1, d)).getUTCDay(); return w === 0 ? 7 : w; } // 1 = ma
function maandagVan(datum) { return dagPlus(datum, 1 - weekdag(datum)); }
function datumTekst(d, metJaar) { const p = delen(d); return `${DAGEN[weekdag(p.datum) % 7]} ${p.dag} ${MAANDEN[p.maand - 1]}${metJaar ? ' ' + p.jaar : ''}`; }
function relatief(d) {
  const vandaag = isoDag(Date.now()); const p = delen(d);
  if (p.datum === vandaag) return 'Vandaag';
  if (p.datum === dagPlus(vandaag, 1)) return 'Morgen';
  return `${DAGEN[weekdag(p.datum) % 7]} ${p.dag} ${MAANDEN[p.maand - 1].slice(0, 3)}`;
}

/* ── eenvoudige limiet per IP (per proces; op Vercel per instantie, genoeg tegen gehamer) ── */
const tellers = new Map();
function teVaak(sleutel, max, perMs) {
  const nu = Date.now(); const t = tellers.get(sleutel) || { n: 0, tot: nu + perMs };
  if (t.tot < nu) { t.n = 0; t.tot = nu + perMs; }
  t.n++; tellers.set(sleutel, t);
  if (tellers.size > 5000) tellers.clear();
  return t.n > max;
}

module.exports = {
  send, fout, readJson, query, siteUrl, lokaal, clientIp, cookies, setCookie,
  clean, isEmail, isPhone, newId, sha, gelijk, euro,
  TZ, DAGEN, DAGEN_KORT, MAANDEN, delen, lokaalNaarDate, isoDag, dagPlus, weekdag, maandagVan, datumTekst, relatief,
  teVaak,
};
