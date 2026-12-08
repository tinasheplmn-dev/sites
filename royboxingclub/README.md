# Roy Boxing Club: nieuwe website

Personal training (kick)boksen bij Roy van Straten in Vuren en Gorinchem. Zes pagina's, platte HTML/CSS/JS, geen dependencies.

## Concept: kampioensriem in de jungle
- **Kernbelofte:** bij Roy train je één op één, op jouw niveau, en kom je verder dan je dacht. Daarom de kop "Sterker dan je denkt." (Roy's eigen zin: "Je zult versteld staan hoe sterk je eigenlijk bent").
- **Riemplaat:** het logo van Roy is een kampioensriem-plaat. Die vorm komt terug in knoppen (afgeschuinde hoeken), USP-kaarten, avatars, stapnummers en de prijsplaat van de rekenhulp.
- **Kleur:** navy #0b1742 en rood uit het logo, plus goud voor sterren en randen op donker. Het oude groene AANMELDEN-knopje en de twintig WordPress-kleuren zijn eruit.
- **Beeld:** alle foto's in één navy-duotoon, zodat Roy's eigen zwart-witfoto's en het aanvullende stockbeeld één familie vormen.
- **Wow-moment:** in de hero "landt" de trap: bij het laden gaat er een schokgolf van het kussen af en schudt de foto kort mee. Met de muis beweegt de foto in diepte tegen de tekst in.
- **Signatuur onderweg:** de jungle-sectie met zomer/winter-schakelaar (reviewers noemen het buiten trainen tussen de bananenbomen als het bijzonderste) en de tariefrekenhulp met prijsplaat.
- **Typografie:** Alfa Slab One (zelfde slab-karakter als het logo) en Golos Text. Beide zelf gehost.

## Pagina's
| Pagina | Doel |
|---|---|
| index.html | Alles in één oogopslag, naar proefles |
| trainingen.html | Personal training, samen, groepsles, voor wie, locaties |
| tarieven.html | Rekenhulp, volledige tabel, groepslessen, voorwaarden, FAQ |
| bedrijven.html | Bokstraining op de zaak, aanvraag via WhatsApp of mail |
| over-roy.html | Roy, aanpak en alle 23 ervaringen |
| proefles.html | Proeflesplanner, contact en FAQ |

## Techniek
- Pagina's worden gegenereerd: `node _bouw/bouw.mjs`. Header, footer, logo, reviews en prijzen staan daar één keer. Pas teksten aan in dat bestand en draai het opnieuw.
- Tarieven staan op twee plekken in `bouw.mjs`: `PRIJZEN` (rekenhulp) en de tabel op de tarievenpagina.
- **Proeflesplanner** (`proefles.html`, `js/proefles.js`): gegevens, training en moment, bevestigen, daarna "Mijn proefles" met agenda-bestand, route, verplaatsen, annuleren en een voorbeeld van de vier automatische mails. Keuzes en tijden staan in `PLANNER` in `bouw.mjs`. De groepslessen (donderdag 18.15 en 19.15) zijn de echte tijden; **de privé- en duomomenten zijn een voorbeeldindeling**, want Roy werkt op afspraak. **Alleen de voorkant:** account en afspraak staan in de browser, er gaan nog geen mails uit. Echt maken vraagt opslag, een mailkoppeling en een overzicht voor Roy; basis is `mettafel-backend.js` uit de skill.
- Het formulier op de bedrijvenpagina opent WhatsApp of het mailprogramma met alle gegevens ingevuld; daar wordt niets opgeslagen.
- Logo: inline SVG in `logo()` in `bouw.mjs` (één plek, vervangbaar).
- Motion: `css/motion.css` + `js/motion.js` (fail-open reveals), site-eigen dingen in `js/main.js`.

## Lokaal bekijken en uitrollen
```bash
node websites/royboxingclub-website/server.js
```
Daarna http://localhost:8460. Uitrollen: de map zoals hij is naar Vercel of Netlify (`vercel.json` staat erin).

## Beeld
Eigen foto's van de huidige site plus Unsplash-stockbeeld, zie `_bouw/stock/bronnen.md`. Omgezet met een duotoon-script (navy).

## Keuring
`keuring.mjs`: 0 fouten. Gerepareerd: te zware bladfoto's verwijderd (ongebruikt), title ingekort, holle zin uit een review gehaald. Bewust laten staan: melding "geen duidelijke knop in de hero" (de knoppen staan er, de controle herkent de combinatieklasse `knop knop-groot` niet).

## Open punten (graag bevestigen voor livegang)
1. **Adres:** er staat nergens een straat en huisnummer. Nu: "De Koels, Vuren". Wordt de dojo/gym in Gorinchem nog gebruikt?
2. **Proefles:** de oude site zegt zowel "Proefles is gratis!" als "intake-proefles € 29,50 privé / € 45 duo". Nu getoond: groepsles-proefles gratis, privé-intake € 29,50.
3. **Tarieven** zijn overgenomen van de huidige site (bijgewerkt april 2026). Graag bevestigen.
4. **WhatsApp:** knoppen gaan naar 06-24673673. Werkt WhatsApp op dat nummer?
5. **Reviews:** de 23 reviews komen uit de aangeleverde lijst. Van welk platform zijn ze (Google?) en wat is de link, zodat de score naar het profiel kan linken?
6. **Handschoenen:** de voorwaarden zeggen "zelf meenemen", de oude PT-pagina "de rest regelen wij". Wat klopt?
7. **Foto's:** er zijn maar drie eigen foto's. Echte foto's van de buitenlocatie tussen de bananenbomen, van Roy zelf en van de groepsles vervangen het stockbeeld meteen en maken de site nog persoonlijker.
8. **Logo** in hoge resolutie of vector (nu nagetekend als SVG).
9. **Bedrijfstarief:** niet bekend, daarom "vraag een voorstel".
10. **Planner:** op welke vaste momenten wil Roy privé- en duo-intakes aanbieden? Nu staat er een voorbeeldindeling (ma, di, wo, vr 19.00 en za 10.00 voor privé; di, vr 19.30 en za 10.30 voor duo).
