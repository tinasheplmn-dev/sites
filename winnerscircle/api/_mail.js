/* ═══════════════════════════════════════════════════════════════
   Mails via Resend. Zonder RESEND_API_KEY wordt er niets verstuurd en
   alleen gelogd; lokaal krijgt de browser de inloglink terug.
   Toon: Winners Circle. Kort, direct, jij/je.
   ═══════════════════════════════════════════════════════════════ */
const KEY = () => process.env.RESEND_API_KEY || '';
const FROM = () => process.env.MAIL_FROM || 'Winners Circle <info@winnerscirclegym.nl>';
const enabled = () => Boolean(KEY());
const ADRES = 'Bilderdijkstraat 20, \'s-Hertogenbosch';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function omslag({ kicker, kop, regels, knop, naschrift }) {
  const body = regels.map(r => `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#d9d6e3">${r}</p>`).join('');
  return `<!doctype html><html lang="nl"><body style="margin:0;padding:0;background:#08070d">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#08070d;padding:32px 16px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#110f1a;border:1px solid #241f33;border-radius:16px">
      <tr><td style="padding:30px 30px 8px">
        <div style="font:800 18px/1 Helvetica,Arial,sans-serif;letter-spacing:.06em;color:#fff">WINNERS <span style="color:#ff9900">CIRCLE</span></div>
      </td></tr>
      <tr><td style="padding:16px 30px 0">
        <p style="margin:0 0 6px;font:700 11px/1 Helvetica,Arial,sans-serif;letter-spacing:.18em;color:#ff9900;text-transform:uppercase">${esc(kicker)}</p>
        <h1 style="margin:0 0 18px;font:800 24px/1.2 Helvetica,Arial,sans-serif;color:#fff">${esc(kop)}</h1>
        ${body}
      </td></tr>
      ${knop ? `<tr><td style="padding:6px 30px 4px"><a href="${esc(knop.href)}" style="display:inline-block;background:linear-gradient(90deg,#ff9900,#e0007a);background-color:#ff9900;color:#08070d;text-decoration:none;font:700 14px/1 Helvetica,Arial,sans-serif;padding:15px 24px;border-radius:999px">${esc(knop.tekst)}</a></td></tr>` : ''}
      <tr><td style="padding:22px 30px 30px">
        ${naschrift ? `<p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#8d88a3">${naschrift}</p>` : ''}
        <hr style="border:0;border-top:1px solid #241f33;margin:0 0 14px">
        <p style="margin:0;font-size:12px;line-height:1.7;color:#8d88a3">Winners Circle · ${ADRES}<br>Vragen? Stuur een WhatsApp naar 06 20 59 06 57.</p>
      </td></tr>
    </table></td></tr></table></body></html>`;
}

async function verstuur({ to, subject, html, text }) {
  if (!enabled()) { console.log('[mail overgeslagen]', subject, '->', to); return false; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + KEY(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [to], subject, html, text }),
    });
    if (!r.ok) throw new Error('status ' + r.status);
    return true;
  } catch (e) { console.error('mail mislukt:', subject, e.message); return false; }
}

async function inloglink(email, link, code) {
  return verstuur({
    to: email, subject: `Je inlogcode voor Winners Circle: ${code}`,
    html: omslag({ kicker: 'Inloggen', kop: 'Hier is je link.',
      regels: [`Klik op de knop om in te loggen. Of tik deze code in op de site: <strong style="color:#fff;font-size:22px;letter-spacing:.2em">${esc(code)}</strong>`, 'De link en de code werken 15 minuten en maar één keer.'],
      knop: { href: link, tekst: 'Inloggen bij Winners Circle' },
      naschrift: 'Heb je dit niet aangevraagd? Dan hoef je niets te doen; zonder deze mail kan niemand inloggen.' }),
    text: `Inloggen bij Winners Circle: ${link}\nOf gebruik code ${code}. Geldig 15 minuten.`,
  });
}

async function boekingBevestigd({ email, naam, les, wanneer, link }) {
  return verstuur({
    to: email, subject: `Je staat ingeschreven: ${les}, ${wanneer}`,
    html: omslag({ kicker: 'Ingeschreven', kop: 'Tot dan.',
      regels: [`${esc(naam || 'Je')} staat ingeschreven voor <strong style="color:#fff">${esc(les)}</strong> op <strong style="color:#fff">${esc(wanneer)}</strong> bij Winners Circle, ${ADRES}.`, 'Kom een paar minuten eerder, in sportkleding met schone binnenschoenen, en neem water mee.'],
      knop: link ? { href: link, tekst: 'Bekijk je rooster' } : null,
      naschrift: 'Kun je toch niet? Afmelden kan in je rooster tot 24 uur vooraf; dan krijg je je credit terug.' }),
    text: `Je staat ingeschreven voor ${les} op ${wanneer}. ${ADRES}. Afmelden kan tot 24 uur vooraf via ${link || 'de site'}.`,
  });
}

async function melding(onderwerp, regels) {
  const naar = process.env.MAIL_OWNER; if (!naar) return false;
  const veilig = r => esc(r);
  return verstuur({ to: naar, subject: String(onderwerp).replace(/[\r\n]+/g, ' '), html: omslag({ kicker: 'Vanuit het systeem', kop: onderwerp, regels: regels.map(veilig) }), text: regels.join('\n') });
}

module.exports = { enabled, verstuur, inloglink, boekingBevestigd, melding };
