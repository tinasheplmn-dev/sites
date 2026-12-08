# Jos Beeres Wijnkoperij

Nieuwe site en webshop voor josbeeres.nl: wijnkoperij sinds 1879, ruim 1.400 wijnen, 4,6 op Trustpilot uit 11.018 reviews. Acht pagina's plus 1.402 productpagina's, een winkel met filters, een winkelmand en een bestelsysteem tot aan de betaling (powered by Mettafel). Platte HTML/CSS/JS, één Node-bestand als server. Gebouwd 16 oktober 2026 met de website-bouwen-skill, op 19 oktober volledig herontworpen (v2) na de feedbackronde, op 8 december visueel vernieuwd (v3) na de tweede feedbackronde. Onderzoek en keuzes in `_bouw/dossier.md`.

## Het concept

**Kernbelofte:** wijn met een verhaal, sinds 1879. Elke fles persoonlijk geselecteerd, morgen in huis. Elke fles is door de wijnkopers zelf gekozen en minstens drie keer geproefd (Les Généreux), vóór 18.00 besteld is de volgende werkdag bezorgd, gratis vanaf 6 flessen.

**Het ene idee: wijn met een verhaal, sinds 1879.** De signatuur is **het zegel** ("Geproefd door Jos · sinds 1879", stil in de hero rechtsonder, en op elke productkaart en productpagina) plus **het merkicoon**: elk icoon staat in een bordeaux tegeltje met een gouden ring (`.bullet-ikoon`), overal op de site hetzelfde. De hero (v3): kelderfoto, kop in twee regels "Wijn met een verhaal, / sinds 1879" (accent in goud, nooit cursief), één korte zin, drie beloftes met eigen iconen (geproefd glas, bus, doos van twaalf), Trustpilot-chip en openingstijd-chip naast elkaar. Direct daaronder de **wijnzoeker** als één kaart: vier keuzes met icoon in het label, de knop, en een onderrand "Direct naar" met vier pil-knoppen (aanbiedingen, pakketten, bio, cadeaubonnen). Dezelfde wijnzoeker staat in de kop van de winkel.

**Toon:** u-vorm, zakelijk en warm, zonder speelsheid. Wietze Snaak heet eigenaar, nooit "de baas". Geen goud als tekst op licht papier; goud is decor (lijnen, zegel) en op donkere vlakken tekst.

**Kleur:** bordeaux `#8b181b` uit het logo (met `#6e1114` voor tekst en hover), donker wijnrood `#4a0f12` voor de donkere secties, linnen `#f6f3ee` als papier, goudoranje `#d9962c` als decor. Het groen, blauw en de standaardgrijzen van de oude site zijn weg.

**Typografie (v3):** Raleway 400-700 (koppen, prijzen, cijfers, het accentwoord alleen in kleur) en Albert Sans (body), zelf gehost. EB Garamond en alle cursief zijn weg: de klassieke schreef met cursieve accenten oogde "AI-achtig". Alle koppen passen op twee regels, sectietitels op één, op 1440 en op 390 breed. Alle opsommingen gebruiken merk-iconen uit `assets/iconen.svg` (52 symbolen, waaronder nieuw: i-proef, i-twaalf, i-euro, i-garantie, i-terug, i-winkel, i-wijngaard).

**Opbouw van de homepage (v3):** hero met zegel, wijnzoeker, drie beloftekaarten (foto boven, icoon en titel op één rij, tekst, gelijke rijen via subgrid, gradient-omlijning), het drieluik **aanbiedingen / populair / wijnpakketten** als tabs met acht kaarten per tab (twee volle rijen), acht categorietegels in een 4 x 2 raster (foto boven, donkere tekst eronder, altijd leesbaar), Trustpilot (score-kaart in bordeaux, de uitgelichte review in een gradient-kader, naam met initiaal), "Over Jos Beeres" met Wietze, winkel/zakelijk/geschenken in dezelfde kaartvorm, en het advies-blok. Het menu is ingekort tot zes items (Wijnen, Aanbiedingen, Wijnpakketten, Over ons, Service, Contact); rood, wit en mousserend zitten in de wijnzoeker en de soortchips.

**Productkaart (v3):** vaste rijen zodat prijs en knop in elke kaart op dezelfde plek staan: foto (hele fles, 290 px), labels, Trustpilot-score (afgerond op één decimaal, ook in de statische kaarten), producent, naam op maximaal twee regels, herkomst met speld, drie kenmerk-chips met icoon (druif, smaak, jaar; lange namen krijgen een ellips), een staffelregel ("Vanaf 12 flessen € x per fles" of anders "Vóór 18.00 uur besteld, morgen in huis"), en onderaan prijs met "per fles, incl. btw" naast de knop "In mandje". **Productpagina (v2):** vast paneel met foto en drie beloftes, titel en kenmerken, koopvak met staffelpil en leverbelofte, kenmerktegels, omschrijving, verwante wijnen.

## Pagina's

| Bestand | Doel |
|---|---|
| `index.html` | hero met zegel, wijnzoeker, drie beloftekaarten, drieluik aanbiedingen / populair / wijnpakketten, acht categorieën, Trustpilot (score, verdeling, vijf reviews), Over Jos Beeres met Wietze, winkel/zakelijk/geschenken, advies |
| `wijnen.html` | de winkel: wijnzoeker en soortchips in de kop, filters op soort, prijs, land, druif, bio en aanbieding, sorteren, zoeken, "toon meer" (js/wijnen.js op data/catalogus.json) |
| `wijn/{id}-{slug}.html` | 1.402 productpagina's met paneel (foto, beloftes), kenmerken, koopvak met staffelprijs, kenmerktegels, omschrijving, verwante wijnen, Product-JSON-LD |
| `winkelmand.html`, `afrekenen.html`, `bedankt.html` | het bestelsysteem tot aan de betaling |
| `verhaal.html` | eigen kop met Wietze en citaat, de geschiedenis, de inkoop met horizontale tijdlijn 1879-2026, het team, Noordbroek |
| `service.html` | eigen kop met drie beloftes (titel en subregel), drie stappen, drie tariefkaarten (Nederland, België, geschenken en retour), 11+1 en spaarpunten als twee kaarten (de flessenanimatie is weg), betaalwijzen, retour (drie kaarten met foto), zakelijk (drie kaarten met foto), FAQ (FAQPage-JSON-LD) |
| `contact.html` | eigen kop met kaart, vier compacte gegevenskaarten (telefoon, e-mail, winkel, kantoor), formulier |

Elke subpagina heeft een eigen, anders ingedeelde kop (citaat met portret, belofterij, kaart, soortchips).

Alles wordt gegenereerd uit `_bouw/sjabloon.html`, `_bouw/paginas/*.html` en `_bouw/catalogus.json`:

```bash
node websites/josbeeres-website/_bouw/bouw.mjs
```

Het script schrijft ook `data/catalogus.json` (slanke versie voor de winkel en het mandje) en de map `wijn/`. Een nieuwe catalogus? Vervang `_bouw/catalogus.json` (zelfde velden als nu: naam, categorie, kleur, land, regio, producent, druiven, oogstjaar, prijs, staffelprijs, eenheid, omverpakking, varianten, beschikbaarheid, rating, fotoUrl) en bouw opnieuw.

## Het bestelsysteem

- **Mandje** (`js/winkel.js`): localStorage, teller in de header en de mobiele actiebalk, toast bij toevoegen, aantallen aanpassen, staffelprijs (vanaf 12 flessen van dezelfde wijn), bezorgkosten volgens de leveringsvoorwaarden (Nederland gratis vanaf 6 flessen of boven € 50, anders € 10; België € 15, gratis vanaf € 100) en de hint "nog x flessen en de bezorging is gratis". Wijnen die alleen per doos gaan, komen per doos in het mandje.
- **Afrekenen**: naam, telefoon, e-mail, adres, land, betaalwijze (iDEAL/kaart via betaallink, of factuur), opmerking, 18+-vinkje. Gegevens worden op het toestel onthouden voor de volgende keer.
- **Server** (`server.js`, basis `mettafel-backend.js`): `POST /api/bestelling` slaat de bestelling op in `_data/bestelling.json` met regels, bedragen en adres; statussen nieuw, betaallink gestuurd, betaald, verzonden, geleverd, geannuleerd. `POST /api/aanvraag` is het contactformulier. `GET /beheer?token=...` (standaard `josbeeres`) is de beheerpagina voor Joep en Sianne.
- **Betalen**: niet gekoppeld aan Mollie of Stripe (bewust, zie de skill: geen betalingen zonder opdracht). De klant krijgt een bestelnummer en de bevestiging dat de betaallink of factuur per mail volgt; het team stuurt die vanuit het beheer. Online iDEAL direct bij het afrekenen is de logische volgende stap; de flow is daarop voorbereid (`betaalwijze` en `totaal` zitten in de bestelling).
- Getest van productpagina tot bedankpagina en beheer, op 390 breed; testdata opgeruimd.

## Beeld

- **Logo**: het meegeleverde `logo.svg` (identiek aan het logo van de site), ook in de footer (wit) en als favicon en in het OG-beeld.
- **Productfoto's**: alle 1.402 hi-res PNG's van josbeeres.nl zijn rustig (één per 0,7 seconde) opgehaald en omgezet naar webp van 520 px in `assets/img/producten/`. Producten zonder foto krijgen een nette "foto volgt"-plek. Script: `_bouw/../scratchpad haal-productfotos.sh` (zie dossier).
- **Team**: Sianne, Wietze en Joep van de teampagina.
- **Stock** (Pexels, `_bouw/stock/bronnen.md`): kelder, proeftafel, rode wijn schenken, wijngaarden, druiven, flessenrek, glazen, champagne, flight, sommelier, kurkentrekker. Alleen als sfeer, nooit bij een review of als product.

## Draaien en uitrollen

```bash
node websites/josbeeres-website/server.js
```

Dan http://localhost:8212 (beheer: http://localhost:8212/beheer?token=josbeeres). Geregistreerd in `.claude/launch.json` als `josbeeres-website`. Uitrollen op een Node-host (Railway, Render, Fly of een VPS) met `PORT`, `BEHEER_TOKEN` en optioneel `MELDING_URL` (webhook per bestelling, bijvoorbeeld naar verkoop@josbeeres.nl via n8n); houd `_data/` tussen deploys. De site is 60 MB (vooral productfoto's en -pagina's).

## Keuring

`keuring.mjs` over 1.410 pagina's (v3, 8 december): 0 fouten, 89 waarschuwingen (dezelfde als in v2). Gerepareerd: te lange en dubbele producttitels (ingekort tot 46 tekens, uniek gemaakt met jaartal, inhoud of artikelnummer), dubbele descriptions (apostrofs in namen brak de meting), en-dashes in de omschrijvingen van de leverancier (vervangen door komma's). Waarschuwingen die blijven: "niet voor niets" in productomschrijvingen (tekst van de wijnkoperij), titels tussen 65 en 71 tekens bij lange wijnnamen, geen JSON-LD op winkelmand en afrekenen (bewust: uitgesloten voor zoekmachines).

v3 is op verzoek zonder localhost-preview gecontroleerd: headless Chrome-afdrukken op 1440 en op 390 (via een iframe, omdat headless Chrome de viewport op 500 px klemt) van home, winkel, product, service en contact; daarbij gerepareerd: de categorietegels (klassebotsing met de aantal-stepper), de contactlabels (botsing met het productlabel) en de kaarten in de mobiele carrousel (subgrid-terugval). De winkel laadt via file:// geen catalogus, dus het raster van de winkel is alleen via de gedeelde kaartcode gecontroleerd. In v2 in de browser op 1440 en 390 gemeten met `contrast.js` en `meten.js` op acht pagina's (home, winkel, product, service, verhaal, contact, mandje, afrekenen): geen horizontale scroll, alle koppen op twee regels, tikdoelen minimaal 44 px op mobiel. Mobiel nagekeken en gerepareerd: de tabs van het drieluik (één rij), de adviessectie (liep buiten het scherm), de Trustpilot-score op kaarten uit de winkel (nu afgerond op één decimaal). Meldingen die blijven en vals zijn: de verborgen tekst in het stempel-SVG (decoratief), de categorietekst in wit over een donker verloop op de foto, het decoratieve nummer op de beloftekaarten, 1.344 DOM-elementen op de homepage (de 60 productkaarten van het drieluik), de kleinere kop op productpagina's (lange wijnnamen) en het 18+-vinkje van 24 px op mobiel (het hele label is klikbaar).

## Live

Gepubliceerd via `~/sites-deploy/publiceer.sh josbeeres` op https://tinasheplmn-dev.github.io/sites/josbeeres/ (statisch: formulieren en bestellingen werken daar niet, de winkel en het mandje wel).

## Open punten

1. **Online betalen koppelen** (Mollie of Stripe, iDEAL) zodat de klant direct afrekent; nu stuurt het team de betaallink of factuur handmatig.
2. **Prijzen en voorraad** zijn een momentopname van 16 oktober 2026 (1241 op voorraad, 107 beperkt, 54 niet leverbaar). Koppel de catalogus aan het kassasysteem of bouw periodiek opnieuw.
3. **Accounts en spaarpunten** van de oude site zijn niet nagebouwd; de servicepagina legt de regeling uit.
4. **Adres kantoor**: Heereweg 276 (contactpagina) versus Hoofdweg 276 (privacybeleid); de site houdt Heereweg aan.
5. **Biowijnen**: de site zegt "meer dan 100" en elders "meer dan 200"; het bio-filter markeert 184 producten op basis van de omschrijving, geen officieel kenmerk.
6. **Algemene voorwaarden en privacybeleid** zijn niet overgenomen (pdf op de oude site); link ze in de footer zodra ze er zijn.
7. **Mailbevestiging** aan de klant: nu alleen de bedankpagina; met `MELDING_URL` kan een n8n-flow de bevestiging mailen.
8. **Aanbiedingen, favorieten en nieuw** staan vast in `_bouw/bouw.mjs` (`AANBIEDINGEN`, `FAVORIETEN`, `NIEUW`, ids uit de oude site). De aanbiedingen van de oude site gelden tot en met 31 oktober 2026; pas de lijsten aan en bouw opnieuw.
9. **Wijnpakketten** zijn de pakketten uit de catalogus (categorie wijnpakket); een eigen pakketpagina met samenstelling is er nog niet.
10. **Foto van Wietze** op de homepage en de verhaalpagina is de aangeleverde vrijstaande foto met wijnglas (`assets/img/wietze-glas-1000.webp`).
