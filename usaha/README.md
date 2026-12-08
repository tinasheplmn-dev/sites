# Usaha Boksen Tilburg: nieuwe website

Boksschool aan de IJskelderstraat 25 in Tilburg, gerund door de familie Tubalawony. Zes pagina's, platte HTML/CSS/JS, geen dependencies.

## Concept: fight night, 013
- **Kernbelofte:** bij Usaha leer je echt boksen in kleine groepen, met trainers die je zien en verbeteren. Kop: "Leer echt boksen".
- **Stijl:** zwart-wit oldskool, zoals gevraagd. Gebroken zwart (#0b0b0b) en krijtwit (#f2f0ea), krantenpapier (#e6e3da) als enige lichte vlak.
- **Accent (ronde 2, dec 2026, akkoord van de eigenaar op 8 dec):** gongmessing #cda45e, de kleur van de bel en van kampioensriemen. Spaarzaam: het accentwoord in koppen, sterren, de rondeklok, lijntjes en hover. Op krantenpapier de donkere variant #6b4a12. Wisselen kan op één plek: `--messing` en `--messing-diep` bovenin `css/style.css`.
- **Typografie:** League Gothic (de smalle kapitalen van oude bokasaffiches) en Libre Franklin (de klassieke krantengrotesk).
- **Elke sectie is een stuk uit de bokswereld:** kaartjes voor een gala (USP's), vier fotopanelen voor het aanbod (de foto's staan vast in beeld, geen pop-up), het rooster als programma, "in jouw hoek" voor de trainers, De Usaha Courant voor de reviews, een contactafdruk van de fotograaf voor Instagram.
- **Wow-moment:** de hero opent met de flitslamp van een persfotograaf; de kop stempelt erin. Rechts loopt een echte rondeklok van 3:00.
- **Signatuur onderweg:** de rondeklok linksonder. Elke sectie is een ronde die aftelt terwijl je scrolt, en bij elke nieuwe ronde tikt de bel.
- **Live info:** de chip in de hero zegt wanneer de volgende les is ("Vanavond les om 19.00 uur"), en in het rooster licht vandaag op.

## Pagina's
| Pagina | Doel |
|---|---|
| index.html | Alles in één oogopslag, naar gratis proefles |
| groepslessen.html | Wat je doet, abonnementen, rooster, FAQ |
| personal-training.html | Traject van 10 lessen, € 50 per les |
| over-usaha.html | De naam, pijlers, vier trainers, alle 22 ervaringen |
| boxinggear.html | Eigen gearlijn met prijzen, bestellen per e-mail |
| proefles.html | Proeflesplanner, contact, rooster, FAQ |

## Techniek
- Pagina's genereren: `node _bouw/bouw.mjs`. Rooster (`ROOSTER`), reviews (`R`), gear (`GEAR`) en contactgegevens staan bovenin dat bestand, één keer.
- **Proeflesplanner** (`proefles.html`, `js/proefles.js`): gegevens, les en moment, bevestigen, daarna "Mijn proefles" met agenda-bestand, route, verplaatsen, annuleren en een voorbeeld van de vier automatische mails. Lessen en tijden staan in `PLANNER` in `bouw.mjs` en komen uit het echte rooster. **Alleen de voorkant:** account en afspraak staan in de browser (localStorage), er gaan nog geen mails uit. Echt maken vraagt opslag op een server, een mailkoppeling en een lijst voor de trainers met wie er komt; de basis daarvoor is `mettafel-backend.js` uit de skill. De regel "Voorbeeld" onderaan de planner gaat dan weg.
- Alle knoppen "Gratis proefles" wijzen naar de planner; wie al een proefles heeft, ziet "Mijn proefles".
- Video: `assets/video/usaha-reel.mp4` (zwart-wit, 0,6 MB), speelt alleen als hij in beeld is.
- Motion: `css/motion.css` + `js/motion.js` (fail-open), site-eigen in `js/main.js`.

## Lokaal bekijken en uitrollen
```bash
node websites/usaha-website/server.js
```
Daarna http://localhost:8461. Uitrollen: map naar Vercel of Netlify (`vercel.json` staat erin).

## Beeld
Alles eigen beeld: de aangeleverde zip (Instagram-foto's, teamfoto, video) en de huidige site (hero's, portretten, productfoto's). Alles in één zwart-witbehandeling gezet. Geen stockbeeld.

## Keuring
`keuring.mjs`: 0 fouten. Browsermeting op alle pagina's (1440 en 390): geen horizontale scroll, tikvlakken op mobiel vergroot naar 44 px. Overgebleven meldingen zijn bewust: de rondeklok (verborgen zolang je in de hero bent) en verborgen elementen zoals het mobiele menu.

## Open punten (graag bevestigen voor livegang)
1. **Telefoonnummer:** de contactpagina zegt 06 19607632, de beleidspagina 06 15111997. Nu overal 06 19607632.
2. **Planner:** nu alleen de voorkant (zie Techniek). Wil Usaha hem echt gebruiken, dan sluiten we opslag en mails aan.
3. **Webshop:** de huidige site rekent gear af via Shopify. Op de nieuwe site bestel je per e-mail of na de les. Willen jullie online afrekenen houden, dan koppelen we de knoppen aan de Shopify-producten.
4. **Paddle sticks:** prijs niet gevonden, nu "prijs op aanvraag".
5. **Abonnementen:** inschrijfgeld, opzegtermijn en voorwaarden staan nergens. Graag aanvullen.
6. **Rooster:** er staan alleen tijden, geen lesniveaus. Is bijvoorbeeld 20.15 een gevorderdenles?
7. **Reviews:** 22 ervaringen uit de aangeleverde lijst. Van welk platform zijn ze, zodat we naar het profiel kunnen linken?
8. **Familie:** de site zegt "Kenny traint samen met zijn zonen". Graag even checken of dat zo goed staat.

## Ronde 2 (8 dec 2026)
- Pop-upfoto's bij het aanbod weg; het aanbod is nu vier fotopanelen.
- Alle titels op één regel (ook op mobiel), en letterlijker geformuleerd.
- Messing als accentkleur.
- Proeflesplanner ingebouwd.
- Hero-inhoud hoger in beeld; de foto is naar rechts geschoven zodat de titel niet over het gezicht valt.
