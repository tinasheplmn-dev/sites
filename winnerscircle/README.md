# Winners Circle, Den Bosch

Twee pagina's: `index.html` (trainen, rooster en tarieven, trainers, reviews, Instagram) en `proefles.html` (aanmelden).

## Versie 2 (3 november 2026), na feedback van Sjoerd
- **Naam:** alleen nog "Winners Circle". "VDHOFF Boxing" en "The" zijn overal weg, ook uit de structured data.
- **Actieknop boven de vouw:** de hero is korter (één intro-regel in plaats van de voordelenlijst), de knop "Plan je gratis proefles" staat op een telefoon van 812 hoog op ~600 px. De voordelen staan nu in een smalle strook onder de hero. De topbalk is op mobiel verborgen.
- **Twee smaken:** direct onder de hero de sectie "Privé, of in de groep" (`#trainen`) met twee kaarten: *Privétraining* (besloten, op afspraak, per sessie: personal, duo, small group) en *Bokszaktraining* (openbaar, max 8, vast rooster, abonnement of strippenkaart). Elke kaart heeft drie kenmerken en eigen knoppen.
- **Korter:** de drie USP-kaarten en de losse tarievensectie zijn weg; tarieven staan nu als vier compacte kaarten in de lichte roostersectie (`#rooster`). Instagram van 10 naar 4 tegels, reviews één rij, sectiepadding kleiner. Pagina op 375 breed van 11.537 naar 9.420 px (-18%), op 1440 van 9.268 naar 7.054 px (-24%).
- **Inloggen:** knop in de header, het mobiele menu, de roostersectie en de footer. Alle vier dragen `data-app-ingang` en wijzen nu nog naar `https://winnerscircle.virtuagym.com/`. Zodra het eigen plansysteem staat, wordt dat `/app/` (zie `_bouw/ontwerp-plansysteem.md`).
- Menu: Trainen · Rooster & tarieven · Trainers · Vragen.

## Versie 3 (4 november 2026): alle voorstellen uit `_bouw/voorstel-verbeteringen.md`
Pagina's: `index.html`, `proefles.html`, `privetraining.html`, `bokszaktraining.html`, `boksen-voor-beginners.html`, `privacy.html`. De laatste vier worden gebouwd door `python3 _bouw/bouw-paginas.py` (kop en footer komen uit index.html; nooit met de hand bewerken).

- **Visueel:** ring-opening van de hero-video (clip-path, 1,1 s, alleen desktop; uit bij verminder-beweging), rooster als weektijdlijn (7 kolommen, vandaag gemarkeerd, op mobiel horizontaal), tarievenschuif "Hoe vaak train je?" die het passende plan uitlicht, reviews als tweede lichte sectie, manifest kleiner, hover-effecten op de trainingskaarten, slotsectie met de zaterdagtraining als achtergrond.
- **UX:** vaste actieknop op mobiel wisselt per sectie (`data-cta` / `data-cta-href` op de sectie), ankerbalk onder de header op mobiel (actieve sectie licht op), keuzehulp met drie vragen en één advies (op mobiel ingeklapt), FAQ (zes vragen, accordeon) plus `FAQPage` in de structured data, de rooster-chip in de hero linkt naar het rooster.
- **Proefles:** de drie eerstvolgende lessen staan op de pagina; "Deze wil ik proberen" vult de les en "Openbare groepsles" in en scrolt naar het formulier. Na verzenden een "Zet in je agenda"-knop (.ics). Honeypot-veld `website`, `inputmode` op e-mail en telefoon.
- **SEO/SAO:** drie landingspagina's met eigen titel, tekst en `Service`-structured data; `Event`-schema voor de drie lessen; "in het kort"-alinea in de trainen-sectie; `llms.txt`; sitemap met alle pagina's; hero-video laadt pas na de eerste tekening (poster staat er meteen).
- **Security:** `vercel.json` met CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy en cache-headers (werkt alleen op Vercel, niet op GitHub Pages). Geen inline scripts meer (CSP `script-src 'self'`). Privacypagina.
- **Mobiel:** `manifest.json` (standalone, icoon 192 en 512) zodat de site op het beginscherm kan; collagevideo's spelen op mobiel niet automatisch (alleen poster); ankerbalk en wisselende actieknop.
- Pagina op 375 breed is door keuzehulp, FAQ en langere teksten weer ~11.000 px (keuzehulp en FAQ ingeklapt). Wil Sjoerd korter, dan is Instagram de eerste kandidaat.

## Plansysteem (gestart 10 november 2026)

Vervangt Virtuagym: rooster met inschrijven, credits en abonnementen, privétrainingen, shop, beheer. Zelfde map, zelfde huisstijl; draait op Vercel-functies in `api/` met Postgres.

**Lokaal draaien**
```
npm install
node server.js 8201
```
Open http://localhost:8201/app. Zonder `.env.local` draait een ingebouwde Postgres (PGlite) in `.data/`, mails worden niet verstuurd (de inlogcode staat in de terminal én op het scherm) en betalingen zijn testmodus (meteen voldaan). De eerste die inlogt wordt beheerder (of het adres in `EERSTE_BEHEERDER`). Beheer: http://localhost:8201/app/beheer.

**Wat waar zit**
| Onderdeel | Bestanden |
|---|---|
| Database (schema, verbinding, startgegevens) | `api/_schema.sql`, `api/_db.js` |
| Inloggen zonder wachtwoord (link + code, sessiecookie) | `api/_auth.js`, `api/auth.js`, `app/inloggen.html` |
| Rooster, boeken, afmelden, wachtlijst, credits, gast | `api/_rooster.js`, `api/rooster.js` |
| Lid: overzicht, privéblokken, afspraak, profiel, opzeggen | `api/mij.js`, `app/index.html`, `app/app.js` |
| Shop en betalingen (Mollie), bedankpagina | `api/shop.js`, `api/_mollie.js`, `api/_payments.js`, `api/mollie-webhook.js`, `app/bedankt.html` |
| Beheer (vandaag, rooster, klanten, geld, producten, groepen, beschikbaarheid, instellingen) | `api/beheer.js`, `app/beheer.html`, `app/beheer.js` |
| Dagtaak (rooster vullen, seintje bij te weinig inschrijvingen) | `api/cron.js`, `vercel.json` |
| Mails (Resend) | `api/_mail.js` |

**Regels die erin zitten** (Sjoerd past ze aan onder Instellingen): afmelden met credit terug tot 24 uur vooraf; wachtlijst schuift automatisch door; eerste groepsles gratis; gast mag zich via de site inschrijven (betaalt € 12 als de proefles op is). Small group: per persoon inschrijven, minimaal 4, alleen zichtbaar voor de groep. Privéblokken: leden zien alleen vrij/bezet.

**Live zetten (volgorde, afgesproken 10 november)**
1. Vercel-project vanuit deze map, domein koppelen. Let op: Vercel Hobby is alleen voor niet-commercieel gebruik; voor een sportschool hoort het Pro-plan.
2. Database: Neon Postgres via de Vercel Marketplace (zet `DATABASE_URL` zelf).
3. Resend: account, domein winnerscirclegym.nl verifiëren (DNS-records), API-sleutel.
4. Sleutels in Vercel: `SESSION_SECRET`, `EERSTE_BEHEERDER` (mail van Sjoerd), `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_OWNER`, `CRON_SECRET`, `SITE_URL`. Zie `env.voorbeeld`.
5. Leden overzetten uit de Virtuagym-export, testen met Sjoerd en een paar leden. Tot Mollie gekoppeld is, werkt alles behalve online betalen: de shop meldt dan dat betalen nog niet is ingesteld, en Sjoerd zet credits en abonnementen handmatig in beheer.
6. **Als laatste: Mollie.** Sjoerd heeft al een account. Eerst `MOLLIE_API_KEY` met de testsleutel, één testbetaling, dan de live-sleutel. Daarna de inlogknoppen op de site (`data-app-ingang`) naar `/app`.

GitHub Pages toont alleen de statische site; `app/` en `api/` gaan daar niet mee en werken alleen op Vercel.

**Lesdetail (10 november, avond):** tik op een les in het rooster: je ziet wat het is, hoeveel plekken er bezet zijn en wat je meeneemt. Sjoerd past de teksten aan onder Beheer → Producten → Lestypes.

**Nog niet gebouwd:** import van de Virtuagym-export (CSV) in één keer, pushmeldingen/herinneringen, facturen als PDF, pauzeren met verschuivende einddatum, trainers die alleen hun eigen rooster zien (trainers zien nu alles behalve geld en producten).

## Versie 3.2 (10 november 2026, middag)
- Reviewsectie: regel "5,0 / 5 uit 14 Google-reviews" met sterren onder de kop; AggregateRating in de structured data.
- Meeting met Sjoerd over het boekingssysteem vastgelegd in `_bouw/gesprek-sjoerd-2026-11-10.md`; `_bouw/ontwerp-plansysteem.md` bijgewerkt (sectie 2, 5, 9, 11).

## Versie 3.1 (10 november 2026), feedback eigenaar
- Hero: de vier voordelen staan weer onder de kop, elk op één regel; de intro-zin en de strook onder de hero zijn weg.
- Keuzehulp ("Twijfel je? Drie vragen") van de homepage gehaald; de vragen staan al op de proeflespagina.
- Rooster en tarieven rustiger: tarievenschuif en "rust"-labels weg, lege dagen alleen nog een stip (op mobiel verborgen), tarieven met meer lucht erboven, één regel uitleg.

Niet gedaan (wacht op Sjoerd of op het plansysteem): trainersportretten met naam, Instagram live (API-token), formulier naar een serverfunctie, push-berichten, openingstijden en KvK, Google Bedrijfsprofiel, parkeerinformatie.


## Concept
**Word beter in boksen. Niet alleen fitter.** Dat is hun eigen zin, en precies het verschil met een gewone sportschool: techniek, kleine groepen, persoonlijke correctie.

- **Kleur:** bijna zwart met een verloop van oranje (#ff9900, hun merkkleur) via roze naar paars, zoals de neon in de studio. Het rooster is als enige sectie licht, als ritmebreker.
- **Typografie:** Unbounded (breed, elektrisch, in hoofdletters) en Sora.
- **Signatuur:** de cirkel. Ringen met verloop draaien mee als je scrolt, het manifest ("Winnaars zijn ook zij die elke dag opdagen") licht woord voor woord op, en alle iconen staan in een ring met verloop.
- **Live:** de hero toont de volgende groepsles ("Volgende les: dinsdag 19:45, bokszaktraining") en het rooster markeert vandaag.

## Headervideo
Alle aangeleverde video's zijn staand opgeslagen, maar één ervan (de VDHOFF-studiofilm) is eigenlijk liggend gefilmd en gedraaid opgeslagen. Die is rechtgezet, en alleen de stukken met beweging zijn gebruikt (zak, pads, voetenwerk, wijd shot): 15 seconden in een lus, iets lichter gemaakt. Er zijn twee versies: 1280 pixels (2,0 MB) voor desktop en 854 pixels (1,0 MB) voor mobiel. De poster staat er meteen.

## Instagram-collage
Een mix van posts (coaching, pads, handschoenen, zaterdagtraining, reels, posters) en drie video's uit de bijlage (bokszak, Reset HIIT, Flow State). De video's spelen alleen als ze in beeld zijn. De After Hours-avond van za 28 november staat eronder.

## Bekijken en uitrollen
- Lokaal: `node server.js` (poort 8201), of via "winnerscircle" in `.claude/launch.json`.
- Statisch. `vercel.json` staat klaar.

## Aanmelden
- Groepslessen: knop naar de portal `https://winnerscircle.virtuagym.com/`.
- Privétraining: formulier met dezelfde vragen als hun Jotform (doel, aantal personen). Het zet een bericht klaar in de mail (info@winnerscirclegym.nl) of in WhatsApp. Getest: validatie, bericht en bevestiging werken.

## Controle
- Keuring: 0 fouten op techniek, tekst en SEO. Met `--streng` (zelfde branche en stad als Knockout en Hermano's) meldt de variatiecontrole dat oranje al vaak gebruikt is. Dat oranje is hun eigen merkkleur, dus het verschil zit in het concept: een donkere site met verloop, Unbounded en de cirkel. Hermano's (zwart-geel, Antonio) en Knockout (zwart-wit-rood, Barlow Condensed) lijken er niet op.
- Contrast: de enige meldingen zijn verlooptekst ("beter", "elke dag opdagen"). Die kan het script niet meten; visueel goed leesbaar. Knoppen hebben nu een effen ondergrond onder het verloop.
- Geen horizontale scroll op 375. De letters IJ in hoofdletters zijn gerepareerd (Unbounded maakte er een Ĳ-teken van).

## Open punten
1. **Eenheden bij de prijzen.** De prijslijst noemt alleen bedragen. Op de site staat "per sessie" bij personal, duo en small group, en "per maand" bij de abonnementen. Laat dat bevestigen, net als of "Unlimited 6 maanden" € 49 per maand is.
2. **Small group:** de trainingenpagina zegt 3 tot 6 personen, het formulier tot 8. Op de site staat 3 tot 6 bij de besloten training en maximaal 8 bij de groepslessen.
3. **Google-score** niet gevonden. Op de site staat "5 sterren van leden", op basis van de 13 aangeleverde reviews.
4. **Trainers:** Sjoerd, Luca en Jim komen uit de reviews. Welke foto bij wie hoort is niet bekend, dus de studioportretten hebben geen namen.
5. **Lesnamen:** "Flow State" en "Reset HIIT" komen uit hun eigen video's. Op de site staan bokszaktraining en HIIT-training.
6. **Openingstijden en KvK** staan niet op de huidige site en ontbreken dus ook hier.
7. **Logo:** alleen als witte PNG. Een vectorbestand is beter.
8. De link naar de webshop ontbreekt (de URL is niet uit de huidige site te halen).
