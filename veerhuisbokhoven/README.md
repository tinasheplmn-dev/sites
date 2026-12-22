# Het Veerhuis Bokhoven

Nieuwe website voor café-restaurant Het Veerhuis, Bokhovense Maasdijk 12, 5221 BP 's-Hertogenbosch. Vervangt hetveerhuisbokhoven.nl (Wix).

- Live voorbeeld: https://tinasheplmn-dev.github.io/sites/veerhuisbokhoven/
- Lokaal: `node server.js` (poort 9147), pagina's opnieuw bouwen: `node _bouw/bouw.mjs`
- Inhoud van de kaart: `_bouw/kaart.json` (lunch, shared dining, drinks; 233 regels). Teksten, reviews en pagina's: `_bouw/bouw.mjs`.

## Concept
Lunch, borrel en diner op de Maasdijk, in een boerderij uit 1874. De signatuur is **de dijk**: elke sectie begint met het profiel van de Maasdijk (talud, kruin, talud), de eyebrow is een kleine dijk, de USP-kaarten dragen een dijkrand. Kleuren komen uit de huidige huisstijl (donkerbruin, zand, mosterd uit het 18/74-beeldmerk, donkergroen), met Fjalla One voor de koppen en Livvic voor de tekst. Volledige onderbouwing in `_bouw/dossier.md`.

## Pagina's
`index.html` (NL), `en/index.html` (EN, met hreflang), `menukaart.html`, `groepen.html` (feesten en zalen), `verhaal.html`, `contact.html` (met FAQPage), `reserveren.html`, `privacy.html`.

## Wat er nieuw is
- **Zaalkiezer**: aantal gasten en soort gelegenheid, en je ziet welke van de vier zalen past, met advies.
- **Zaalhuurvoordeel-rekenhulp**: verwachte besteding, en je ziet direct 25, 50 of 100% korting en wat je nog nodig hebt voor de volgende trede.
- **Groepsmenu-rekenhulp**: menu en aantal personen geeft het totaal; de aanvraagknop opent een al ingevulde mail.
- **Menukaart doorzoekbaar** met vega-filter, alle 233 regels uit de pdf's overgenomen, categorieën ingeklapt behalve de eerste.
- **Live open-status** in de hero met keukentijd, inclusief 24 en 31 december vanaf 16.00 dicht; vandaag gemarkeerd in de openingstijden.
- **Chatpaneel** rechtsonder: reserveren, snelle antwoorden (terras, keuken, e-bike, parkeren, hond, allergie), mailen.
- **Guestplan** (het bestaande reserveersysteem) opent vanaf elke reserveerknop; het losse zwevende Guestplan-knopje is verborgen zodat er één chatknop overblijft.
- Reviews: 5 op de homepage (ook 5, vertaald, op de Engelse homepage) en 3 over feesten op groepen.html, licht geredigeerd; knoppen "Bekijk alle reviews" en "Plaats een review" (Google writereview met place-id).

## Keuzes (met alternatief)
- **Geen eigen reserveersysteem (Mettafel)**: het Veerhuis gebruikt Guestplan al, met arrangementen erin. Overgenomen in plaats van vervangen. Alternatief: Mettafel-reserveren zoals bij Villa Habesha.
- **Zalen via Smart Event Manager**: de knop "Stel online je offerte samen" gaat naar hun bestaande Smart Event Manager. Alternatief: eigen offerteformulier.
- **Vragenformulier opent de eigen mail** (mailto) in plaats van een server-formulier: werkt op elke hosting zonder backend.
- **Geen veerpont genoemd**: geen bron gevonden dat er op deze plek een pont vaart.
- **Hero**: vier eigen foto's (terras, serre, shared dining, serrebank) die rustig wisselen, belichting en schaduw bewerkt. Alternatief: één vaste terrasfoto.
- **Brunch (€ 35) niet opgenomen**: alleen in een post van vorig seizoen.

## Beeld
Alle foto's komen van de huidige site (Wix-media van het Veerhuis), lokaal opgeslagen als webp en bewerkt op belichting, schaduw en kleur. Logo opnieuw uitgesneden in bruin en crème. Uitzondering: de latte-art-foto bij de cadeaukaart komt uit de Wix-stockbibliotheek (zie open punten). Geen AI-beeld.

## Keuring
- `keuring.mjs`: 0 fouten. Waarschuwingen die blijven: "geen duidelijke knop in de hero" (vals alarm: de hero heeft de knoppen Reserveer een tafel en Bekijk de menukaart), og.jpg zonder webp (og-beeld moet jpg zijn), accentkleur bruin/mosterd lijkt op 34 sites (eigen huisstijl van het Veerhuis).
- Gerepareerd na de keuring: twee hero-beelden boven 300 kB opnieuw gecomprimeerd, hoekradius van 6px naar 2px (6px stond al op 16 sites).
- Browser, op 1440 en 375 breed, alle 8 pagina's, met animaties aan: geen verborgen secties, geen horizontale scroll, contrast overal minimaal 7:1. Gerepareerd: menu liep op 1024-1240 op twee regels (hamburgermenu vanaf 1240), mosterd en salie iets lichter en mosterd-op-licht donkerder voor contrast, één h3 en de Engelse h1 op mobiel ingekort, "Gebakken calamari" ingekort zodat de vier favorietenkaarten gelijk blijven, niet-passende zalen grijs in plaats van doorzichtig.
- Getest: zaalkiezer (120 gasten, afscheid geeft Grote zaal), zaalhuurvoordeel, groepsmenu-rekenhulp, zoeken (appeltaart) en vega-filter (61 regels), mobiel menu, chatpaneel, foutmelding in het formulier, Guestplan opent vanaf de reserveerknop.

## Doorverwijzingen (301) bij livegang
Nodig, anders verliest de site zijn posities in Google. Staan al in `vercel.json`: /menu en /kopie-van-menu naar /menukaart.html, /event naar /groepen.html, /de-reis naar /verhaal.html, /contact, /reserveren, /vacature (naar contact.html#werken), /cadeaukaart (contact.html#cadeaukaart), /vriend-van-het-veerhuis (contact.html#vriend). Nog te beslissen: /nieuws, /agenda, /social en de 226 /post/...-pagina's (voorstel: naar de homepage, of de nieuwsposts als nieuwspagina opnieuw opbouwen).

## Open punten (eigenaar)
1. **Latte-art-foto** bij de cadeaukaart is Wix-stock; rechten bevestigen of vervangen door een eigen koffiefoto.
2. **Cocktailprijzen**: pdf en afbeelding verschillen; nu de prijzen van de afbeeldingen.
3. **Gedistilleerd**: 2,4 of 3,5 cl per glas? De maat staat nu niet op de kaart.
4. **Van der Leeden of Van den Leeden**: nu "Van der Leeden".
5. **Generaties**: site noemt vier generaties, ook "bijna 200 jaar" en "ruim 100 jaar". Nu: pand uit 1874, vier generaties.
6. **Gratis parkeren** staat alleen in een review; op de site staat nu "ruime eigen parkeerplaats".
7. **Hondenbeleid**: alleen bekend "na een fijne wandeling, met of zonder hond"; binnen ook welkom?
8. **Zaalhuurprijzen** staan niet op de huidige site (alleen in Smart Event Manager); de rekenhulp toont dus alleen het voordeel in procenten.
9. **Brunch**: bestaat die nog? Niet opgenomen.
10. **Kinderkaart, high tea**: niet gevonden, niet opgenomen.
11. **Teamfoto's en een sfeerfilm** voor de hero ontbreken; nu foto's.
12. **Nieuwsposts en agenda** (quizavonden, specials) zijn niet overgenomen; voorstel: kleine nieuwspagina of Instagram-strook.
13. Het mailformulier opent de mail van de bezoeker; een echt formulier vraagt een kleine server of een formulierdienst.
