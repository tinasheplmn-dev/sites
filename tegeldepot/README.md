# Tegeldepot, homepage (pitchmodus)

Nieuwe homepage voor tegeldepot.nl, de sanitairwinkel van Nederland (Tegel & Sanitair Depot, Zeewolde en Meppel). Gebouwd als pitch: één volledig afgewerkte homepage die laat zien hoe de hele site eruit zou zien. Knoppen en menu-items naar subpagina's (douche.html, showrooms.html, klantenservice.html, enzovoort) staan er al, maar die pagina's bestaan nog niet.

Live: https://tinasheplmn-dev.github.io/sites/tegeldepot/

## Het concept

**Kernbelofte:** alles voor je badkamer en toilet van A-merken, scherp geprijsd, vóór 15.00 uur besteld en de volgende werkdag in huis, met twee echte showrooms om het eerst te zien en te voelen.

**Het ene idee: de tegel.** De drie tegels uit het eigen logo (blauw, teal, groen, met de druppel) vormen het hele systeem:
- de USP's zijn drie tegels met een verloop-rand in blauw → teal → groen,
- de categorieën zijn een tegelraster,
- de reviews, showrooms en hulpkaarten zijn tegels met dezelfde rand,
- de druppel uit het logo is het bullet-icoon,
- en de hero-foto wordt bij het laden als mozaïek vrijgegeven (veertig tegels in de logo-kleuren die in 1,1 seconde wegschuiven, op de echte foto).

**Signatuur:** de mozaïek-opening plus de driekleurige tegelrand.

## Keuzes (en het alternatief)

| Keuze | Waarom | Alternatief |
|---|---|---|
| Kleuren: koel gebroken wit (#f5f9fb), diepe navy-inkt (#0d2334), het logo-trio #1b9bd7 / #0fa9a9 / #8ec33a | Dezelfde strekking als de huidige site, maar van vijf accenten (blauw, groen, oranje, geel, lichtblauw) terug naar het trio uit het logo. Grijs #4a4a4a-tekst is vervangen door navy, want dat haalt 7:1. | Het oranje van de huidige prijzen houden als vierde accent. Niet gedaan: te druk. |
| Groene knoppen met donkere tekst | Groen is de kleur van "voor 15.00 besteld" en van de pijlknoppen op de huidige site, en groen met navy haalt 7,7:1. Blauw met witte tekst haalt maar 3:1. | Navy knoppen met witte tekst (die staan er als tweede knop). |
| Display Gabarito 700/800, body Lato 400/700 | Gabarito is rond-geometrisch en sluit aan op de ronde bold letters in het logo. Lato is het huidige bodyfont van tegeldepot.nl, dus herkenbaar. Beide weinig gebruikt in het archief (3x en 1x). | Een serif als display. Niet gedaan: past niet bij een snelle, grote webshop. |
| Fonts via Google Fonts CDN | Snel op te zetten, en de fonts zijn niet zelf te hosten zonder een woff2-conversie op deze machine. | Zelf hosten in assets/fonts (aanrader vóór livegang). |
| Logo: de originele inline SVG uit de broncode van de huidige site (assets/logo.svg) | Pixelperfect en overal scherp. | Zelf een woordmerk tekenen. |
| Radius 10 px op tegels, pil op knoppen | Precies de hoekradius van de logo-tegels. | Scherpe hoeken. |
| Hero: full-bleed foto met mozaïek-opening, vier bullets, twee knoppen, Trustpilot-chip en live openstatus van showroom Zeewolde | De regels uit de skill: echte foto, kop in twee regels, bullets met merkicoon, bewijs. | Carrousel met aanbiedingen (de huidige site). |
| Snelkeuze-tegels rechts in de hero (Douche, Toilet, Kranen, Tegels, Bad, Meubels) | Een webshopbezoeker wil meteen een categorie in. | Weglaten en alleen de knop "Shop het assortiment". |
| Drie USP-tegels met foto: levering, prijs, showroom | De drie redenen waarom mensen hier kopen volgens de reviews. 30 dagen bedenktijd en gratis bezorging staan in de hero-bullets. | Vier tegels. |
| Populair: acht echte producten met hun eigen productfoto's, actuele prijzen en adviesprijzen (8 dec 2026), elke kaart linkt naar de listing op tegeldepot.nl | De foto's zijn via de browser van de productpagina's gehaald (690 x 480, in `assets/img/producten/`), met waar beschikbaar een sfeerfoto die bij hover verschijnt. In de definitieve site komen deze kaarten uit de catalogusfeed. | Lijntekeningen als placeholder (de eerste versie). |
| Shop de look: vier stijlen met stockbeeld | Topsites in de branche (Fired Earth, Mandarin Stone, Bert & May) leiden met inspiratie per look. | De Instagram-collage (#mijndroombadkamer) nabouwen. Niet mogelijk zonder hun Flowbox-feed; daarom een uitnodiging met link naar Instagram. |
| Showrooms: donkere sectie zonder foto, met drie cijfers, vier druppel-punten, openingstijden en live openstatus | Een stockfoto zou zich voordoen als hun showroom. Echte showroomfoto's zijn een open punt. | Hun 360-graden Google Tour insluiten. |
| Merken als typografische loper | De merklogo's staan achter Cloudflare. | Logo's na aanlevering (zie open punten). |
| Reviews: Trustpilot, één uitgelicht plus zeven in een raster, carrousel op mobiel | Trustpilot 4,1 uit 5.814 reviews, 69% vijf sterren. Teksten licht gepolijst op spelling en zinsbouw, inhoud ongewijzigd. | Alleen de score tonen. |
| Chatwidget "Tessa" (youshouldask.ai) en Robin overgenomen | Staan op de huidige site. De scripts laden asynchroon; de widget verschijnt rechtsonder. Werkt alleen op domeinen die bij youshouldask.ai zijn toegestaan. | Eigen WhatsApp-widget. WhatsApp staat wel in de topbalk, de hulpsectie en de actiebalk. |
| Geen eigen bestelsysteem | Het is een pitch van de homepage; de webshop zelf (Magento) blijft. | n.v.t. |

## Beeld

Geen eigen beeld bruikbaar: tegeldepot.nl blokkeert downloads (Cloudflare) en de Instagram-collage draait via Flowbox. Alle foto's zijn Unsplash (licentievrij), gekozen als één familie: warm natuursteen, hout, mat zwart, messing, natuurlijk licht. Bronnen per bestand: `_bouw/stock/bronnen.md`. OG-beeld en app-icoon zijn gemaakt met Pillow (`assets/img/og.jpg`, `assets/apple-touch-icon.png`).

## Controle

- `keuring.mjs`: 105 fouten, allemaal "gebroken link" naar subpagina's die in pitchmodus bewust nog niet bestaan. Verder geen fouten. Waarschuwing "geen duidelijke knop in de hero" is onterecht: de hero heeft twee knoppen (`.knop-vol` en `.knop-lijn`).
- Browser, 1440 en 390 breed: geen horizontale scroll, hero-kop op twee regels, sectiekoppen op één regel (desktop), bullets allemaal één regel, bodytekst minimaal 16 px, tikdoelen 44 px op mobiel.
- Contrast: alle tekst op vlakke kleur haalt 7:1 (klein) of 4,5:1 (groot). Tekst over foto's (hero, categorietegels, stijlen, slotband) staat op een verloop van minimaal 60 procent navy; het meetscript ziet die foto's niet en meldt ze daarom als 1:1.
- DOM: ongeveer 1.350 elementen door de SVG-sprite, het tegelraster en de reviews. Pagina laadt zonder libraries; totaal ruim onder 1 MB.

## Draaien en uitrollen

```bash
node server.js            # http://localhost:4178
```

Of via de preview in de app: `tegeldepot-website` in `.claude/launch.json`.

Uitrollen naar GitHub Pages:

```bash
~/sites-deploy/publiceer.sh tegeldepot
```

Vercel: `vercel.json` staat klaar (cleanUrls).

## Inhoudelijke voorstellen en de demo-functies

Acht voorstellen staan uitgewerkt in `_bouw/voorstellen.md`. Vijf daarvan zijn op 8 december 2026 als werkende demo gebouwd, volledig in de browser (geen backend, geen echte bestellingen):

| Voorstel | Waar | Wat het doet |
|---|---|---|
| 4 Badkamersamensteller | `badkamer-samenstellen.html` (ook via "Shop de look" en de hulpmiddelen-sectie) | Vier stijlpakketten uit het echte assortiment, negen stappen, per stap wisselen, totaalprijs, "alles in de winkelwagen" met bevestiging, link naar de afspraakplanner. Data in `js/catalogus.js` (34 producten met foto, prijs, adviesprijs en link naar de listing). |
| 1 Combinatiecheck | stap Toilet in de samensteller | Reservoir en bedieningsplaat dragen een systeem (Sigma of Delta); past het niet, dan verschijnt een waarschuwing met de passende plaat als knop. |
| 5 Tegelcalculator en gratis stalen | stappen Vloertegels en Wandtegels | Lengte en breedte geven dozen (10% snijverlies, m² per doos uit de catalogus) en prijs; maximaal 3 gratis stalen, zichtbaar in het overzicht. |
| 2 Serviceportaal met onderdelenvinder | `service.html` (ook via de hulpsectie en de footer) | Ordernummer en postcode, product kiezen, soort melding, onderdeel aanklikken of foto's toevoegen, bevestiging. Demo-order met vier producten; onderdelenlijsten zijn voorbeelddata. |
| 6 Showroomkoppeling | labels "Te zien in Zeewolde/Meppel" op productkaarten, afspraakplanner als dialoog op de homepage en in de samensteller | Vestiging, dag (alleen open dagen, uit de echte openingstijden), tijdslot, foto's of plattegrond, naam en telefoon, bevestiging. Welke producten in welke showroom staan is voorbeelddata. |

De hulpmiddelen staan op de homepage in de sectie "Slimmer kiezen". Voorstellen 3 (levercheck), 7 (Tessa 2.0) en 8 (zakelijk portaal) zijn beschreven, niet gebouwd.

## Open punten (vóór livegang bevestigen of aanleveren)

1. **Productkaarten en samensteller** koppelen aan de Magento-catalogus, zodat prijzen, voorraad en levertijden live zijn (nu vastgezet op 8 dec 2026 in `js/catalogus.js`).
1b. **Voorbeelddata in de demo's**: welke producten in welke showroom staan, de onderdelenlijsten in het serviceportaal en de demo-order zijn aannames om de flow te tonen. Bevestigen of vullen vanuit hun systemen.
1c. **Compatibiliteitstabel** voor de combinatiecheck: nu alleen Sigma/Delta bij Geberit; uitbreiden met de leveranciersdata van Grohe, Hansgrohe, Hotbath, Brauer en BWS.
2. **Merklogo's** (Geberit, Grohe, Hansgrohe, Hotbath, Duravit, Villeroy & Boch, Brauer, Wiesbaden, BWS, Piet Boon, Douglas & Jones, Plieger, Ink, Lagoo, Gliss, HIPP, Boss & Wessing, Easydrain, VT Wonen, Bliss): nu als tekstloper.
3. **Showroomfoto's** van Zeewolde en Meppel, en de Instagram-foto's van #mijndroombadkamer (Flowbox-embed).
4. **Bedenktijd**: tijdens Black Friday noemde de site 60 dagen; op 8 december staat er weer 30 dagen. De site volgt nu 30 dagen.
5. **Laagste prijsgarantie**: staat als banner op de huidige homepage; de voorwaarden zijn niet gevonden. Bevestigen.
6. **Prijzen** in "Populair" zijn van 1 december 2026 (Black Friday-periode). Vervangen door de actuele feed.
7. **Openingstijden zondag**: de footer van tegeldepot.nl zegt 10.00-16.00, de showroompagina zegt gesloten. De site volgt de showroompagina.
8. **Socials**: Instagram @tegeldepot is bevestigd via #mijndroombadkamer; de Facebook-link is aangenomen (facebook.com/tegeldepot) en moet gecontroleerd worden.
9. **Chatwidget**: youshouldask.ai en Robin laden alleen op toegestane domeinen; na livegang het nieuwe domein toevoegen in hun dashboard.
10. **Fonts zelf hosten** (woff2 in assets/fonts) in plaats van Google Fonts.
11. **Subpagina's**: alle links in menu, categorieën, footer en knoppen wijzen naar pagina's die na akkoord gebouwd worden.
12. **Nieuwsbrief**: het formulier toont nu alleen een bevestiging; koppelen aan hun mailsysteem.
