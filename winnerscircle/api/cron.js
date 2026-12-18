/* Dagelijkse taak (Vercel Cron, zie vercel.json). Vereist CRON_SECRET.
   - rooster 4 weken vooruit vullen
   - small-group-sessies met te weinig inschrijvingen: trainer een seintje (24 uur vooraf)
   - verlopen credits opruimen in het saldo (gebeurt al in de query; hier alleen loggen) */
const L = require('./_lib');
const R = require('./_rooster');
const { q } = require('./_db');
const mail = require('./_mail');

module.exports = async (req, res) => {
  const geheim = process.env.CRON_SECRET;
  const auth = req.headers.authorization || '';
  if (!L.lokaal(req) && (!geheim || !L.gelijk(auth, 'Bearer ' + geheim))) return L.fout(res, 401, 'Geen toegang');
  const nieuw = await R.vulRooster(4);
  const krap = await q(`select c.id, c.starts_at, c.min_participants, t.name, m.email as trainer_email,
      (select count(*)::int from bookings b where b.class_id = c.id and b.status in ('booked')) as n
    from classes c join class_types t on t.id = c.class_type_id left join members m on m.id = c.trainer_id
    where c.status = 'scheduled' and c.min_participants > 1 and c.starts_at between now() + interval '23 hours' and now() + interval '25 hours'`);
  for (const k of krap.filter(x => x.n < x.min_participants)) {
    await mail.melding(`Te weinig inschrijvingen: ${k.name} ${L.datumTekst(k.starts_at)} ${L.delen(k.starts_at).tijd}`, [`${k.n} van minimaal ${k.min_participants} ingeschreven. Annuleer in beheer als het niet doorgaat.`]);
  }
  return L.send(res, 200, { ok: true, nieuwe_lessen: nieuw, krappe_sessies: krap.filter(x => x.n < x.min_participants).length });
};
