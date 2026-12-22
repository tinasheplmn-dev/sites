# Banketbakkerij Jan de Groot, nieuwe website

Nieuwe site voor Banketbakkerij en lunchroom Jan de Groot, Stationsweg 24 in 's-Hertogenbosch (bosschebollen.nl).
Helemaal opnieuw ontworpen; het oude concept in `websites/jandegroot-website/` is niet gebruikt en niet aangeraakt.

- Live: https://tinasheplmn-dev.github.io/sites/bosschebollen/
- Lokaal: `node server.js` (poort 9138)
- Pagina's opnieuw bouwen: `node _bouw/bouw.mjs` (leest `_bouw/catalogus.json` en `_bouw/reviews.json`)

## Concept

**Kernbelofte:** de echte Bossche bol, elke dag vers gevuld, van het familiebedrijf dat hem sinds 1938 aan de Stationsweg maakt.

**Het idee: het roze etiket.** Het magenta van de winkel (gevel, taartdozen, logo) komt terug als gekarteld etiket met een stippellijn, zoals op een taartdoos. Elk etiket draagt een feit of prijs: €3,20, sinds 1938, 100 plaatsen. Daaronder chocoladebruin en room, de kleuren van de bol zelf.

- Kleuren: chocolade #2b1712, room #fbf5ee, magenta #d0357e (vlakken), knop #8c1650, accenttekst #86144c, zacht roze #f2a3c6 op donker.
- Letters: Yeseva One (koppen, gratis Google Font) en Asap (tekst). Geen cursief.
- Hero: full-bleed wissel van drie echte foto's: het monumentale pand, de winkelpui met de band "Specialiteit: de echte Bossche bollen" en de etalage.

## Pagina's

| Pagina | Inhoud |
|---|---|
| `index.html` | Hero, 3 USP's, vier maten bol met prijs, lunchroom, Bossche Kus en Likorette, reviews, tijdlijn, praktisch |
| `bossche-bol.html` | Hoe de bol gemaakt wordt, maten, bestelhulp, 21 verkooppunten, vragen |
| `assortiment.html` | Alle 156 producten met prijs (91 met foto), zoeken en filteren, 8 groepen |
| `lunchroom.html` | Ontbijt, high tea, lunchproeverij, groepsreservering, volledige menukaart, stoplicht-uitleg |
| `verhaal.html` | Drie generaties, Bossche Kus ('t Kupke), Likorette, vacatures |
| `contact.html` | Adres, tijden, parkeren, betalen, vragen, mailformulier |
| `en/index.html` | Engelse homepage, met NL/EN-knop en hreflang |

## Functies

1. **Bestelhulp** (`bossche-bol.html#bestellen`): aantallen per soort, ophalen of bezorgen (+€4,00), alleen open dagen. Regels: mini-bollen 2 werkdagen vooraf (mailknop gaat uit bij een te vroege dag), meer dan 100 bollen eerst contact, zaterdag bollen gegarandeerd tot 16.00, alleen pin. Sluit af met een ingevulde mail aan winkel@.
2. **Groepsreservering** (`lunchroom.html#reserveren`): dag en aantal (6 tot 20) kiezen, knop gaat naar `bosschebollen.nl/reserveren/datum.php?d=` met de gekozen dag. Hun eigen systeem blijft de bron.
3. **Assortiment zoeken** met filter per soort.
4. **Chat** rechtsonder met vaste antwoorden (bol, bestellen, plek, reserveren, high tea, parkeren, betalen, bezorgen, dieet, openingstijden, werk) en vrije invoer met trefwoorden.
5. **Open-status** (Amsterdamse tijd, inclusief feestdagen) in hero, chat en de openingstijden.

Zie `_data/functies.json` voor de stappen.

## Keuzes (met alternatief)

| Keuze | Alternatief |
|---|---|
| Meerdere pagina's: het assortiment (156 producten) en de menukaart zijn te groot voor een one-pager | Eén lange pagina met ankers |
| Bestellen via een ingevulde mail, geen eigen webshop | Hun bestaande webshop koppelen of een Mettafel-bestelsysteem bouwen (niet zonder ja) |
| Reserveren via hun eigen PHP-systeem, met een diepe link naar de gekozen dag | Een eigen reserveringswidget |
| Menukaart zonder prijzen, want de enige bron (PDF maart 2020) is verouderd | Oude prijzen tonen |
| Hoekradius 1px, bijna scherp, net als de gekartelde etiketten | 6px of 3px (allebei al vaak gebruikt) |
| Logo nagebouwd als magenta plaatje in tekst; het originele logo met drakenfontein staat in de footer | Alleen het originele logo (laag in resolutie, 200px) |

## Beeld

- `hero-gevel`: Havang(nl), Wikimedia Commons, CC0 ("'s-Hertogenbosch Rijksmonument 21873 Stationsweg 24.JPG")
- `hero-etalage` en `etalage`: Rode raaf, Wikimedia Commons, CC BY-SA 4.0 ("Den Bosch Bosche bollen Bakkerij De Groot.jpg")
- `bol-open` en `bol-binnen`: Franklin Heijnen, Wikimedia Commons, CC BY-SA 2.0 ("Bossche bol 1.jpg", "Bossche bol inside.jpg")
- `hero-pui`, `bakker`, `lunchroom-*`, `kus*`, `likorette`, `logo-fontein`, `p/*.webp`: van bosschebollen.nl (via de oude map en de webshop)
- Alle foto's bewerkt (belichting, kleur, uitsnede) en als webp opgeslagen. De credits staan ook in de footer.

## Keuring en controle

- Keuring: 0 fouten. Waarschuwingen opgelost: README ontbrak, holle zin "niet voor niets" in een review, hoekradius 6px (nu 1px).
- Browser op 1440 en 375 breed, alle 7 pagina's: geen horizontale scroll, geen verborgen blokken na scrollen met animaties aan, geen consolefouten.
- Hersteld na meten: accenttekst donkerder voor 7:1 op de lichte secties, grijze tekst en lijnknop op de donkere bestelbon, tikdoelen in het mobiele menu en de contactlinks naar 48px, een kop die op mobiel drie regels werd, een te lange eyebrow, de sluitknop van het mobiele menu.
- Contrastmeldingen over tekst op foto's (hero, slotband) zijn vals: het script ziet de foto met donkere laag niet.
- Getest: bestelhulp (totaal, bezorgen, mini-regel, mailtekst), groepslink (tijdstempel 29 dec = 00.00 Amsterdam), zoeken en filteren, chat, mobiel menu.

## Open punten (eigenaar moet bevestigen of aanleveren)

1. **Jaartallen spreken elkaar tegen** op de huidige site: verhuizing naar de Stationsweg 1951 of 1953, overname 1974 of "begin jaren 70", derde generatie 2001 of 2002. De site zegt nu "jaren 50", 1974 en 2002.
2. **Kerst:** hun reserveringssysteem biedt 25 december aan, terwijl de site zegt dat ze op feestdagen dicht zijn. De site rekent 25 en 26 december als gesloten.
3. **Menukaart** komt uit een PDF van maart 2020 zonder prijzen. Nieuwe kaart met prijzen nodig, plus de prijzen van high tea, lunchproeverij en Koffie Deluxe.
4. **Bestellen per mail** is een tussenoplossing. Wil de eigenaar de bestaande webshop houden, een eigen bestelsysteem (Mettafel) of bestellen per mail?
5. **Mini-bollen "2 werkdagen vooraf"** is uitgelegd als 2 open dagen; bevestigen.
6. **KvK-nummer** en volledige allergenenlijst ontbreken.
7. **Maandag** staat op de huidige site als "tijdelijk gesloten"; bevestigen of dat nog geldt.
8. **Hoge-resolutie foto's**: de lunchroomfoto's en de winkelpui zijn klein (900 tot 1200px). Nieuwe foto's van de lunchroom, de vitrine en het vullen van de bol zouden de site sterker maken.
9. **Commons-licenties**: twee foto's zijn CC BY-SA; de naamsvermelding moet blijven staan zolang ze gebruikt worden, of vervang ze door eigen foto's.
10. **Doorverwijzingen**: de huidige site heeft .php-adressen (bijvoorbeeld `/likorette.php`, `/reserveren/`). Bij livegang 301's naar de nieuwe pagina's, anders gaan posities in Google verloren. Het reserveringssysteem moet blijven draaien op zijn huidige adres.
11. **Reviews**: 9 Nederlandse en 6 Engelse reviews uit de Google-export, licht geredigeerd (grammatica, korte reviews iets aangevuld). Score 4,7 uit 6.500+ reviews.
12. **Verkooppunten**: de lijst van 21 zaken komt van de huidige site; nagaan of die nog klopt.
