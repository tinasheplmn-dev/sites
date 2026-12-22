# De Terp Squashpackers: nieuwe website

Vernieuwde site voor De Terp Squashpackers B.V. (biologische pompoenen, Lutterveld 2A, Erichem). Gebouwd op 22 december 2026 met de skill `website-bouwen`, op basis van deterpsquashpackers.nl.

Live preview: https://tinasheplmn-dev.github.io/sites/deterp/

## Het concept

**Kernbelofte:** biologische pompoenen van één specialist, van zaad tot schap, jaarrond in voldoende volume. De kop: *Pompoenen van zaad tot schap*, met "100% biologisch · Erichem" erboven.

**Het ene idee: het kistlabel.** Elke specificatie (ras, gewicht, bewaring, houdbaarheid, etiket) staat als een gestempeld crème label met gestippelde rand, zoals op een kist in de loods. Het assortiment is de kern van de site: acht producten met label, filter en een offertelijst ernaast.

**Ontwerp**

| Rol | Kleur | Opmerking |
|---|---|---|
| Grondtoon | `#14211a` | donker loof; de eerste echt donkere site in het archief |
| Merkkleur | `#ec6726` | het oranje uit het logo, voor lijnen en vlakken |
| Oranje op donker en knoppen | `#f6a46a` | lichter, zodat tekst 7:1 haalt |
| Oranje tekst op licht | `#87300a` | |
| Crème | `#f4ecde` | kistlabel en lichte secties |

- Letters: **Bitter** (koppen, zonder cursief) en **Source Sans 3** (tekst), de lettertypen van de huidige site, nu lokaal als woff2.
- Hero: full-bleed foto van een teler tussen de pompoenplanten, op mobiel bijgesneden zodat de teler onder de kop staat.
- Signatuur: het kistlabel en het streepje uit het logo voor elke eyebrow.

## Pagina's

| Pagina | Inhoud |
|---|---|
| `index.html` | hero, cijferband (6.200.000 kg, 550 ha, 80.000 kg/dag, sinds 1984), 8 productkaarten, de keten in 4 stappen, jaarrondstrook, kwaliteit, keurmerken, duurzaam, prijzen, reviews |
| `assortiment.html` | filter, 8 producten met kistlabel, offertelijst, Flexi Kuri-rasspecificaties, gesneden verpakt (capaciteit, bewaring, IFS), vragen van inkopers |
| `werkwijze.html` | oogsten (oogstmachines, 2 video's), bewaren, wassen en sorteren, snijderij |
| `kwaliteit.html` | rassenkeuze, smaakonderzoek Enza Zaden met pdf, waarom rasinformatie, keurmerken |
| `certificering.html` | alle 12 certificaten met nummer, geldigheid, bedrijf en pdf (Demeter in NL/DE/EN) |
| `duurzaam.html` | energie, bos, bouwen en verpakken, voedselbank, zorgmedewerkers, AZC Druten |
| `over-ons.html` | geschiedenis sinds 1984, steward ownership, de drie stewards, missie, prijzen met juryquote, reviews |
| `nieuws.html` | alle 9 berichten volledig, inklapbaar, nieuwste open |
| `werken-bij.html` | wie zijn wij, solliciteren, BBL-stage |
| `contact.html` | bellen, mailen, route, laden en lossen voor chauffeurs, berichtformulier, kaart, reviews |
| `404.html` | |

## Nieuw ten opzichte van de huidige site
- **Offertelijst**: producten aanklikken, per regel hoeveelheid en eenheid, verpakking, startmaand en land, één mail naar Rinke. De lijst blijft bewaard in de browser (localStorage).
- **Assortimentfilter** op heel of gesneden en op gebruik (soep, oven, BBQ, pasta, salade, stoof).
- **Laden en lossen**: openingstijden voor chauffeurs, aanmelden op kantoor, docks A tot en met E, route naar de weegbrug. De docks, toiletten, koffie en route komen uit Google-reviews van chauffeurs.
- **Jaarrondstrook**: herfst uit Nederlandse oogst, tot medio januari uit bewaring, vanaf januari import.
- **Smaakonderzoek** in drie kaarten met balken en de pdf om te downloaden.
- **Chat** rechtsonder met snelkoppelingen en een terugbelverzoek.
- **Reviews** (4,4 uit 38) met "Bekijk alle reviews" en "Plaats een review".
- Video's laden pas na een klik (youtube-nocookie).

Alle formulieren openen het mailprogramma met de tekst klaar; er wordt niets automatisch verstuurd. Op GitHub Pages draait geen server.

## Reviews
Uit de Google-export van 22-12-2026 zijn alleen positieve reviews gebruikt (4 en 5 sterren, met tekst), licht geredigeerd. De reviews van Viktor Haletski (Russisch), Igor Stanić (Kroatisch) en Artur Drosio (Pools) zijn vertaald; dat staat bij de review. Bij Viktor is zijn opmerking over het ontbreken van parkeerplaats niet in de review gezet maar als praktische info bij laden en lossen. Weggelaten: de reviews van 1 en 3 sterren en reviews zonder tekst.

## Beeld
- Alles van de huidige site, bewerkt via `_bouw/beeld.mjs` (één toon: iets warmer, iets meer diepte), als webp in `assets/img`.
- Productfoto's op wit zijn bijgesneden en op een gelijk wit doek van 4:3 gezet, zodat de kaarten gelijk zijn.
- Keurmerken op witte vlakken van gelijke maat.
- Poster van de video's: thumbnails van YouTube.
- De bedrijfsfilm op de huidige site (3 min, interview met beelden van de brand) is niet als hero gebruikt.

## Keuzes (met alternatief)
- **Donkere grondtoon** in plaats van wit: past bij het veld en onderscheidt van de andere sites. Alternatief: crème als basis met donkere banden.
- **Werkwijze** voegt Specialisten en Dienstverlening samen; **Kwaliteit** is de oude Pompoenkeuze.
- **Recepten** zijn niet overgenomen: de receptpagina's op de huidige site zijn leeg. In plaats daarvan staat per product waarvoor hij geschikt is (soep, oven, BBQ ...).
- **Alleen Nederlands.** De huidige site heeft ook EN en DE; die verwijzen nu naar de homepage.
- **Kop** zonder "biologische" (staat erboven), zodat de kop op twee regels past.

## Draaien en uitrollen
```bash
node server.js            # http://localhost:9162
node _bouw/beeld.mjs      # beeld opnieuw maken
node _bouw/bouw.mjs       # pagina's, css, sitemap, robots, vercel.json
~/sites-deploy/publiceer.sh deterp
```
`vercel.json` bevat 28 permanente doorverwijzingen van de oude URL's (o.a. /oranje-pompoen/, /pompoenkeuze/, /missie/, /solliciteren/, nieuwsberichten, /en/ en /de/).

## Keuring
- `keuring.mjs`: 0 fouten. Waarschuwingen: sitemap 10 van 11 (404 bewust weggelaten), og.jpg zonder webp (OG vraagt jpg), accentkleur (goud) lijkt op eerdere sites (komt uit het logo).
- Browser op 1440 en 390, met animaties aan, alle 11 pagina's: contrast 0 problemen, verborgen inhoud 0, geen horizontale scroll, geen JS-fouten.
- Getest: mobiel menu, filter, offertelijst (toevoegen, opslaan, herladen, versturen), chat, video, nieuws.

## Open punten (eigenaar bevestigen of aanleveren)
1. **Capaciteit snijderij**: de huidige site noemt 1500 verpakkingen per uur (high care, langer dan 8 dagen) én 2100 per uur (medium care, productiedag + 9). Welke klopt? Nu staat alleen 400 tot 12.800 kg per dag.
2. **Oogstmaanden** in de jaarrondstrook (nu: september tot en met december eigen oogst, januari bewaring, februari tot en met augustus import). Graag de echte periodes.
3. **Klanten noemen**: Albert Heijn en Duitse en Oostenrijkse retail staan op de site, uit de huidige teksten. Mag dat zo blijven?
4. **Rollen van de stewards** (Rinke: verkoop, Ties: snijderij) zijn afgeleid van de huidige site. Kloppen ze?
5. **VVAK-certificaat**: de pdf heet "800944-top-crop", terwijl de lijst De Terp C.V. noemt. Klopt de koppeling?
6. **KvK-nummer en btw-nummer** ontbreken; graag aanleveren voor de footer.
7. **Engelse en Duitse versie**: nodig voor de buitenlandse inkopers? Nu verwijzen /en/ en /de/ naar de Nederlandse homepage.
8. **Recepten**: de receptpagina's zijn leeg. Aanleveren of definitief schrappen.
9. **Prijzen en minimale afname** staan nergens; de offertelijst vraagt ze nu op.
10. **Eigen video**: een korte, rustige film van veld, wasserij of snijderij zou als hero sterker zijn dan de foto.
11. **Kwaliteit video-poster**: de eerste YouTube-poster is maar 480 px breed. Liever een eigen still.
12. **E-mailadressen**: de huidige site gebruikt ook @deterppompoenen.nl en @deterpsquashonly.nl. Nu staan info@ en rinke@deterpsquashpackers.nl als hoofdadres en info@deterppompoenen.nl voor sollicitaties.
