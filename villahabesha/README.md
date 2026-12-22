# Restaurant Villa Habesha

Nieuwe website voor Restaurant Villa Habesha, Eritrees-Italiaans familierestaurant aan de Orthenstraat 34-36 in Den Bosch. De site vervangt villahabesha.nl (WordPress/Divi).

- Live preview: https://tinasheplmn-dev.github.io/sites/villahabesha/
- Lokaal: `node server.js` (poort 9146), of via `.claude/launch.json` (naam `villahabesha`)
- Pagina's opnieuw opbouwen: `node _bouw/bouw.mjs` (alle html, `js/kaartdata.js`, sitemap, robots en vercel.json komen uit dit script en `_bouw/catalogus.json`)

## Concept
De kernbelofte: proef de echte Eritrese keuken, samen van één injera-schaal, bij moeder en dochter Villa en Leila. Het idee dat alles draagt is de **mesob**, de gevlochten mand waarop injera komt. Het rood-gele vlechtwerk loopt als band onder de kop, langs kaarten, het reserveerpaneel, het mandje en de uitgelichte review. Zie `_bouw/dossier.md`.

- Kleuren: warm donker (#170f0a, #211610) afgewisseld met papier (#f3e9dc), merkgeel #ffc72c als knopkleur (uit de huidige huisstijl), mesob-rood #c9402f.
- Letters: Parkinsans (koppen) en Inclusive Sans (tekst), lokaal als woff2.
- Header: full-bleed, vier wisselende foto's (doro, zigni, Villa in de keuken, de zaal), bewerkt op licht en schaduw.

## Pagina's
`index.html` (home), `menukaart.html` (volledige kaart, inklapbaar, met uitleg van vijf begrippen), `bestellen.html` (afhalen), `reserveren.html`, `verhaal.html`, `contact.html` (feesten, catering, groepen, FAQ), `privacy.html`, `en/index.html` (Engelse homepage met NL/EN-knop).

## Wat er nieuw is (powered by Mettafel)
1. **Reserveren online**: chatpaneel rechtsonder met personen (1-8), dagchips, tijden per half uur met live beschikbaarheid, wachtlijst als vinkje (standaard uit), bevestiging met agenda-bestand. Ook vast op `reserveren.html`. Groepen van 9+ gaan naar het formulier.
2. **Afhalen online**: kaart met zoeken en filters, mandje, afhaaltijd per kwartier (vanaf 16.30, minstens 30 minuten vooruit), bon met nummer, route en agenda. Betalen bij afhalen.
3. **Licht account op dit toestel**: naam en vorige bestelling worden (met vinkje) in de browser onthouden, met een knop "Bestel opnieuw" en "Wis mijn gegevens".
4. **Chatwidget**: één knop rechtsonder met Reserveer, Bestel, Menukaart en WhatsApp.
5. **Live openstatus** in de hero, vandaag gemarkeerd bij de openingstijden.
6. **Groepsaanvraag** voor feesten en catering op de contactpagina.

`server.js` is de Mettafel-backend (opslag in `_data/`, beheer op `/beheer?token=...`, route `/api/beschikbaarheid`). Op GitHub Pages draait geen server: daar vangt `js/demo-api.js` de aanroepen op en bewaart alles alleen in de browser. **Formulieren, reserveringen en bestellingen werken op de preview dus alleen als demo.**

## Keuzes (met alternatief)
- **Eén zwevende knop** rechtsonder die chat en reserveren combineert, in plaats van een losse chatknop naast een reserveerknop. Alternatief: twee knoppen.
- **Belnummer alleen als tekst**, geen belknoppen (horecaregel); WhatsApp wel als knop.
- **Lunch niet bestelbaar**: de lunchkaart staat op de site, maar de openingstijden beginnen om 16.00. Alternatief: lunch bestelbaar maken zodra de lunchtijden bevestigd zijn.
- **Engelse homepage** met twee Engelse reviews (Ella Willoughby, Arthur Miquel, vertaald uit het Frans) en vertalingen van drie Nederlandse.
- **Reviews**: vijf uitgebreide reviews op de homepage (Melinda Vogel uitgelicht) en drie korte citaten in de filmstrook, licht gepolijst; reviews zonder tekst zijn weggelaten. Score 4,9 zonder aantal in beeld (minder dan 20 reviews), wel met aantal in de JSON-LD. Knoppen naar alle reviews en Plaats een review.
- **Koppen** letterlijk en op één regel, ook op 390 breed.

## Beeld
Alle foto's komen van de huidige site (villahabesha.nl), lokaal opgeslagen als webp en bewerkt met sharp (gamma, iets warmer en helderder, meer diepte). Geen stockfoto's, geen AI-beeld. Gerechten zonder foto hebben een vak "foto volgt".

## Keuring
- `keuring.mjs`: 0 fouten. Waarschuwingen die blijven staan: README (nu aanwezig), `og.jpg` zonder webp (OG-beelden moeten jpg zijn), "geen knop in de hero" (vals alarm: het script stopt bij de eerste `</div>`, de knoppen staan er wel), geen JSON-LD op de privacypagina.
- Variatie: geel lijkt op 58 eerdere sites (het is hun eigen merkgeel), radius 3px veelgebruikt.
- Browser op 1440 en 375: contrast schoon, geen horizontale scroll, alle `[data-rev]` komen binnen met animaties aan, koppen op één regel.
- Gerepareerd na meten: contrast in de reviewsectie en het mandje, hero-kop over drie regels, te lange sectiekoppen op mobiel, te breed bestelraster op mobiel, chatknop zonder toegankelijke naam op mobiel, actiebalk onder de chatknop, ontbrekend veld `afhaaltijd` richting de server.

## Open punten (eigenaar)
1. **Restaurant Bagdad**: de site gaat ervan uit dat Villa Habesha op hetzelfde adres zit; nergens noemen we Bagdad. Bevestigen.
2. **Adres**: Google zegt Orthenstraat 34-36, de huidige site 36. Graag één schrijfwijze.
3. **Lunch**: de kaart heeft lunch, de openingstijden beginnen om 16.00. Zijn er lunchtijden?
4. **Prijs Asmara Sunset** ontbreekt op de huidige kaart.
5. **Capaciteit per tijdslot** (nu 20 gasten) en de **voorbereidingstijd voor afhalen** (nu minimaal 30 minuten) zijn voorbeeldwaarden.
6. **Logo**: alleen een klein png (300x50) bestaat. Een vectorlogo graag; tot dan staat het woordmerk in letters.
7. **Foto's**: van een aantal gerechten (lunch, dranken, enkele hoofdgerechten) is er geen foto.
8. **KvK-nummer en socials** ontbreken op de huidige site.
9. **Het BD-artikel** over Villa en Leila kon niet worden gelezen; alleen de kop is gebruikt (jaren gespaard voor het droomrestaurant).
10. **Doorverwijzingen (301)** van de oude adressen zijn nodig om Google-posities te houden: `/menu/` naar `/menukaart.html`, `/reserveren/` naar `/reserveren.html`, `/fotos/` naar `/verhaal.html`, `/over-ons/` naar `/verhaal.html`, `/contact/` naar `/contact.html`, `/privacyverklaring/` naar `/privacy.html`.
11. **Hosting**: voor echte reserveringen en bestellingen moet `server.js` draaien (met `BEHEER_TOKEN`); op GitHub Pages is het een demo.
