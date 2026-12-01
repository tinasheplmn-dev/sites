# Nevernorm website

Statische site, 5 pagina's: home, websitescan, over, contact (gratis concept) en privacy. Plus twee serverfuncties: de scan en het aanvraagformulier.

## Concept
Kleur tegenover grijs. De massa (halftone, beton, doorgestreept) is de norm; alles van Nevernorm is gespoten in Tagroze. Huisstijl volgt het brand book: Ultra, Archivo, Posterpapier, Asfalt, Tagroze, Risoblauw als detail. Zie `_bouw/dossier.md`.

## Draaien en aanpassen
- Preview: `node server.js` (poort 8262). De scan en het formulier draaien lokaal mee.
- De HTML wordt gegenereerd. Teksten, pakketten, vragen en het menu staan in `_bouw/bouw.mjs`. Na een wijziging: `node _bouw/bouw.mjs`.
- Uitrollen (statisch): `~/sites-deploy/publiceer.sh nevernorm`. Daar werken de scan en het formulier niet (geen server).
- Uitrollen met werkende scan: Vercel, net als TitleShot. Zet `GOOGLE_PLACES_KEY` als omgevingsvariabele (Places API (New) en PageSpeed Insights API aan). Voor het formulier en de chat: `RESEND_API_KEY` en `AANVRAAG_NAAR`.

## De hero
Lagen: papier (CSS), kop als echte tekst, massa, rebel. De kop wordt van links naar rechts onthuld met een masker en een voorbijtrekkende spuitnevel; de rebel komt omhoog en ademt licht; bij scrollen beweegt de massa trager dan de rebel. Alles in CSS met transform en opacity, zonder library. Bij "minder beweging" staat alles direct stil in beeld. Rebel en massa zijn WebP in drie formaten met srcset; de rebel en de fonts worden voorgeladen.

## De websitescan (`scan.html`, `js/scan.js`, `api/scan.js`)
- Invoer: bedrijfsnaam (suggesties van Google) of een webadres.
- Meet: snelheid, toegankelijkheid en techniek via Google PageSpeed (mobiel, met schermafbeelding); vindbaarheid en conversie door de homepage te lezen (titel, omschrijving, koppen, bedrijfsgegevens, sitemap, AI-zoekers, knoppen, formulier, bellen, WhatsApp, reviews, statistieken); Google-score en aantal reviews.
- Rapport: totaalscore, vier pijlers, de drie grootste lekken, alle bevindingen, en daarna het formulier voor een gratis concept binnen 3 dagen. De uitkomst gaat mee met de aanvraag.
- Niets is verzonnen: elke regel komt uit de meting. Een goede site krijgt ook gewoon een goede score.
- Veiligheid: alleen openbare webadressen (interne adressen worden geweigerd, ook na een doorverwijzing), limiet per bezoeker, de sleutel blijft op de server.

## De laadshow van de scan
Terwijl Google de snelheid meet (15 tot 40 seconden) loopt een prikbord vol met wat de scan echt vindt, als geplakte posters: het Google-profiel met score, foto's van het profiel, wisselende reviews, een kaart in huisstijl met de concurrenten in de buurt en de plek in Google voor "[soort] [plaats]", de homepage met beelden van de site, de gelinkte social media, en tot slot een filmstrip van hoe de site laadt. De telefoon links scrolt door een volledige schermafbeelding van de site. Bij een getypt webadres zoekt de scan zelf het bijbehorende Google-profiel (alleen bij een exacte match op de website). Social media: alleen kanalen die de site zelf linkt; raden op naam is weggehaald omdat dat een verkeerd account kon opleveren. Instagram geeft volgers en posts niet meer altijd vrij; dan toont de kaart alleen het account.

Kosten per scan: enkele centen extra aan Google (profiel met foto's en reviews, een zoekopdracht voor de buren, een kaartbeeld).

## De chat
Eigen widget, geen externe dienst. Geeft vaste antwoorden uit de pakketten en garanties en zegt eerlijk dat het automatische antwoorden zijn. Een vraag waar geen antwoord op is, wordt met naam en e-mail doorgestuurd via `api/aanvraag` (of per mail als die niet is ingesteld).

## Keuzes (en het alternatief)
- **Hoofdknop is de gratis scan**, niet "gesprek plannen": de scan is de ingang naar het gratis concept. Alternatief: "Plan een gesprek" als hoofdknop.
- **Kop "Jouw bedrijf boven de massa."** (keuze eigenaar, 1 december 2026). "Jouw bedrijf" in Tagroze, "boven de massa." in Asfalt: zo valt de roze spuitwolk van de rebel op de zwarte regel en blijft alles leesbaar. De tweede regel is ruim 11em breed, dus de maat volgt de kolombreedte om op twee regels te blijven (ongeveer 60 px op desktop, 30 px op een telefoon). "Never the norm." blijft de slogan in de footer en op Over.
- **Geen sectie met reviews of cases**: die volgen nog. De tweede knop gaat daarom naar de pakketten in plaats van naar "ons werk".
- **Marketingdiensten** staan alleen genoemd (lopende band, veelgestelde vraag); er was geen inhoud voor een eigen pagina.
- **Kaarten met harde schaduw en tape** in plaats van een verloop-omlijning: dat past bij de riso- en posterstijl van het merk.
- **Geen stockfoto's**: alleen de aangeleverde rebel en massa.
- **Logo**: het aangeleverde horizontale logo linksboven, in het mobiele menu en in de footer (lichte variant op donker, zelf afgeleid: asfalt wordt posterpapier). Favicon is het NN-monogram. Het logo staat als een component in `_bouw/bouw.mjs` (`LOGO` in de kop en footer).
- **Zwevende spuitwolk bij het laden** is weggehaald op verzoek; de kop wordt nog wel van links naar rechts gespoten.

## Verbeterronde 1 december 2026
- Kop "Never the norm." is nu gespoten: echte tekst met een SVG-verffilter (rafelige randen, overspray, spatjes), licht scheve letters en druipers. Roze kopwoorden elders krijgen een lichtere versie van hetzelfde filter.
- Subtitel: "Wij geven lokale ondernemers de slagkracht van grote merken", met de kern gemarkeerd.
- "Zo doet de massa het" herschreven; "Bij elke website inbegrepen" op een regel per punt.
- Spuitwolk opnieuw uitgesneden zonder spuitbus (zat in de wolk onderaan elke pagina en in de nevel achter de kop).
- Nieuw: leesvoortgang als roze spuitstreep onder het menu, diepte in de hero bij muisbeweging, zoeken op bedrijfsnaam vanaf de homepage (de scan start direct), pakketkiezer met drie vragen, en "Bewaar als pdf" bij het rapport.

## Werk en merken (`werk.html`, `merken.html`)
- Alle projecten en merken staan in één bestand: `_bouw/projecten.mjs`.
- **Live sites** (Eliandi, Van Dinther, Cycle Service, TitleShot) blokkeren frames (`X-Frame-Options`), dus daarvan tonen we schermafbeeldingen van de hele pagina. Bij hover (of vanzelf op touch) schuift de site door het browser- en telefoonframe. Vernieuwen: `node _bouw/schermen.mjs [sleutel]`, daarna `node _bouw/bouw.mjs`.
- **Sites in ontwikkeling** (Winners Circle, Rhythm Impact, Shankeys) draaien live in een frame (`js/werk.js`). Elke update op die sites staat hier dus vanzelf. Er staat geen link of adres op de pagina. Het frame laadt pas in beeld, is pas na een klik bedienbaar en heeft geen formulieren of pop-ups (sandbox). Op mobiel draait alleen het telefoonframe.
- **Gaat een site live?** Zet in `projecten.mjs` het adres bij `live` (met `domein`), haal `voorbeeld` weg, en draai `schermen.mjs` en `bouw.mjs`. Dan wordt het label "Recent" en komt er een link bij. Blokkeert de nieuwe site frames niet, dan kan hij ook live in een frame blijven.
- **Merken**: alleen TitleShot, in de eigen huisstijl van TitleShot (zwart en amber, eigen logo uit `titleshot-website`). Mettafel en Bookplate volgen.
- Homepage: nieuwe sectie "Recent werk" met de drie live projecten. Menu: Werk en Merken erbij, Websites eruit (die sectie staat direct onder de hero).

## Open punten
1. **E-mailadres en domein** zijn aannames: `info@nevernorm.nl` en `https://nevernorm.nl` (`MAIL` en `SITE` in `_bouw/bouw.mjs`, `MAIL` in `js/main.js`).
2. **Telefoon en WhatsApp** ontbreken, dus geen bel- of WhatsApp-knop. Met een nummer komt die erbij.
3. **Feedbackrondes**: de briefing zegt "drie revisierondes", de pakketten 1, 2 en 3. De site volgt de pakketten. Bevestig welke klopt.
4. **Cijfers** (50+, 2,9x, 800K, 4,8/5) zijn overgenomen uit de briefing. Op de site staat "klantscore"; zet er een bron bij zodra de reviews er zijn.
5. **Reviews, cases en logo** volgen nog.
6. **Bedrijfsgegevens** (KvK, btw, adres) ontbreken in de footer en de privacyverklaring. De privacyverklaring is een concept.
7. **Hosting na het eerste jaar** en bij Debut staat niet in de pakketten; de site zegt er daarom niets over.
8. **Live met werkende scan en formulier** vraagt Vercel met de sleutels hierboven.
9. **Werkzaamheden bij Winners Circle, Rhythm Impact en Shankeys** staan nu op "Webdesign". Klopt dat, of zat er meer bij?
10. **Klantscore**: alle reviews zijn 5 sterren volgens de opdrachtgever; de site toont nog 4,8/5 uit de briefing.

## Gecontroleerd
- Keuring (`keuring.mjs`): 0 fouten. Waarschuwingen: `massa-2172.webp` is 301 kB (alleen voor grote schermen), `og.jpg` is bewust jpg (deelbeeld).
- In de browser gemeten op 1440 en 375 breed: geen horizontale scroll op de vijf pagina's (een overloop van 4 pixels op Over is hersteld), koppen maximaal twee regels.
- Contrast: tekst op papier en asfalt is in orde. Tagroze op papier (2,9:1) wordt alleen voor grote kopwoorden gebruikt en Asfalt op Tagroze haalt 5,4:1; beide zijn merkkleuren uit het brand book.
- Getest: scan van begin tot rapport met echte Google-meting, weigering van interne adressen, suggesties op bedrijfsnaam, formuliervalidatie, pakketkeuze via de link, chat met vaste antwoorden.
