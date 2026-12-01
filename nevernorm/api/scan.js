'use strict';
/* De Nevernorm-websitescan. Een serverless functie (Vercel) of lokaal via server.js.
   De Google-sleutel blijft op de server (GOOGLE_PLACES_KEY: Places API (New) en
   PageSpeed Insights API moeten aanstaan).

   GET /api/scan?actie=suggest&q=...            bedrijven terwijl je typt (Google)
   GET /api/scan?actie=profiel&id=PLACE_ID      naam, adres, Google-score, of er een site is
   GET /api/scan?actie=inhoud&id=.. | &url=..   leest de homepage: vindbaarheid, conversie, techniek
   GET /api/scan?actie=meting&id=.. | &url=..   meet snelheid en gebruik op mobiel (PageSpeed)

   Veiligheid: een opgegeven adres wordt alleen gelezen als het een openbaar
   webadres is (geen interne of lokale adressen, ook niet na een doorverwijzing).
   Per bezoeker geldt een limiet. Er wordt niets opgeslagen. */

const dns = require('dns').promises;
const net = require('net');

const BASIS = 'https://places.googleapis.com/v1';
const KEY = () => process.env.GOOGLE_PLACES_KEY || '';
const AGENT = 'Nevernorm-Websitescan/1.0 (+https://nevernorm.nl/scan.html)';
const koppen = (mask) => ({ 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY(), 'X-Goog-FieldMask': mask });

async function json(url, opties = {}, ms = 8000) {
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), ms);
  try {
    const r = await fetch(url, Object.assign({}, opties, { signal: stop.signal }));
    const data = await r.json().catch(() => null);
    return { ok: r.ok, data };
  } catch (e) { return { ok: false, data: null }; } finally { clearTimeout(t); }
}

/* ---------- limiet per bezoeker ---------- */
const bezoek = new Map();
function teVaak(req, max, groep) {
  const ip = groep + ':' + String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || 'x').split(',')[0].trim();
  const nu = Date.now();
  const lijst = (bezoek.get(ip) || []).filter((t) => nu - t < 10 * 60 * 1000);
  lijst.push(nu); bezoek.set(ip, lijst);
  if (bezoek.size > 5000) bezoek.clear();
  return lijst.length > max;
}

const geldigeId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{10,200}$/.test(id);
const hostVan = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return null; } };

/* ---------- alleen openbare adressen ---------- */
function priveIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const v = ip.toLowerCase();
  return v === '::' || v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb') || v.startsWith('::ffff:') || v.startsWith('64:ff9b');
}
function nettoUrl(invoer) {
  try {
    let s = String(invoer || '').trim().slice(0, 300);
    if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    if (u.port && u.port !== '80' && u.port !== '443') return null;
    const h = u.hostname.toLowerCase();
    if (net.isIP(h) || h.includes(':') || !/^[a-z0-9.-]+\.[a-z]{2,24}$/.test(h) || /\.(local|internal|lan|home|localhost|test|example|invalid|corp)$/.test(h)) return null;
    u.hash = '';
    return u.toString();
  } catch (e) { return null; }
}
async function openbaar(url) {
  const schoon = nettoUrl(url);
  if (!schoon) return null;
  try {
    const adressen = await dns.lookup(new URL(schoon).hostname, { all: true });
    if (!adressen.length || adressen.some((a) => priveIp(a.address))) return null;
    return schoon;
  } catch (e) { return null; }
}
/* Haalt een pagina op en volgt doorverwijzingen zelf, zodat elke stap opnieuw wordt gecontroleerd. */
async function haal(url, ms = 9000, soort = /text\/html|application\/xhtml/, max = 2500000) {
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), ms);
  try {
    let doel = url;
    for (let stap = 0; stap < 5; stap++) {
      doel = await openbaar(doel);
      if (!doel) return null;
      const r = await fetch(doel, { signal: stop.signal, redirect: 'manual', headers: { 'User-Agent': AGENT, Accept: 'text/html,*/*;q=0.5', 'Accept-Language': 'nl,en;q=0.6' } });
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { doel = new URL(r.headers.get('location'), doel).toString(); continue; }
      if (!r.ok || !soort.test(r.headers.get('content-type') || '')) return { url: doel, status: r.status, tekst: '' };
      return { url: doel, status: r.status, tekst: (await r.text()).slice(0, max) };
    }
    return null;
  } catch (e) { return null; } finally { clearTimeout(t); }
}

/* ---------- Google: suggesties en profiel ---------- */
async function suggest(q) {
  const r = await json(`${BASIS}/places:autocomplete`, {
    method: 'POST', headers: koppen('suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat'),
    body: JSON.stringify({ input: q, languageCode: 'nl', includedRegionCodes: ['nl', 'be'] }),
  }, 6000);
  if (!r.ok || !r.data || !r.data.suggestions) return [];
  return r.data.suggestions.filter((s) => s.placePrediction).slice(0, 5).map((s) => ({
    id: s.placePrediction.placeId,
    naam: s.placePrediction.structuredFormat.mainText.text,
    adres: (s.placePrediction.structuredFormat.secondaryText || {}).text || '',
  }));
}
async function detail(id, mask) {
  const r = await json(`${BASIS}/places/${encodeURIComponent(id)}?languageCode=nl`, { headers: koppen(mask) }, 8000);
  return r.ok && r.data && r.data.id ? r.data : null;
}
async function profiel(id) {
  const d = await detail(id, 'id,displayName,formattedAddress,addressComponents,rating,userRatingCount,websiteUri,primaryTypeDisplayName');
  if (!d) return null;
  const vind = (t) => (d.addressComponents || []).find((c) => (c.types || []).includes(t));
  const plaats = vind('locality') || vind('postal_town');
  return {
    id: d.id,
    naam: d.displayName ? d.displayName.text : '',
    soort: d.primaryTypeDisplayName ? d.primaryTypeDisplayName.text : '',
    adres: d.formattedAddress || '',
    plaats: plaats ? plaats.longText : '',
    score: d.rating || null,
    aantal: d.userRatingCount || 0,
    heeftSite: !!d.websiteUri,
    siteHost: d.websiteUri ? hostVan(d.websiteUri) : null,
  };
}
/* Het adres komt uit Google (bij een bedrijf) of van de bezoeker (bij een getypt webadres). */
async function doelVan(u) {
  const id = u.searchParams.get('id');
  if (id) {
    if (!geldigeId(id)) return { fout: 'ongeldige id' };
    const d = await detail(id, 'id,websiteUri');
    if (!d) return { fout: 'niet gevonden' };
    if (!d.websiteUri) return { geenSite: true };
    const url = nettoUrl(d.websiteUri);
    if (!url || /(^|\.)(facebook|instagram|tiktok|linktr|wa)\.(com|ee|me)$/.test(hostVan(url) || '')) return { geenSite: true, social: hostVan(d.websiteUri) };
    return { url };
  }
  const url = nettoUrl(u.searchParams.get('url'));
  return url ? { url } : { fout: 'ongeldig adres' };
}

/* ---------- de homepage lezen ---------- */
const tekstVan = (html) => html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const ontHtml = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const attr = (tag, naam) => { const m = new RegExp('\\b' + naam + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? (m[2] != null ? m[2] : m[3] != null ? m[3] : m[4]) : null; };
function meta(html, sleutel) {
  const re = /<meta\b[^>]*>/gi; let m;
  while ((m = re.exec(html))) {
    const n = (attr(m[0], 'name') || attr(m[0], 'property') || '').toLowerCase();
    if (n === sleutel) return ontHtml(attr(m[0], 'content') || '');
  }
  return null;
}
const ACTIE = /(\bofferte|\bafspraak|\breserveer|\breserveren\b|\bboek (nu|je|een|direct)|\bboeken\b|\bboek$|\bbestel|aanvragen|\bvraag .{0,16}aan\b|\bplan (je|een|nu|direct)|inschrijven|aanmelden|\bmeld je aan|proefles|\bgratis\b|\bcontact|\bbel (ons|nu|direct|mij)|\bapp ons|whatsapp|\bstart (nu|je|direct|vandaag)|\bprobeer|\bkoop\b|in winkelwagen|\bbook\b|\border\b|get started|sign up|call us)/i;
function knoppen(html) {
  let n = 0; const voorbeelden = [];
  const re = /<(a|button)\b[^>]*>([\s\S]{0,400}?)<\/\1>/gi; let m;
  while ((m = re.exec(html)) && n < 60) {
    const t = ontHtml(m[2].replace(/<[^>]+>/g, ' '));
    if (t.length > 2 && t.length < 42 && ACTIE.test(t)) { n++; if (voorbeelden.length < 3 && !voorbeelden.includes(t)) voorbeelden.push(t); }
  }
  return { n, voorbeelden };
}
function bouwer(html, kop) {
  const h = html.slice(0, 400000).toLowerCase();
  const gen = (meta(html, 'generator') || '').toLowerCase();
  const lijst = [['Wix', /wix\.com|wixstatic|x-wix/], ['Squarespace', /squarespace/], ['Jimdo', /jimdo/], ['Webnode', /webnode/], ['Weebly', /weebly/], ['GoDaddy', /godaddy|wsimg\.com/], ['Shopify', /cdn\.shopify|shopify/], ['Webflow', /webflow/], ['Joomla', /joomla/], ['Mijnwebwinkel', /mijnwebwinkel|myshop\.com/], ['Lightspeed', /lightspeed|webshopapp/], ['Elementor (WordPress)', /elementor/], ['Divi (WordPress)', /et_pb_|divi/], ['WordPress', /wp-content|wp-includes|wordpress/]];
  for (const [naam, re] of lijst) if (re.test(gen) || re.test(h) || re.test(kop || '')) return naam;
  return null;
}

async function inhoud(doel) {
  const p = await haal(doel.url, 10000);
  if (!p) return { bereikbaar: false, host: hostVan(doel.url) };
  const eind = new URL(p.url);
  const uit = { bereikbaar: !!p.tekst, host: eind.hostname.replace(/^www\./, ''), https: eind.protocol === 'https:', status: p.status };
  if (!p.tekst) return uit;
  const html = p.tekst, laag = html.toLowerCase();
  const kop = (/<head\b[\s\S]*?<\/head>/i.exec(html) || [''])[0];
  const titel = ontHtml((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '');
  const beschrijving = meta(html, 'description') || '';
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => ontHtml(m[1].replace(/<[^>]+>/g, ' '))).filter(Boolean);
  const beelden = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const zonderAlt = beelden.filter((b) => !(attr(b, 'alt') || '').trim()).length;
  const woorden = tekstVan((/<body\b[\s\S]*/i.exec(html) || [html])[0]).split(' ').filter((w) => w.length > 1).length;
  const ld = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join(' ');
  const jaren = [...tekstVan(html.slice(-60000)).matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(20\d{2})/gi)].map((m) => Number(m[1]));
  const kn = knoppen(html);
  const basis = eind.origin;
  const [robots, sitemap, llms] = await Promise.all([
    haal(basis + '/robots.txt', 4000, /text\/plain/, 60000),
    haal(basis + '/sitemap.xml', 4000, /xml/, 4000),
    haal(basis + '/llms.txt', 3500, /text\/(plain|markdown)/, 4000),
  ]);
  const robotsTekst = robots && robots.tekst ? robots.tekst : '';
  Object.assign(uit, {
    titel: titel.slice(0, 140), titelLengte: titel.length,
    beschrijving: beschrijving.slice(0, 220), beschrijvingLengte: beschrijving.length,
    h1: h1.slice(0, 2).map((t) => t.slice(0, 120)), h1Aantal: h1.length,
    taal: attr((/<html\b[^>]*>/i.exec(html) || [''])[0], 'lang'),
    viewport: /<meta\b[^>]*name=["']viewport["']/i.test(kop || html),
    favicon: /<link\b[^>]*rel=["'][^"']*icon/i.test(html),
    deelbeeld: !!meta(html, 'og:image'),
    beelden: beelden.length, zonderAlt,
    woorden,
    bedrijfsdata: /"@type"\s*:\s*\[?\s*"[^"]*(LocalBusiness|Organization|Restaurant|Store|Service|Dentist|AutoRepair|HairSalon|BeautySalon|HealthClub|SportsActivityLocation|ProfessionalService|FoodEstablishment|Bakery|CafeOrCoffeeShop)/i.test(ld) || (ld.length > 20 && /"address"|"telephone"/i.test(ld)),
    faqdata: /"FAQPage"/i.test(ld),
    noindex: /noindex/i.test(meta(html, 'robots') || ''),
    sitemap: !!(sitemap && sitemap.tekst && /<(urlset|sitemapindex)/i.test(sitemap.tekst)) || /sitemap:/i.test(robotsTekst),
    robots: !!robotsTekst,
    aiGeblokkeerd: /user-agent:\s*(gptbot|chatgpt-user|oai-searchbot|perplexitybot|claudebot|google-extended)[\s\S]{0,80}?disallow:\s*\/\s*(\n|$)/i.test(robotsTekst),
    llms: !!(llms && llms.tekst && llms.tekst.length > 20),
    knoppen: kn.n, knopVoorbeelden: kn.voorbeelden,
    formulier: /<form\b/.test(laag) && /type=["']?(email|tel|text)|<textarea/.test(laag),
    bellen: /href=["']tel:/.test(laag),
    whatsapp: /wa\.me\/|api\.whatsapp\.com|whatsapp:\/\//.test(laag),
    mail: /href=["']mailto:/.test(laag),
    reviews: /(google ?reviews?|trustpilot|klantenvertellen|kiyoh|feedback company|beoordelingen|recensies|ervaringen van|wat klanten zeggen|"aggregaterating")/i.test(html),
    meten: /googletagmanager\.com|google-analytics\.com|gtag\(|plausible\.io|matomo|fathom|clarity\.ms|hotjar/.test(laag),
    cookiemelding: /cookie(bot|yes|-?consent|-?banner|melding| ?notice)|complianz|onetrust|iubenda|cookie-law/.test(laag),
    privacy: /privacy/.test(laag),
    socials: ['instagram.com', 'facebook.com', 'tiktok.com', 'linkedin.com', 'youtube.com'].filter((d) => new RegExp('href=["\'][^"\']*' + d.replace('.', '\\.') + '\\/', 'i').test(html)).map((d) => d.split('.')[0]),
    bouwer: bouwer(html, kop),
    jaar: jaren.length ? Math.max(...jaren) : null,
    gewichtKb: Math.round(Buffer.byteLength(html) / 1024),
  });
  return uit;
}

/* ---------- snelheid en gebruik op mobiel ---------- */
async function meting(doel) {
  const url = await openbaar(doel.url);
  if (!url) return { gemeten: false };
  const m = await json(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile&category=performance&category=accessibility&category=best-practices&category=seo&locale=nl&key=${KEY()}`, {}, 52000);
  const lr = m.ok && m.data ? m.data.lighthouseResult : null;
  if (!lr) return { gemeten: false };
  const c = lr.categories || {}, a = lr.audits || {};
  const pct = (x) => (x && typeof x.score === 'number' ? Math.round(x.score * 100) : null);
  const toon = (k) => { const x = a[k]; return x && x.displayValue ? String(x.displayValue).replace(/\u00a0/g, ' ') : null; };
  const getal = (k) => { const x = a[k]; return x && typeof x.numericValue === 'number' ? x.numericValue : null; };
  const ok = (k) => { const x = a[k]; return x && typeof x.score === 'number' ? x.score >= 0.9 : null; };
  const shot = ((a['final-screenshot'] || {}).details || {}).data || null;
  return {
    gemeten: true,
    scores: { snelheid: pct(c.performance), toegankelijk: pct(c.accessibility), techniek: pct(c['best-practices']), seo: pct(c.seo) },
    lcp: toon('largest-contentful-paint'), lcpMs: getal('largest-contentful-paint'),
    fcp: toon('first-contentful-paint'),
    cls: toon('cumulative-layout-shift'), clsWaarde: getal('cumulative-layout-shift'),
    tbt: toon('total-blocking-time'),
    gewichtKb: getal('total-byte-weight') ? Math.round(getal('total-byte-weight') / 1024) : null,
    tikdoelen: ok('target-size'), contrast: ok('color-contrast'), letter: ok('font-size'),
    beeldformaat: ok('modern-image-formats') === null ? ok('uses-optimized-images') : ok('modern-image-formats'),
    screenshot: shot && /^data:image\/(jpeg|png|webp);base64,/.test(shot) && shot.length <= 300000 ? shot : null,
  };
}

/* ---------- de functie ---------- */
function stuur(res, status, data, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(JSON.stringify(data));
}

module.exports = async function scan(req, res) {
  try {
    if (req.method !== 'GET') return stuur(res, 405, { fout: 'alleen GET' });
    const u = new URL(req.url, 'http://x');
    const actie = u.searchParams.get('actie');
    if (actie === 'status') return stuur(res, 200, { ok: true, google: !!KEY() });

    if (actie === 'suggest') {
      if (!KEY()) return stuur(res, 200, { suggesties: [] });
      const q = String(u.searchParams.get('q') || '').trim().slice(0, 80);
      if (q.length < 3) return stuur(res, 200, { suggesties: [] });
      if (teVaak(req, 200, 'licht')) return stuur(res, 429, { fout: 'te vaak' });
      return stuur(res, 200, { suggesties: await suggest(q) });
    }
    if (actie === 'profiel') {
      if (!KEY()) return stuur(res, 503, { fout: 'geen koppeling' });
      const id = u.searchParams.get('id');
      if (!geldigeId(id)) return stuur(res, 400, { fout: 'ongeldige id' });
      if (teVaak(req, 40, 'profiel')) return stuur(res, 429, { fout: 'te vaak' });
      const p = await profiel(id);
      return p ? stuur(res, 200, p, 'private, max-age=600') : stuur(res, 404, { fout: 'niet gevonden' });
    }
    if (actie === 'inhoud' || actie === 'meting') {
      if (u.searchParams.get('id') && !KEY()) return stuur(res, 503, { fout: 'geen koppeling' });
      if (actie === 'meting' && !KEY()) return stuur(res, 200, { gemeten: false });
      if (teVaak(req, 14, actie)) return stuur(res, 429, { fout: 'te vaak' });
      const doel = await doelVan(u);
      if (doel.fout) return stuur(res, 400, { fout: doel.fout });
      if (doel.geenSite) return stuur(res, 200, { heeftSite: false, social: doel.social || null });
      const uit = actie === 'inhoud' ? await inhoud(doel) : await meting(doel);
      return stuur(res, 200, Object.assign({ heeftSite: true }, uit), 'private, max-age=600');
    }
    return stuur(res, 400, { fout: 'onbekende actie' });
  } catch (e) {
    return stuur(res, 500, { fout: 'er ging iets mis' });
  }
};
