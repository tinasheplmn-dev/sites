# Louwman Schilderwerken

Nieuwe website voor louwmanschilderwerken.nl. Platte HTML, CSS en JavaScript, gegenereerd met `_bouw/bouw.mjs`. 22 pagina's.

## Het concept: de kantlijn
Hun eigen zin "mensen die trots zijn op een strakke kantlijn" is de as van de site. Strak schilderwerk dat jaren mooi blijft, omdat de voorbereiding klopt.

- **Kop:** "Strak geschilderd, jaren mooi." Twee regels, de belofte in messing.
- **Wow-moment:** de headerfoto gaat open achter een gouden kantlijn die van links naar rechts over het beeld loopt, alsof er afplaktape wordt weggetrokken. Daarna komen kop, voordelen en de offerte-aanvrager omhoog. Hetzelfde effect zit op elke subpagina-kop.
- **Signatuur door de site:** beeld komt binnen achter dezelfde gouden lijn; een messing haarlijn scheidt alles; kaarten hebben een "doorsnede" van drie verflagen (grond, voorlak, aflak).
- **Werkwijze "Laag voor laag":** vier kaarten die over elkaar heen stapelen bij het scrollen, met een strook die per stap een laag dikker wordt.
- **Projecten:** twee filmstroken met hun eigen werk die tegen elkaar in schuiven.

**Kleur:** nachtblauw #0D1729, Louwman-blauw #16284A, messing #C9A25B, messing licht #E2CC98, kalkwit #F2F3EF. Het blauw en goud van de oude site zijn behouden, maar dieper en strakker: goud staat nooit meer als tekst op wit (te weinig contrast), alleen op donker of als knopvlak.
**Type:** Brygada 1918 (ambachtelijke serif uit 1918) voor koppen, Wix Madefor Text voor tekst. Bijna scherpe hoeken (2 px) overal.

## Pagina's
- `index.html` met de offerte-aanvrager in de header (3 stappen) en USP-bullets met eigen iconen
- `diensten.html` plus `schilderwerk`, `spuitwerk`, `behangwerk`, `houtonderhoud`, `reparatie`
- `projecten.html`: alle 24 projectfoto's, filterbaar op soort werk
- `werkgebied.html` en 9 plaatspagina's (`schilder-uden.html` enz., met de eigen tekst per plaats van de oude site)
- `over-ons.html`, `werken-bij.html` (met sollicitatieformulier), `offerte-aanvragen.html`, `contact.html`

## Bekijken en uitrollen
```bash
node websites/louwman-website/server.js
```
Daarna http://localhost:9090 (ook geregistreerd als `louwman` in `.claude/launch.json`). Na een wijziging in `_bouw/data.mjs` of `_bouw/bouw.mjs`: `node _bouw/bouw.mjs`. Beeld opnieuw maken: `python3 _bouw/beeld.py`.
Uitrollen: map naar Vercel; `vercel.json` stuurt de oude adressen (`/diensten/spuitwerk`, `/schilder/uden`) door naar de nieuwe pagina's. `.vercelignore` sluit `_bouw` uit.

## Keuzes (en het alternatief)
- **Offerte zonder backend:** de 3-stapsaanvraag (klus, startmoment, gegevens) zet een net bericht klaar in WhatsApp of in de mail. De oude site had foto-upload in het formulier; dat kan alleen met een server. Nu vragen we foto's na te sturen in WhatsApp. Alternatief: een eigen aanvraagsysteem met foto-upload en beheerpagina (Mettafel). Niet gebouwd zonder akkoord.
- **WhatsApp-widget** rechtsonder op elke pagina, met een korte uitnodiging en "Chat openen". Op mobiel neemt de vaste actiebalk (Bellen, App, Offerte) dat over.
- **Je-vorm** in plaats van de u-vorm van de oude site, volgens de schrijfregels. Terugdraaien kan in `_bouw/data.mjs` en `bouw.mjs`.
- **Logo:** het ronde embleem van de oude site is op kleine maat onleesbaar en oogt als AI-beeld. Ik heb een woordmerk met een L-monogram gemaakt (één component, `logo()` in `bouw.mjs`), in één keer te vervangen door een definitief logo.
- **Projectfoto's** komen van de oude site (eigen werk). Vijf dubbele foto's en twee AI-plaatjes (behangwerk, houtrot) zijn eruit.
- **Stockbeeld** komt van Pexels, één familie (daglicht, wit tenue, Hollandse gevels). Nooit gepresenteerd als eigen project of team. Zie `_bouw/stock/bronnen.md`.
- **Plaatspagina's:** alleen de 9 plaatsen met eigen tekst. De oude site had 432 bijna-gelijke sjabloonpagina's; die zijn vervangen door het werkgebied met alle 72 plaatsen.
- **Reviews:** score 5,0 met sterren; het aantal (10) staat niet zichtbaar, wel in de structured data. De drie reviews op de oude site staan er letterlijk.

## Wat de keuring meldde en wat ik repareerde
- Hero-foto was 554 kB: teruggebracht naar 264 kB.
- Koppen over twee regels (reviews, sollicitatie, offerteblok): ingekort tot één regel, ook op 375 breed.
- Bullets die op mobiel over twee regels liepen: ingekort; de lange dienstlijsten zijn nu regels met haarlijnen in plaats van bullets.
- Tikdoelen onder 44 px (footer, topbalk, regio-links): vergroot.
- Te kleine tekst (labels onder 16 px): opgehoogd; letterspatiëring koppen op 0 gezet (serif).
- Topbalk scrolde weg: hij blijft nu samen met het menu staan op desktop.
- Blijft staan (bewust): OG-beeld is jpg (social media), het DOM-aantal op de homepage is ruim 1.000 door de twee formulierstappen en filmstroken.
- Contrast: 0 meldingen op alle gemeten pagina's, 1440 en 375 breed. Geen horizontale scroll.

## Open punten voor de eigenaar
1. **Bedrijfsnaam:** de oude site zegt "Louwman Schilderwerk", logo, domein en Instagram zeggen "Schilderwerken". Op de site staat nu Schilderwerken.
2. **Adres:** de oude site schrijft "Abdlijnlaan 134"; het schildersregister "Abdijlaan 134". Ik gebruik Abdijlaan. Graag bevestigen, en exact gelijk houden aan het Google-profiel.
3. **Cijfers:** "8 vakspecialisten in vaste dienst" en "150 projecten per jaar" komen van de tellers op de oude site. Klopt dat?
4. **Keurmerken:** VCA-gecertificeerd en erkend leerbedrijf staan erin zoals op de oude site. Een certificaatnummer of SBB-vermelding maakt het sterker.
5. **Garantie:** de oude site noemt geen termijn. Een concrete termijn (bijvoorbeeld in jaren) is een sterk verkoopargument; geef hem door als die er is.
6. **Reviews:** op Google staan 10 reviews, op de site 3. Stuur de andere 7 door of geef toestemming om ze over te nemen. De spelling van de namen (Amer Qutich, Amar Emad, Amine Nahi) komt uit de code van de oude site.
7. **Prijzen:** nergens prijzen. Een paar vanaf-prijzen (per kozijn, per m² latex) halen bezoekers sneller over de streep.
8. **Openingstijden en KvK** ontbreken nog (footer en Google).
9. **Foto's van het team en eigen werk in hoge resolutie:** de projectfoto's zijn telefoonfoto's (tot 1920 px). Een fotoshoot van de ploeg aan het werk zou het stockbeeld in de koppen kunnen vervangen.
10. **Logo:** een definitief logo als SVG past direct in `logo()`.
11. **Formulieren** werken via WhatsApp en mail en hebben geen server nodig. Op GitHub Pages werkt dat dus gewoon.
