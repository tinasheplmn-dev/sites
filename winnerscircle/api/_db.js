/* ═══════════════════════════════════════════════════════════════
   Database. Eén functie: q(sql, params) -> rijen.

   - Met DATABASE_URL: echte Postgres (Neon via Vercel, of Supabase).
   - Zonder: PGlite, een ingebouwde Postgres die zijn bestanden in
     .data/ zet. Dezelfde SQL, zodat lokaal testen = productie.
   Het schema (_schema.sql) draait bij de eerste vraag; alles daarin
   is "if not exists", dus dat kan elke keer.
   ═══════════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');

let klaar = null;
let backend = null;

async function start() {
  const schema = fs.readFileSync(path.join(__dirname, '_schema.sql'), 'utf8');
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
    backend = { soort: 'postgres', async q(sql, params) { return (await pool.query(sql, params)).rows; }, exec(sql) { return pool.query(sql); } };
  } else {
    const { PGlite } = require('@electric-sql/pglite');
    const dir = path.join(__dirname, '..', '.data', 'pglite');
    fs.mkdirSync(dir, { recursive: true });
    const db = new PGlite(dir);
    await db.waitReady;
    backend = { soort: 'pglite', async q(sql, params) { return (await db.query(sql, params)).rows; }, exec(sql) { return db.exec(sql); } };
  }
  await backend.exec(schema);
  await seed();
  await lesteksten();
}

async function q(sql, params = []) {
  if (!klaar) klaar = start().catch(e => { klaar = null; throw e; });
  await klaar;
  return backend.q(sql, params);
}
async function one(sql, params) { return (await q(sql, params))[0] || null; }

/* Startgegevens: de lestypes en producten zoals ze nu in Virtuagym staan.
   Alleen als de tabellen leeg zijn; daarna beheert Sjoerd ze zelf. */
async function seed() {
  const n = await backend.q('select count(*)::int as n from class_types');
  if (n[0].n > 0) return;
  const ins = (sql, rows) => Promise.all(rows.map(r => backend.q(sql, r)));
  await ins(`insert into class_types (id,name,duration_min,capacity_default,min_participants,credit_type,guest_price_cents,description,color,visibility) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [
    ['bokszak', 'Bokszaktraining', 45, 8, 1, 'group', 1200, '45 minuten op de bokszak: combinaties, voetenwerk en tempo. Geen sparren.', '#ff9900', 'public'],
    ['hiit', 'HIIT-training', 45, 8, 1, 'group', 1200, '45 minuten cardio met je eigen lichaamsgewicht en rondes op de zak.', '#e0007a', 'public'],
    ['smallgroup', 'Small group', 45, 8, 4, 'private_group', 1000, 'Besloten training voor een vaste groep. Iedereen schrijft zich zelf in en betaalt per persoon. Gaat door vanaf 4 deelnemers.', '#7a2bff', 'group'],
  ]);
  await ins(`insert into plans (id,name,kind,credit_type,price_cents,credits,period,min_months,valid_months,unlimited,description,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [
    ['personal', 'Personal training', 'credits', 'personal', 5000, 1, null, 0, 2, false, 'Eén losse personal training van 45 minuten. 2 maanden geldig.', 10],
    ['duo', 'Duo training', 'credits', 'duo', 6000, 1, null, 0, 2, false, 'Train samen met een partner en deel de ervaring en de kosten. Prijs per sessie.', 20],
    ['smallgroup', 'Small-group training', 'credits', 'small_group', 7000, 1, null, 0, 2, false, 'Besloten groep, vanaf 4 personen; één sessie.', 30],
    ['losse-groepsles', 'Losse groepsles', 'credits', 'group', 1200, 1, null, 0, 2, false, 'Eén keer meedoen met een groepsles (max. 8 deelnemers).', 40],
    ['besloten-credit', 'Besloten groepstraining', 'credits', 'private_group', 1000, 1, null, 0, 6, false, 'Eén deelname aan de training van je eigen groepje. Per persoon.', 45],
    ['week1', 'Groepslessen 1x per week', 'subscription', 'group', 2800, 4, 'month', 1, null, false, '1 groepsles per week.', 50],
    ['unlimited', 'Groepslessen Unlimited', 'subscription', 'group', 4400, 0, 'month', 1, null, true, 'Onbeperkt toegang tot de groepslessen.', 60],
    ['unlimited6', 'Groepslessen Unlimited – 6 maanden', 'subscription', 'group', 4900, 0, 'month', 6, null, true, 'Voor wie het minstens 6 maanden volhoudt.', 70],
    ['strip10', 'Strippenkaart 10 groepstrainingen', 'credits', 'group', 8400, 10, null, 0, 6, false, '10 groepstrainingen (bokszaktraining of HIIT). 6 maanden geldig.', 80],
  ]);
  await ins(`insert into class_templates (id,class_type_id,weekday,start_time,capacity,visibility) values ($1,$2,$3,$4,$5,$6)`, [
    ['t-di', 'bokszak', 2, '19:45', 8, 'public'],
    ['t-do', 'hiit', 4, '20:00', 8, 'public'],
    ['t-za', 'bokszak', 6, '10:45', 8, 'public'],
  ]);
  await backend.q(`insert into site_settings (key, value) values ('regels', $1)`, [JSON.stringify({
    annuleren_uren: 24, wachtlijst_auto: true, incasso_dag: 1, proefles_gratis: true, gast_mag_boeken: true,
  })]);
}

/* Teksten voor het lesdetail, alleen invullen waar nog niets staat (Sjoerd past ze aan in beheer).
   Bron: bokszaktraining.html en de FAQ op de site. */
async function lesteksten() {
  const MEE = 'Sportkleding, schone binnenschoenen en water.';
  const T = {
    bokszak: ['45 minuten op de bokszak: combinaties, voetenwerk en tempo. Geen sparren.',
      'Voor iedereen die aan zijn conditie en basistechniek wil werken. Geschikt voor beginners en gevorderden: je bepaalt zelf het tempo. Geen sparren.'],
    hiit: ['45 minuten cardio met je eigen lichaamsgewicht en rondes op de zak.',
      'Voor wie fitter en sterker wil worden en zijn conditie omhoog wil krijgen. Beginners zijn welkom: je past de oefeningen aan je eigen niveau aan.'],
    smallgroup: [null, 'Alleen voor leden van een vaste, besloten groep. Iedereen schrijft zich zelf in; de training gaat door vanaf 4 deelnemers.'],
  };
  await backend.q("update plans set description = 'Besloten groep, vanaf 4 personen; één sessie.' where id = 'smallgroup' and description like 'Besloten groep van 3 tot 6%'");
  for (const [id, [wat, wie]] of Object.entries(T)) {
    if (wat) await backend.q("update class_types set description = $1 where id = $2 and (description like 'Verbrand%' or description like 'Korte, intensieve%' or description like 'Je werkt 45 minuten%' or description like 'Intense cardio%')", [wat, id]);
    await backend.q("update class_types set audience = $1 where id = $2 and audience = ''", [wie, id]);
    await backend.q("update class_types set bring = $1 where id = $2 and (bring = '' or bring like 'Sportkleding, schone binnenschoenen en water. Handschoenen%')", [MEE, id]);
  }
}

module.exports = { q, one, soort: () => backend && backend.soort };
