# Broodje Beekveld, nieuwe website

Broodjeszaak, Stoofstraat 6, 's-Hertogenbosch. Nieuwe site ter vervanging van
broodjebeekveld.nl, met een eigen bestelsysteem op de site zelf (wens opdrachtgever),
powered by Mettafel.

## Herbouw december 2026 (bestelflow, iconen, structuur)

Op verzoek van de opdrachtgever is de site in december 2026 opnieuw opgebouwd. Wat er
veranderde ten opzichte van de versie van september:

- **Signatuur: de blauwe balietegel.** Elk icoon staat nu in een eigen tegel (`.tegel`:
  donkerblauw geglazuurd, wit op donkere vlakken, `.groot` bij de kaarten, met cijfer als
  het een stap is). Geen vinkjes en geen standaard bullets meer: elke bullet heeft een
  eigen icoon dat laat zien wat er staat (schiacciata, tas, klok, blad, koksmuts, pinpas).
  De iconen staan in `assets/iconen.svg` (22 nieuwe symbolen).
- **Header home.** Eén foto van Emma over de volle breedte (`hero-emma.webp`, op telefoon
  `hero-emma-smal.webp` boven de tekst), kop op twee regels ("Het beste broodje / van Den
  Bosch"), drie bullets in één kolom, twee grote knoppen en twee bewijs-chips (Google 5,0
  uit 33 reviews, Bossche Buik). Direct daaronder een feitenbalk: open of dicht op dit
  moment, eerste afhaaltijd, adres en de bestelknop.
- **Structuur home**, van boven naar beneden: waarom (drie USP-kaarten met foto en
  gradient-rand), de zes broodjes als naamkaarten (letter van de familienaam als tegel,
  prijs, "Voeg toe" dat het broodje meteen in het mandje legt), appelkoek en koffie, zo
  werkt bestellen (drie stappen met een voorbeeldbon), reviews (scorebord met Google-icoon
  plus een rail met acht reviews), Emma, en de afsluiter "Sla de rij over".
- **Subpagina's** kregen een eigen kop met foto, één regel titel en eigen bullets.
  Catering heeft drie stapkaarten; contact toont live of de zaak open is.
- **Menu in één woord**: Menu, Catering, Verhaal, Contact.
- **Bestelflow opnieuw gebouwd**, zie "Het eigen bestelsysteem" hieronder.
- **Geen stockfoto's.** De derde USP-kaart ("Steeds een nieuwe kaart") toont geen foto maar
  een menubord met de zes broodjes van de kaart van nu, met prijs. Het bord komt uit
  `_bouw/menu.json` en wisselt dus mee met de kaart. (De tomatenfoto die er eerst stond
  paste niet en is op verzoek van de opdrachtgever verwijderd, 7 dec 2026.) Al het beeld
  is van Emma zelf.

Keuzes die je kunt omdraaien: de reviewrail toont acht van de 26 aangeleverde reviews
(alternatief: allemaal, dan wordt de sectie lang); het maximum per kwartier staat op zes
bestellingen (zie open punten).

## Concept

Wit met donkerblauw (wens opdrachtgever), fris en appetijtelijk. Het ene idee: elk broodje
is familie. De broodjesnamen (Lies, Hendrik, Boedie, Leen, Trees, Dorus) staan centraal,
met Emma's familieverhaal als rode draad. Signatuur: het inpakpapier (kaarten met het
B-stempel) en de blauwe tegelrand van de balie.

- Kleuren: wit #fdfdfc, logoblauw #233751, tweede blauw #20396e, lichte blauwgrijs #eef2f7.
- Typografie: Young Serif (display, warm) + Work Sans (body, het bestaande merkfont),
  beide zelf gehost en gepreload.
- Vijf pagina's: home, menu (met bestellen), kantoor & events, mijn verhaal, contact.
- Hero home: één grote foto over de volle breedte (hero-emma.webp, plus een smalle
  uitsnede voor telefoons, beide gepreload) met donkerblauwe gloed zodat kop en knoppen
  7:1 halen. Kop op twee regels, drie voordelen als bullets met elk een eigen tegel-icoon.
- Hero-kop (keuze eigenaar, sept 2026): "Het beste broodje van Den Bosch". De claim wordt
  direct onder de bullets onderbouwd met de echte bron (bewijsregel): broodje Dorus is
  door Bossche Buik uitgeroepen tot beste allround broodje van Den Bosch, plus 5,0 uit
  33 Google-reviews. Title en meta van de homepage beginnen met de zoekterm
  ("Broodjeszaak in Den Bosch") en noemen het Bossche Buik-oordeel één keer, met bron.
  Het familie-concept blijft de signatuur van de site (namen, verhaal, inpakpapier),
  maar draagt de hero niet meer.
- Bullets sitebreed: alleen klantvoordelen, elk op één regel op 390. De verhaal-sectie
  op de home kreeg daarom drie voordelen (horeca-vakmanschap dat je proeft, vers belegd
  waar je bij staat, meedenken bij allergie of intolerantie, alle drie hard uit dossier
  en reviews); de feature-feiten (Kruisstraat, Portugal, mei 2026, familienamen) staan
  nu in de lopende tekst van die sectie en op verhaal.html. De catering-stappen zijn
  ingekort tot één regel per bullet, met de details in een zin eronder.
- Topbalk op elke pagina: plaatsende zin links, 5,0 met 33 Google-reviews en het klikbare
  telefoonnummer rechts (cijfers uit het dossier, gezien 31-08-2026).
- Zwevende WhatsApp-knop rechtsonder voor vragen en support ("Vraag over je bestelling of
  allergie? App ons gerust."); geen chatbot, geen externe dienst. Bestellen gaat niet via
  WhatsApp maar via het eigen systeem. Op mobiel wijkt de widget voor de actiebalk en
  verdwijnt hij zodra het mandje in beeld is.
- Menukaart per categorie inklapbaar (details, fail-open: zonder JavaScript alles open;
  met JavaScript alleen de broodjes open). Ankerlinks klappen hun categorie open.

## Motion en diepte

Gebouwd op het recept uit `assets/motion.css` en `assets/motion.js` van de skill
(geïntegreerd in `css/style.css` en `js/main.js`, getrimd tot wat de site gebruikt):

- Elke sectie komt bij het scrollen omhoog zweven (28 px, 600 ms), tekstblokken en
  rasters met een stagger van 70 ms per kind (`data-rev`, `data-stagger`).
- Hero-opening binnen de eerste seconde: kop, bullets en knoppen 90 ms na elkaar, de foto
  zoomt in 9 s heel licht uit.
- Beeldkaders: een papier-plaat (het inpakpapier) schuift achter de foto vandaan, de foto
  zweeft er los boven met een zachte schaduw (lage alpha, ver uitlopend) en een trage
  zweefbeweging van 7 tot 8 px. Het bewijs voor de hero-claim (Dorus, beste allround broodje volgens Bossche Buik)
  staat als chip in de hero en als label op de naamkaart van Dorus.
- Hover op alles wat klikbaar is: kaarten 4 px omhoog met diepere schaduw, knoppen 2 px,
  pijlen 3 px mee, navigatielijn die uitrolt.
- Het ene scroll-gekoppelde signatuur-effect: **de tegelrand die meeloopt**. Onder de
  vaste balk vult een rand van blauwe tegels zich tegel voor tegel naarmate je verder
  scrolt (`.tegelvoortgang`, gestuurd door `--scroll`). Dezelfde tegelrand tekent zich als
  divider onder elke hero zodra hij in beeld komt.
- Alles fail-open: verbergen alleen achter `html.js:not(.klaar)`, vier vangnetten in
  main.js, en `?foto=1` zet alles statisch. Bij `prefers-reduced-motion` draait de
  fade-variant (blok 12 uit de skill): reveals worden zachte fades zonder verplaatsing,
  zwevende beeldkaders, de herozoom en de scroll-gekoppelde tegelvoortgang staan stil,
  en het mobiele menu fadet in plaats van te schuiven.
  Geen scroll-hijacking, geen aangepaste cursor, geen libraries.

## Het eigen bestelsysteem (powered by Mettafel)

Bestellen voor afhalen gebeurt volledig op de site. Betalen bij het afhalen.

Aan de voorkant (`js/bestellen.js`, opnieuw gebouwd in december 2026):
- Zonder JavaScript is de kaart volledig leesbaar met prijzen en staat er een gewone
  belknop ("Bel om te bestellen").
- Elk item heeft één knop "Voeg toe"; na de eerste tik wordt dat een teller (min, aantal,
  plus) en kleurt de kaart mee. Vanaf de homepage legt "Voeg toe" op een naamkaart het
  broodje direct in het mandje (`menu.html?voeg=<id>#bestellen`).
- Op desktop staat het mandje rechts als kassabon die meeloopt (aantallen, totaal, knop
  "Kies je afhaaltijd"). Op telefoon is het een balk onderaan met aantal en totaal.
- Categorietabs bovenaan de kaart (blijven staan bij het scrollen) springen naar de groep
  en klappen hem open.
- Afrekenen in drie stappen met een voortgangsbalk:
  1. mandje controleren (alleen op telefoon; op desktop is de bon dat al);
  2. dag kiezen (vandaag als het nog kan, anders de volgende open dagen) en daarna een
     afhaaltijd uit knoppen per kwartier (10.15 tot 14.45, minimaal 20 minuten vooruit).
     Kwartieren die vol zitten zijn doorgestreept. Daaronder naam, telefoonnummer en een
     opmerking (allergie, wens). Vinkje "Onthoud mijn naam en nummer op dit apparaat":
     alleen dan worden die gegevens bewaard (localStorage), anders niet;
  3. bevestiging als kassabon met bestelnummer, afhaaltijd, een knop "Zet in je agenda"
     (.ics), de route en WhatsApp voor vragen.
- Het mandje blijft staan bij een herlaad (sessionStorage). Fouten van de server staan in
  gewone taal bij het veld; valt de server weg, dan staat er een belknop.
- Openingstijden, eerste en laatste afhaaltijd, stapgrootte en marge staan op één plek:
  `ZAAK` bovenin `_bouw/bouw.mjs`. De open-status in de hero, de feitenbalk, het contact
  en de afhaaltijden volgen daar allemaal uit.
- Op een statische host (GitHub Pages) vangt `js/demo-api.js` de aanvragen op in de
  browser, zodat de flow te tonen is; er komt dan geen bestelling bij Emma binnen.

Aan de achterkant (`server.js`, kopie van het Mettafel-backendpatroon, geen dependencies):
- `GET /api/afhaaltijden?datum=JJJJ-MM-DD` geeft per kwartier hoeveel bestellingen er al
  staan en het maximum (`MAX_PER_KWARTIER`, standaard 6). Is een kwartier vol, dan weigert
  de server een nieuwe bestelling op dat tijdstip (409) en vraagt de site om een andere tijd.
- `POST /api/bestelling` ontvangt `{naam, telefoon, afhaaltijd, afhaaldatum, tijd, opmerking,
  regels:[{naam, aantal, prijs, opties}], totaal}`, controleert de verplichte velden en het
  telefoonnummer, rekent het totaal zelf na en geeft `{ok, id, status, afhaaltijd}` terug.
  Nummering `B-2026-0001` en verder. Opslag in `_data/bestelling.json` (staat in .gitignore).
- `GET /beheer?token=...` is de beheerpagina voor Emma: nieuwste bovenaan, afhaaltijd
  groot links, naam met klikbaar telefoonnummer, bestelregels met aantal en prijs, totaal,
  opmerking geel gemarkeerd (allergie!), één knop per status (nieuw, bevestigd, klaar,
  afgehaald, geannuleerd). Tabs Open / Klaar / Alles, ververst elke 30 seconden, piept en
  telt in de tabtitel bij een nieuwe bestelling.
- Optioneel een melding naar de eigenaar: zet `MELDING_URL` (webhook, ontvangt JSON met de
  bestelling). Zonder die instelling werkt alles gewoon, alleen zonder push.
- Volgende stap als de eigenaar dat wil: online betalen (Mollie) en een bevestigingsmail.
  De flow is daarop voorbereid, maar bewust niet gebouwd (kosten, en betalen bij afhalen
  past bij de zaak).

Kaart aanpassen: `_bouw/menu.json` (namen, beleg, prijzen, labels, kaartdatum), daarna
`node _bouw/bouw.mjs`. De bestelknoppen volgen automatisch.

## Bouwen en draaien

- `node server.js` en open http://localhost:8112 (in .claude/launch.json als `beekveld-website`).
  Beheer lokaal: http://localhost:8112/beheer?token=beekveld (standaardwachtwoord, alleen lokaal).
- Pagina's genereren: `node _bouw/bouw.mjs` vanuit de projectmap. Wijzig nooit de
  output-HTML rechtstreeks; de templates staan in `_bouw/paginas/`.
- Beeldcrops opnieuw maken: `sh _bouw/beeld.sh` (sips, ffmpeg en cwebp).
- Controle: `node ~/.claude/skills/website-bouwen/scripts/controle.mjs .`

## Uitrollen

Het bestelsysteem draait op `server.js` en heeft dus een **Node-host** nodig (Railway,
Render, Fly.io of een VPS), geen puur statische host zoals Vercel of Netlify. Daarom is
`vercel.json` verwijderd. Stappen:

1. Zet de map op een Node-host met startcommando `node server.js`. De host geeft `PORT`
   mee; de server leest die.
2. Zet de omgevingsvariabelen:
   - `BEHEER_TOKEN` (verplicht): het wachtwoord voor de beheerpagina. Kies een lange,
     willekeurige tekst.
   - `MAX_PER_KWARTIER` (optioneel, standaard 6): hoeveel bestellingen Emma per kwartier
     aankan.
   - `MELDING_URL` (optioneel): een webhook-URL (bijvoorbeeld Make, Zapier of een eigen
     endpoint) die bij elke nieuwe bestelling een JSON-bericht krijgt.
3. Zorg dat `_data/` op een blijvende schijf staat (Railway/Render: een volume koppelen
   op `/app/_data`), anders zijn bestellingen weg bij een herstart of nieuwe uitrol.
4. Koppel het domein broodjebeekveld.nl aan de host.

Zo komt Emma bij de bestellingen: open `https://www.broodjebeekveld.nl/beheer`, vul het
wachtwoord (`BEHEER_TOKEN`) in en zet de pagina op de telefoon of de tablet achter de
balie op het beginscherm. De pagina ververst zichzelf en piept bij een nieuwe bestelling.

## Bronnen en beeld

- Teksten: de huidige site (volledig uitgelezen; Emma's verhaal grotendeels verbatim),
  de Lightspeed-kaart, en het reputatie-onderzoek (Google 5,0 bij 33 reviews,
  Bossche Buik "beste allround broodje" voor Dorus, Barts Boekje, alle gezien 31-08-2026).
- Reviews: aangeleverd door de opdrachtgever (26 stuks); ze komen overeen met de echte
  Google-reviews. De broodjesnamen in reviews kloppen: Trees en Dorus staan op de huidige
  kaart, Sloppy Bob/Moos/Sien waren van een eerdere kaartrotatie.
- Beeld: professionele fotoserie van de huidige site (Emma, appelkoek, espresso,
  inpakpapier, gevel, raamlogo), lokaal als webp. De beelden naast korte tekstblokken zijn
  bijgesneden naar 4:3, naast de lange verhaalteksten naar 4:5, zodat er geen gaten
  ontstaan tussen tekst en knop (`_bouw/beeld.sh`). Logo: originele transparante PNG's.

## Fouten van de oude site die zijn hersteld

- De belknop belde placeholder-nummer 0101234567; nu overal tel:+31627167705.
- De Instagram-link wees naar één post; nu naar het profiel @broodjebeekveld.
- De menukaart-omschrijvingen stonden in Times New Roman (onbedoeld); nu in het designsysteem.
- De Lightspeed-bestelmodule stond op "Online ordering paused"; vervangen door het eigen systeem.
- Elke pagina heeft nu eigen SEO-titels, meta's, JSON-LD (Restaurant + score + OrderAction) en sitemap.

## Keuring

December 2026, na de herbouw:
- keuring.mjs (techniek, tekst, SEO): alles schoon, 0 fouten.
- Gemeten op 390 breed, alle vijf de pagina's: geen horizontale scroll, hero-kop op twee
  regels, alle andere koppen op één regel, bullets op één regel, geen tikdoel kleiner dan
  44 px, geen kapotte beelden. Gerepareerd tijdens de controle: drie koppen die op 390
  braken (ingekort), de WhatsApp-knop die over de hero-knop viel (wijkt nu tot de
  actiebalk er is), te kleine tikdoelen in de topbalk en het afrekenscherm dat linksboven
  stond in plaats van in het midden.
- Bestellen getest in de browser en met curl: mandje, bon, dag en tijd kiezen, verplichte
  velden, bestelling geplaatst (B-2026-0001), agenda-bestand, zes bestellingen op één
  kwartier geaccepteerd en de zevende geweigerd (409), vol kwartier doorgestreept in het
  scherm, deeplink vanaf de homepage. De testbestellingen zijn daarna gewist.
- Eerder (september) getest en ongewijzigd: beheerpagina, statuswissel, 401 zonder token,
  /_data en /_bouw geblokkeerd.

## Open punten voor de eigenaar

1. WhatsApp aangenomen op 06 27 16 77 05 (nu alleen voor vragen); bevestigen dat daar
   WhatsApp (Business) op zit.
2. Hosting kiezen (Railway, Render of Fly) en `BEHEER_TOKEN` zetten; zie Uitrollen.
3. Wil Emma een melding per bestelling (mail, WhatsApp, Slack)? Dan `MELDING_URL` koppelen.
4. Kaartdatum bijhouden: de kaart is van augustus 2026 en wisselt elke twee maanden
   (aanpassen in _bouw/menu.json, veld "kaartdatum").
5. Afhaaltijden staan op 10.15 tot 14.45 in kwartierstappen, minimaal 20 minuten vooruit,
   maximaal zes bestellingen per kwartier. Dat maximum is een aanname: vraag Emma hoeveel
   ze aankan en zet `MAX_PER_KWARTIER` op de host. Tijden en marge: `ZAAK` in _bouw/bouw.mjs.
6. KvK- en btw-nummer stonden nergens; aanleveren voor de footer is netjes.
7. Google-profiel mist het telefoonnummer; even toevoegen in Google Business.
8. Review van "Niels Veltman" noemt "Broodjes Dorus" als zaaknaam; niet geplaatst.
9. Prijzen zijn een momentopname van 31-08-2026; de reviewscore in de topbalk (5,0 bij 33)
   ook (staat op één plek, in _bouw/bouw.mjs).
10. De homepage toont acht reviews; de keuze is in `REVIEWS` in _bouw/bouw.mjs te wijzigen.
