# Wapen van Rosmalen, nieuwe website

Teppanyaki Wok Buffet aan de Graafsebaan 52 in Rosmalen. Gebouwd op 22 december 2026 met de skill `website-bouwen`.
Live: https://tinasheplmn-dev.github.io/sites/wapenvanrosmalen/

## Concept
**Kernbelofte:** onbeperkt genieten van de wereldkeuken, live voor je bereid, voor één vaste prijs die je vooraf kent.

**Het ene idee: het wapenschild.** De site is donker hout, warm licht en goud, zoals hun eigen zalen. De schildvorm uit het logo komt terug rond elk icoon (elke bullet heeft een eigen icoon in een gouden schild), als gouden haarlijn rond kaarten en als stempel op de prijsbon. Koppen in Cinzel (heraldische kapitalen), tekst in Source Sans 3.

**Header:** full-bleed crossfade van vijf eigen foto's (buffeteiland, zaal met muurschildering, chef, dessertvitrine, kroonluchterzaal) met een langzame zoom, zoals de huidige slider, maar met de kop, drie bullets, twee knoppen, de Google-score en een live openstatus erop.

## Pagina's
- `index.html`: hero, kerstband (verdwijnt na 26 december), drie USP-kaarten, filmstrook met de negen buffetonderdelen, prijzen met schakelaar doordeweeks/weekend, zalen, Kidsclub, reviews, Gift Card en VIP Card, praktische info, slotband
- `buffet.html`: alle negen stations met uitleg, volledige lunchkaart (35 gerechten, inklapbaar per groep)
- `arrangementen.html`: **prijsrekenaar**, alle tarieven, meerprijzen, feestdagen, kerstbrunch en kerstdiner
- `kidsclub.html`: wat er te doen is, tabel met kinderprijzen per leeftijd, reviews van ouders
- `vip-cadeaukaart.html`: Gift Card (Guestplan), VIP Card in vier stappen, app, voorwaarden
- `contact.html`: adres, tijden, bellen en mailen, reserveerregels, veelgestelde vragen, vraagformulier (opent mailprogramma), vacatures
- `en/index.html`: Engelse homepage (NL/EN-knop bovenaan)

## Wat de site de zaak oplevert
- **Prijsrekenaar**: dag kiezen (14 dagen vooruit), arrangement, duur, volwassenen en per kind de leeftijd. Rekent feestdagen (weekendtarief), Pasen (indicatie) en kerst automatisch. Bij kerst wordt de knop "Bel 073 522 22 38". Scheelt telefoontjes over "wat kost het met twee kinderen van 4 en 7".
- **Guestplan blijft het reserveersysteem**, exact hun eigen widget (accessKey uit de huidige site). Elke reserveerknop opent hun boekingspaneel, de cadeaukaartknop hun cadeaukaartpaneel. De zwevende Guestplan-knop en het vanzelf openen zijn uitgezet, zodat rechtsonder alleen de chat staat. Zonder JavaScript gaat elke knop naar `contact.html#reserveren`.
- **Chat met snelle antwoorden** rechtsonder: prijs, vanavond nog terecht, kinderen, allergieën, parkeren, kerst, lunch, groepen, Gift Card, betalen, openingstijden. Typ een vraag en hij zoekt op trefwoord. Duidelijk gemeld als automatische antwoorden, met reserveerknop en telefoonnummer.
- **Live openstatus** (tijdzone Amsterdam) in de hero en de chat; de dag van vandaag licht op in de openingstijden.
- **Mobiele actiebalk** met Bellen en Reserveren.

## Keuzes en alternatieven
| Keuze | Waarom | Alternatief |
|---|---|---|
| Donkere site | Hun interieur en foto's zijn donker en warm; 281 van 287 eerdere sites zijn licht | Lichte site met donkere hero |
| Cinzel + Source Sans 3 | Heraldisch, past bij "het Wapen"; Josefin Sans van de oude site oogde generiek | Josefin Sans houden |
| Goud `#d6a44b` (8,4:1 op donker), `#5f3f08` als goudtekst op licht | Hun eigen goud `#d0962c` haalde 2,6:1 op wit | Origineel goud alleen voor vlakken |
| H1 "Onbeperkt genieten" | Moet op 390 breed in twee regels passen; "live voor je bereid" staat in de bullets | Langere kop alleen op desktop |
| Menu: Buffet, Prijzen, Kidsclub, Cadeaukaart, Contact | Eén woord per item | Hun 12 losse menu-items |
| Impressie, FAQ, Reserveren, Kerst, Vacature, Lunchkaart geen eigen pagina | Inhoud staat volledig op de passende pagina (galerij door de hele site, FAQ en vacatures op contact, kerst op arrangementen, lunchkaart op buffet) | Losse pagina's met 301's |
| Zalen gelabeld op wat je ziet (kroonluchters, natuurwand, veranda) | Niet zeker welke foto de Gildezaal of Wapenzaal is | Labels laten bevestigen |

## Beeld
Alle foto's zijn hun eigen professionele foto's van de huidige site (PocketMenu, originelen 2000 px), bewerkt met ffmpeg (contrast, warmte, lichte vignet) en omgezet naar webp met cwebp. Geen stockfoto's, geen AI-beeld. Logo en schild uit hun eigen SVG.

## Draaien en uitrollen
```bash
node server.js          # http://localhost:9137
node _bouw/bouw.mjs     # bouwt alle pagina's opnieuw uit _bouw/catalogus.json en _bouw/reviews.json
~/sites-deploy/publiceer.sh wapenvanrosmalen
```
Prijzen, lunchkaart en reviews pas je aan in `_bouw/catalogus.json` en `_bouw/reviews.json`, daarna opnieuw bouwen. Rekenaarprijzen staan in `js/main.js` (object `P`).

## Keuring
- `keuring.mjs`: 0 fouten. Gerepareerd: token `--lijn-zacht` (randkleur) werd als tekstkleur gelezen, hernoemd naar `--haarlijn`; meta description buffet te lang; Engelse title te lang; herotekst in de bron vóór de beelden gezet zodat de knop herkend wordt.
- Variatie: waarschuwing dat goud lijkt op 59 eerdere sites; bewust, het is hun huiskleur.
- Browser (contrast.js en meten.js, 1440 en 375, alle 7 pagina's): gerepareerd waren review-avatar en sterren (5,7 en 6,7:1, nu boven 7), tekst op de prijsbon, USP-kaarten die op mobiel in drie kolommen bleven, VIP-stappen in vier kolommen op mobiel, tikdoelen in topbalk, taalknop, tekstlinks en footer. Overgebleven: de skiplink (1 px, bewust) en losse links midden in een zin in de FAQ.
- Scrolltest met animaties aan: op alle pagina's 0 blokken verborgen. Console zonder fouten.

## Open punten
1. **Kerstband en kerstvragen** verdwijnen automatisch na 26 december. Werk de kerstprijzen en tijden in september bij in `_bouw/catalogus.json`.
2. **Paastarief** is nog niet bekend; de rekenaar rekent met weekendtarief als indicatie en zegt dat erbij.
3. **Gift Card-bedragen** staan niet op de oude site; die zitten in Guestplan.
4. **KvK-nummer, privacyverklaring en voorwaarden** ontbreken op de oude site en dus ook hier.
5. **Zaalnamen**: welke foto's zijn de Gildezaal en welke de Wapenzaal? Dan kunnen de labels kloppen.
6. **Aantal zitplaatsen** en het **startjaar** ("zo'n 11 jaar geleden") zijn niet bekend.
7. **Camerascherm van de speelruimte** staat er op basis van twee Google-reviews; graag bevestigen.
8. **Engelse Guestplan**: de site vraagt de widget op `/en/` Engels te tonen (`setLocale('en')`); controleren of hun account dat ondersteunt.
9. **Doorverwijzingen**: de oude URL's (`/menu`, `/reserveren`, `/faq`, `/kerst`, `/impressie`, `/vacature`, `/lunchkaart`, `/vip-gift-card`) staan in Google. Zet 301's naar `/buffet`, `/contact#reserveren`, `/contact#faq`, `/arrangementen#kerst`, `/`, `/contact#vacatures`, `/buffet#lunch` en `/vip-cadeaukaart`, anders gaan posities verloren.
10. **Vraagformulier** opent het mailprogramma van de bezoeker; op GitHub Pages draait geen server.
11. De kapotte PDF-link op de oude menupagina (`wvr-lunchkaart.pdf`, 404) is vervangen door de lunchkaart op de site zelf.
