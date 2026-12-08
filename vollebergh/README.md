# Vollebergh Kappers, nieuwe website

Kapsalon voor dames en heren, Brede Haven 8, 's-Hertogenbosch. Familiebedrijf sinds 1957.
Nieuwe site ter vervanging van volleberghkappers.nl (JouwWeb), met een eigen boekingssysteem.

## Concept

"Tijd voor jou." Wit met oker (het donkergeel van de huidige huisstijl), warm bijna-zwart als inkt,
Gloock als serif met karakter voor koppen en Mulish als rustige body. De signatuur is de spiegel:
in de salon hangen ronde spiegels, dus staat elk beeld in een ovale spiegellijst met een dunne
okeren rand, met een glans die eroverheen trekt zodra het blok in beeld komt. De Instagram-collage
is een spiegelwand van drie kolommen (ovalen, bogen en blokken met okeren rand) die bij het
scrollen tegen elkaar in schuiven.

- Kleuren: wit #fdfcf9, okertint #f6f0dc, inkt #1c1708, oker #c4a33f (vlak en knop, 7,4:1 met
  inkt), okertekst #5c4a10 (8,4:1 op wit), oker-licht #d9bc5a op donker.
- Typografie: Gloock (koppen) en Mulish (body), zelf gehost.
- Zeven pagina's: home, behandelingen, tarieven, team, afspraak, over, contact.
- Het volledige onderzoek en de keuzes per kleur staan in `_bouw/dossier.md`.

## Herziening 7 en 8 december 2026

Op verzoek van de opdrachtgever. Wat er veranderde en wat het alternatief was:

- **Headertitel op twee regels.** "Haar dat écht / bij jou past." Elke regel is een vaste regel
  (`.regel`, geen afbreking) en de lettergrootte schaalt met de kolombreedte, dus het blijven er
  op elke schermbreedte precies twee. Alternatief: de oude, langere kop kleiner zetten; dat kost
  kracht.
- **Behandelingen en prijzen op home.** Was een rij kaarten; nu een prijslijst met stippellijn
  naast een grote spiegel. Wijs je een regel aan, dan wisselt de foto en het prijskaartje mee
  (loopt vanzelf door tot je zelf kiest). Op telefoon wordt elke behandeling een eigen kaart met
  foto, zijwaarts te vegen. Alternatief: een raster van zes fotokaarten.
- **Instagram-collage.** Nu een donkere sectie met een wand van tien tegels in drie kolommen die
  bij het scrollen langs elkaar schuiven. Alternatief: het oude lichte raster van negen.
- **Boekingssysteem herbouwd** (`js/boeken.js`, één component voor widget en pagina). Op elke
  pagina staat rechtsonder een knop "Plan je afspraak" die een compact paneel opent (400 bij 650,
  nooit schermvullend); op telefoon opent het als blad van onderen vanuit de actiebalk. Alle
  afspraakknoppen op de site openen dit paneel, met de kapper of categorie al ingevuld waar dat
  logisch is. Op `afspraak.html` staat hetzelfde systeem groot in de pagina.
- **Teampagina.** Eugenie uitgelicht over twee kolommen, daaronder gelijke kaarten per kapper:
  foto met naam en rol erin, werkdagen als vijf chips (di tot en met za), één knop "Boek bij ...".
  Anita (balie) heeft een belknop in plaats van een boekknop.
- **Koppen.** Alle sectie- en paginatitels ingekort tot één regel, ook op 390 breed.
- **Motto bij Eugenie** ("Als je haar goed zit, kun je de wereld aan.") is het citaat van de
  huidige site; laten bevestigen dat het zo mag blijven staan.

## Boekingssysteem (powered by Mettafel)

Vier stappen, in het paneel rechtsonder en op `afspraak.html`: behandeling (tabbladen Dames,
Heren, Kleur, Treatment, Opsteken, met duur en prijs per regel), kapper (of geen voorkeur), dag
en tijd (zestien dagen vooruit, tijden per ochtend en middag), gegevens.
Knip- en föhnafspraken staan direct vast; kleurbehandelingen komen binnen als "aangevraagd" en
bevestigt de salon na een belletje (zo werkt de zaak nu ook). Beschikbaarheid komt uit de
openingstijden, de werkdagen per kapper (teampagina huidige site; Patrick tot 12.30) en de
bestaande boekingen. Vandaag alleen tijden minstens een uur vooruit. Een dubbele boeking wordt
door de server geweigerd (409). Bevestiging op het scherm met agenda-bestand (.ics); gegevens
worden op het toestel onthouden voor de volgende keer.

- `server.js`: statische server plus `POST /api/boeking`, `GET /api/beschikbaar`,
  `POST /api/aanvraag` (contactformulier) en `/beheer?token=...`.
- Beheerpagina: boekingen per dag op tijd, kleurafspraken met status "aangevraagd", één knop per
  statusstap. Contactvragen onder het tabblad aanvraag.
- Data in `_data/boeking.json` en `_data/aanvraag.json`.
- Omgeving: `PORT`, `BEHEER_TOKEN` (verplicht in productie, standaard `mettafel`), optioneel
  `MELDING_URL` (webhook bij elke nieuwe boeking of vraag).
- Behandelduren staan in `js/boeken.js` (functie `duurVan`) en zijn een aanname; zie open punten.
- Zonder server (statische host, of server onbereikbaar) schakelt het paneel vanzelf over:
  tijden komen dan uit de openingstijden en werkdagen, en de laatste knop stuurt de aanvraag
  als WhatsApp-bericht naar de salon, met de melding dat de afspraak pas vaststaat na
  bevestiging. De gegevens voor het paneel (behandelingen, prijzen, team, werkdagen) staan in
  `assets/boekdata.json`.
- Tarieven en team in `_bouw/site.json` en `_bouw/tarieven.json`; daarna `node _bouw/bouw.mjs`.

## Bouwen en draaien

```bash
node server.js
```

Open http://localhost:8150 (in `.claude/launch.json` als `vollebergh-website`). Pagina's opnieuw
genereren: `node _bouw/bouw.mjs` vanuit de projectmap. Uitrollen: een Node-host (Railway, Render,
Fly of een VPS) met `node server.js`, `BEHEER_TOKEN` gezet. Een puur statische host (Vercel) werkt
voor de pagina's, maar dan valt het boekingssysteem terug op bellen en WhatsApp.

## Bronnen en beeld

- Teksten, prijzen, team en werkdagen: letterlijk van de huidige site (28-09-2026).
- Geschiedenis: eigen site, Erfgoed 's-Hertogenbosch (Winkelverhalen), zakenvrouwen.club.
- Google: 4,8 uit 48 reviews (Maps, 28-09-2026). Reviews: 18 uit de bijlage, verbatim; twee
  gepolijst (de naam van een oud-medewerkster weggelaten, "Eus" naar Eugenie).
- Beeld: foto's van de huidige site (salon, Eugenie, zeven zwart-witportretten, extensions,
  glas-in-lood) en negen Instagram-tegels van @volleberghkappers (640 px, alleen voor de collage).
  Logo: het bestaande okeren vierkant, nagebouwd als SVG-merkteken plus woordmerk in de header.
- OG-beeld: `assets/img/og.jpg`.

## Keuring

- `keuring.mjs`: 0 fouten. Waarschuwingen bewust gelaten: "geen duidelijke knop in de hero" is
  een vals alarm (de knoppen staan er, na de bulletlijst); de accentkleur is de huisstijl.
- contrast.js en meten.js op alle 7 pagina's, 1440 en 390: schoon. Tijdens de controle
  gerepareerd: oker lichter voor 7:1 op knoppen en chips, een klassennaam-botsing waardoor de
  naamregel in de uitgelichte review de headerkleur kreeg, een zwevend jaartal-kaartje dat het
  hele beeld bedekte, hero-bullets die op 390 twee regels werden, tikdoelen van kleine links.
- "4 blokken met tekst onzichtbaar" in meten.js is het dichtgeklapte mobiele menu, bewust.
- Boekingsflow getest van eerste klik tot bevestiging en beheerpagina; testdata verwijderd.

### Keuring van de herziening (8 december 2026)

- `keuring.mjs`: 0 fouten, 3 waarschuwingen (accentkleur, radius en overlap met emre-website:
  de huisstijl van de zaak, andere branche).
- contrast.js op alle 7 pagina's, 1440 en 390: 0 problemen. meten.js: schoon op het dichte
  mobiele menu na, en "leesbreedte 41 tekens" op home 1440: dat is de eerste alinea van de
  pagina, een kaarttekst in drie kolommen, geen leestekst.
- Gerepareerd tijdens de controle: slotkop die op twee regels viel, tikdoelen van de
  telefoon- en WhatsApp-link op de tarievenpagina en van "Team" in de footer, paginatitel
  van de teampagina onder 30 px op telefoon, veegrijen die hun linkermarge verloren, het
  boekpaneel op `afspraak.html` dat op telefoon breder werd dan zijn kaart, boekknoppen op de
  teamkaarten die op telefoon over twee regels liepen, en "geen voorkeur" dat zonder server een
  willekeurige kapper in het overzicht zette.
- Met animaties aan: op elke pagina, 1440 en 390, komt alles onder de vouw in beeld bij het
  scrollen en blijft niets verborgen; geen scriptfouten.
- Boekingsflow getest in het paneel (desktop en telefoon) en op de afspraakpagina, tot en met
  de bevestiging, plus de WhatsApp-terugval zonder server; testboeking verwijderd.

## Open punten

1. Behandelduren bevestigen (nu: knippen 45 min, lang haar 60, heren 30, föhnen 30, uitgroei 90,
   duo kleur 105, highlights 105 tot 180, treatment 30, opsteken 60).
2. Tarieven bevestigen vóór livegang; kinderprijzen ontbreken op de oude site.
3. Donderdag tot 17.00 (eigen site) of 18.00 (belliata.nl)?
4. WhatsApp-nummer: de oude site linkt naar 06 45217235; bevestigen.
5. Gedeelde Google-reviewlink aanleveren (nu een Maps-zoekopdracht).
6. Foto's in hogere resolutie van kleurwerk voor de collage en de behandelingenpagina.
7. Salonhub-app naast het nieuwe systeem houden of uitzetten? Nu verwijst de site alleen naar
   de eigen boekingsflow.
8. `BEHEER_TOKEN` kiezen en optioneel een `MELDING_URL` (bijvoorbeeld een WhatsApp- of
   mailwebhook) zodat Anita en Eugenie een seintje krijgen.
9. De foto's bij de zes behandelingen op home zijn Instagram-tegels; per behandeling een eigen
   foto in hogere resolutie maakt de spiegel scherper.
10. Op een statische host (zoals de GitHub Pages-preview) werkt boeken alleen via de
    WhatsApp-terugval; voor directe bevestiging is de Node-server nodig.
