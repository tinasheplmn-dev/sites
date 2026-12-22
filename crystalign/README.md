# Tandarts Crystalign: nieuwe website

Live: https://tinasheplmn-dev.github.io/sites/crystalign/
Bron: `websites/crystalign-website/` · gebouwd met `node _bouw/bouw.mjs` (vanuit deze map).
Lokaal bekijken: `node server.js` (poort 9160).

## Concept
**Kernbelofte:** facings die eruitzien als je eigen tanden, gemaakt door je eigen keramist in het lab naast de behandelkamer, bij een complete tandartspraktijk waar je direct terechtkunt.

**Signatuur: de facet.** De afgeschuinde hoek komt uit het logo (een C van driehoekjes) en zit op kaarten, beelden en de knoppen van de schuifregelaars. Daarbij een kristalglans die één keer over de kop trekt, een voor/na-schuif met een facetgreep en een Instagram-wand in vier kolommen die op scroll tegen elkaar in schuiven.

**Kleur:** betonwit en grafiet zoals het interieur, diep kristalmint (#174c44) voor tekst en knoppen op licht, licht kristalmint (#cfeee5) alleen op donker, champagne (#cda85a) voor de hoofdknoppen. Afgeleid van de oude site: zwart en wit, goud (#d5a848, te licht voor tekst) en het mint uit het logo.
**Letters:** Readex Pro (koppen) en Reddit Sans (tekst), lokaal als woff2.

## Pagina's
- Handgeschreven: home, facings, behandelingen, tarieven, praktijk (team, huisreglement), contact (inschrijven, spoed, afspraak verzetten, vragen), kennisbank.
- Gegenereerd uit de letterlijke teksten van de oude site (`_bouw/bron/tekst/`): de tien behandelpagina's, spoed, de Engelse pagina en acht blogartikelen. Zelfde slugs als de oude site, dus oude links blijven werken. `vercel.json` stuurt de opgeheven pagina's (mijn-afspraak, inschrijven, team, blog enz.) met een 301 door.

## Wat er nieuw is
1. **Facings-calculator** (home, facings, e-max-facings): kies E.max of composiet en het aantal tanden, en je ziet direct het bedrag, de termijnen, de levensduur en het aantal afspraken.
2. **Voor/na-schuif** met drie echte resultaten van de oude site (Selin, Yari, Rana).
3. **Live spoedwijzer**: tijdens openingstijden "bel de praktijk", daarbuiten de Tandartsenpost010. De openstatus staat ook in de topbalk, de hero en de chat.
4. **Chatwidget** rechtsonder: snelle knoppen (online afspraak, inschrijven, spoed, kosten facings, bellen) en een vraagveld dat een mail opstelt. Geen WhatsApp, want er is geen 06-nummer bekend.
5. **Instagram-wand** met twaalf echte posts; elke tegel linkt naar de post.
6. Reviews: één uitgelichte plus vier, knoppen naar alle 105 reviews en "Plaats een review".

## Keuzes (met alternatief)
- **"Je" in alle nieuwe teksten, "u" in de overgenomen behandelteksten.** De overgenomen pagina's zijn letterlijk overgenomen (alleen fouten en tegenstrijdigheden eruit). Alternatief: alles omzetten naar je, of alles in u houden.
- **Hero-kop "Natuurlijke facings uit ons eigen lab"**: facings zijn het grootste deel van het werk (Instagram, reviews). Alternatief: een algemene tandartskop met facings als tweede.
- **E.max-prijs € 437,58 per tand** uit de Instagram-post van mei 2026, met "2 termijnen". Alternatief: alleen het NZa-tarief R79 (€ 333,80 exclusief techniekkosten), dat ook op de tarievenpagina staat.
- **Annuleren: 48 uur** zoals in het huisreglement. De oude pagina "Afspraak wijzigen" zei 24 uur.
- **Betalen: aan de balie, zelf indienen** (huisreglement en betaalpagina). De oude spoedpagina zei dat de nota naar de verzekeraar gaat; die tekst staat er nog letterlijk in, zie open punten.
- **Geen privacypagina**: de oude verklaring gaat over de vorige praktijk aan de Laan op Zuid.

## Beeld
Alles van de praktijk zelf: de professionele foto's van juni 2025 (praktijk, lab, team) en de voor/na-paren van de oude site. Bewerkt met sharp (iets lichter en een tikje minder verzadigd, zodat alles bij elkaar past) en opgeslagen als webp. Het logo is vrijstaand gemaakt uit de PNG en liggend gezet (`_bouw/logo.mjs`). Instagram-tegels zijn schermopnamen van het openbare profiel. Geen stockfoto's en geen AI-beeld.

## Keuring
- `keuring.mjs`: 0 fouten. Eén waarschuwing over "geen knop in de hero" is een valse melding: het script leest alleen tot de eerste `</div>` (het fotovak), terwijl de hero twee grote knoppen heeft.
- Browsermeting met contrast.js en meten.js op alle 27 pagina's, op 1440 en 390 breed, met animaties aan: contrast overal in orde, niets blijft verborgen, geen horizontale scroll. Wat blijft staan: "3 onzichtbare blokken" is het dichte mobiele menu, "te kleine tikdoelen" zijn tekstlinks midden in een alinea (WCAG zondert die uit), en op artikelpagina's hebben niet alle secties eigen padding omdat de artikeltekst één sectie is.

## Open punten voor de praktijk
1. **Telefoonnummer:** de oude site noemt op meerdere pagina's ook 010-820 97 84. Overal staat nu 010 30 30 374. Klopt dat?
2. **E.max-prijs** € 437,58 per tand (Instagram, mei 2026): is dit nog actueel en inclusief techniekkosten?
3. **Tarieven** zijn de NZa-maximumtarieven van 2025. Graag de tarieven van 2026 aanleveren.
4. **Betalen bij spoed:** de spoedpagina zegt dat de nota naar de verzekeraar gaat, de rest van de site zegt betalen aan de balie. Wat klopt?
5. **Annuleren:** 24 of 48 uur van tevoren?
6. **Openingstijden:** de oude site noemt op een paar plekken woensdag tot 18.00 uur, zaterdag open en "6 days a week". Die zinnen zijn weggehaald; overal staat nu ma t/m do 08.00-17.00.
7. **Privacyverklaring** opnieuw laten opstellen voor Crystalign, met KvK- en AGB-nummer (staan nu nergens).
8. **Instagram-link:** de oude site linkte naar @crystalign_clinic, het actieve account is @crystalign_nl. Bevestigen.
9. **Tanden bleken** staat in het menu van de oude site, maar er is geen pagina. Nu verwijst het naar esthetische tandheelkunde.
10. **Aanspreekvorm** van de overgenomen behandelteksten (u of je).
11. **Domein en 301's:** zet bij livegang de doorverwijzingen uit `vercel.json` aan, anders verliest de site zijn plek in Google.
12. Formulieren: de site heeft er geen. De chat stelt een mail op in het mailprogramma van de bezoeker.
