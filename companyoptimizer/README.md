# Company Optimizer: nieuwe website

Vernieuwde site voor Company Optimizer, het bedrijf van business mentor Cor de Graag (Wijnhaven 47 B, Rotterdam). Gebouwd op 22 december 2026 met de skill `website-bouwen`, op basis van www.company-optimizer.nl.

Live preview: https://tinasheplmn-dev.github.io/sites/companyoptimizer/

## Het concept

**Kernbelofte:** een onafhankelijke business mentor die MKB-ondernemers een spiegel voorhoudt, zodat ze hun werkelijke potentie gaan benutten. Cor's eigen zin staat bovenaan: *Groei begint bij anders kijken.*

**Het ene idee: de spiegel.** Cor noemt zichzelf iemand die "strooit met spiegels". De site maakt dat letterlijk met de **Groeiscan**: tien uitspraken op basis van zijn vijf groeivragen. Terwijl je antwoordt, groeit "Jouw spiegelbeeld" mee: vijf balken, de zwakste kleurt rood. Daarna zie je waar je grootste onbenutte potentie zit en welk programma past (Herijking, Herordening of Herontdekking).

**Signatuur:** de blauwe ruit van Cor's pak, als CSS-patroon (`--ruit`) in de nachtblauwe banden: bewijsstrook, Mentor Method, programmakoppen, footer, mobiel menu en de uitslag van de scan. Daarbij een eyebrow-pijltje in de drie logokleuren (rood, blauw, groen).

**Ontwerp**

| Rol | Kleur | Opmerking |
|---|---|---|
| Inkt (tekst) | `#141b2d` | 15,3:1 op papier |
| Papier / wit | `#f5f2ec` / `#fdfcfa` | warme ondergrond |
| Nacht (donkere banden) | `#101a2c` | met het ruitpatroon |
| Blauw (links, accenten) | `#174a72` | afgeleid van het logoblauw `#2690CF`, donkerder voor 7:1 |
| Lichtblauw op donker | `#6cbcec` | 8,3:1 op nacht |
| Rood (actieknoppen) | `#a51b17` | van het logorood, donkerder zodat witte tekst 7,6:1 haalt |

- Letters: **Syne** (koppen, gewicht 700) en **Overpass** (tekst). Beide zelden gebruikt in het archief, lokaal als woff2.
- Geen schreefletter met cursieve accenten; het accentwoord in de hero krijgt alleen kleur.
- Hero: full-bleed foto van Cor in zijn geruite pak. De studiomuur is links digitaal verlengd, zodat de kop op een rustige donkere vlakte staat. Op mobiel is de muur boven Cor verlengd, zodat kop en knoppen bovenin op de foto staan en Cor eronder.

## Pagina's

| Pagina | Inhoud |
|---|---|
| `index.html` | hero, bewijsstrook, mentoring, groeiscan, drie programma's, Mentor Method, Coffee to Walk, ervaringen, boeken, keynotes, Weekly Cor, slot |
| `mentoring.html` | aanpak, de drie programma's volledig (focus, betrokkenheid, resultaat), werkwijze in vier stappen |
| `mentor-method.html` | potentie als vertrekpunt, de vijf onderdelen, de vijf groeivragen en vijf resultaatgebieden |
| `groeiscan.html` | de groeiscan als eigen pagina |
| `coffee-to-walk.html` | 90 minuten, € 150 excl. btw, gesigneerd boek, verrekening bij mentoring |
| `keynotes.html` | keynotes, dagvoorzitter, acht recente events, workshops IKIGAI (vanaf € 1.077 / € 1.950) en Grip op Sales |
| `boeken.html` | drie boeken met inkijkexemplaren (pdf), gesigneerd bestellen, podcasts, foto's boeklancering |
| `wie-is-cor.html` | Cor's verhaal, groeivisie, doelgroep, alle ervaringen, boekrecensies, galerij 50 ondernemers |
| `contact.html` | groeigesprek, belafspraak, Coffee to Walk, gegevens, terugbelformulier, kaart |
| `privacy.html`, `disclaimer.html` | letterlijk overgenomen van de huidige site |

## Nieuw op de site

1. **Groeiscan** (home en `groeiscan.html`). Rekenregel: de gekozen situatie geeft 2 punten aan het bijbehorende programma, de zwakste groeivraag 1 punt (score 1-2 Herijking, 3 Herordening, 4-5 Herontdekking), de op één na zwakste 0,5 punt. Bij gelijkspel wint de situatie. Geen percentages of schijnprecisie, alleen gemiddelden per vraag. "Stuur mijn uitslag naar Cor" opent een mail met de scores.
2. **Chat "Vraag het Cor"** rechtsonder op elke pagina: snelle links (groeigesprek, Coffee to Walk, groeiscan, boeken, WhatsApp) en een terugbelformulier dat een mail klaarzet. De slotknop "Cor, bel mij terug!" opent de chat direct op het formulier.
3. **Gesigneerd bestellen** met signeertekst en een live totaal. De bestelknoppen op de boekkaarten zetten het juiste boek alvast aan.
4. **Inkijkexemplaren** van alle drie de boeken als pdf (lokaal, van de huidige site).
5. Mobiele actiebalk: Bel, Groeiscan, Groeigesprek.

`_data/functies.json` beschrijft de drie interactieve functies voor de video.

## Gemaakte keuzes (met alternatief)

- **Reviews:** er is geen Google-bedrijfsprofiel gevonden (ook niet op Trustpilot, Klantenvertellen of Feedback Company). Daarom geen score en geen knop "Plaats een review". In plaats daarvan staan de echte ervaringen van de huidige site (licht ingekort en geredigeerd, niets verzonnen) en de boekrecensies. De knop naast "Lees alle ervaringen" is "Deel je ervaring" (mail). *Alternatief:* zodra er een Google-profiel is, de knop "Plaats een review" met de place_id toevoegen.
- **Coaching en de challenges van 30/60/90 dagen** zijn opgegaan in mentoring, omdat de huidige site zelf op de drie mentoringprogramma's stuurt. *Alternatief:* een eigen pagina "Challenges".
- **Blog:** de Weekly Cor staat op cordegraag.nl; de site toont de drie nieuwste en linkt door. De oude blogarchieven zijn niet overgezet.
- **Webshop:** de WooCommerce-winkel werkt niet op een statische site; bestellen gaat via een ingevulde mail. "Ondernemers zijn net mensen" linkt naar de winkel van Inspiredbycor (zoals nu). *Alternatief:* een eigen bestelsysteem (Mettafel) of Stripe-betaallink, alleen na akkoord.
- **Ondertitel "groei-expert"** in het woordmerk komt van de huidige site.
- **Doorverwijzingen:** `vercel.json` bevat 301's van de oude URL's (coaching, groei-programma's, groeivisie, doelgroep, recensies, workshop-training, boekpagina's, shop, videocast, impact-ondernemers enz.) naar de nieuwe pagina's. Nodig om de Google-posities te houden.

## Beeld

Alle foto's komen van de huidige site (`_bouw/bron/site`, verkleind) en zijn bewerkt in `_bouw/beeld.mjs` (licht, contrast, uitsnede). De hero-muur is verlengd met een vervaagde strook van dezelfde muur en een zachte overgang, zonder AI-beeld. Weekly Cor-thumbnails komen van cordegraag.nl. Geen stockfoto's.

## Draaien en uitrollen

```bash
node _bouw/bouw.mjs     # bouwt alle html, css/style.css, sitemap, robots, vercel.json en og.jpg
node _bouw/beeld.mjs    # alleen nodig als je beeld opnieuw wilt maken (let op: de hero-uitsnede rekent met het origineel van 2560 px breed; de bronmap is verkleind tot 2400 px, dus haal voor de hero eerst het origineel opnieuw op)
node server.js          # lokaal op poort 9161
~/sites-deploy/publiceer.sh companyoptimizer
```

## Keuring en meting

- `keuring.mjs`: 0 fouten. Waarschuwingen: README ontbrak (nu geschreven), de sitemap telt 11 van 12 pagina's (de 404 hoort er niet in), en de accentkleur lijkt op die van 8 eerdere sites (andere branche en plaats; het lichtblauw komt uit het eigen logo).
- Browsermeting met animaties aan op alle pagina's, 1440 en 390 breed: contrast 0 meldingen, geen horizontale scroll, `[data-rev]:not(.in)` leeg.
- Wat blijft staan, met reden:
  - "7 blokken onzichtbaar": het gesloten mobiele menu.
  - Een paar tikdoelen in lopende tekst, zoals een link midden in een alinea.
  - "Sectiepadding 0": de kleine kop van privacy en disclaimer, en de kaart op de contactpagina die tot de rand loopt.
  - Containerbreedte 740/1240/1440: de smalle leeskolom en de kaart van rand tot rand.

## Open punten (eigenaar bevestigen of aanleveren)

1. **Google-bedrijfsprofiel** aanmaken of koppelen. Pas dan kunnen een reviewscore en de knop "Plaats een review" erbij.
2. **Telefoonnummer:** de site gebruikt 06 40 87 77 92. In de privacyverklaring staat 010-840 0572. Welk nummer klopt?
3. **Online strategiesessie:** is het groeigesprek via Calendly gratis? Dan kan dat op de knop.
4. **Logo:** het huidige logo is een klein pixelbestand. Lever een vectorversie (svg) aan.
5. **Bestellen en betalen:** nu via een mail. Wil je een echte bestel- en betaalflow, bijvoorbeeld met een Stripe-link?
6. **Verzendkosten** van de boeken zijn niet bekend en staan als "exclusief eventuele verzendkosten".
7. **Combi Deal € 49,95** (Business Succes + Ondernemers zijn net mensen) staat op de huidige site. Klopt die prijs nog?
8. **Cijfers in de bewijsstrook:** "250+ ondernemers wakker geschud", "50 ondernemers geïnterviewd", "19 afleveringen", "23.000 volgers" komen van de huidige site en LinkedIn. Graag controleren of ze nog actueel zijn.
9. **Privacyverklaring** is letterlijk overgenomen, inclusief de placeholder "neemt [ niet] op basis van geautomatiseerde verwerkingen besluiten". Laat die tekst bijwerken.
10. **Mentor-meeting-foto** van de huidige site is niet gebruikt, omdat hij gegenereerd oogt. De **pasfoto's bij de ervaringen** zijn ook niet gebruikt; de ervaringen tonen initialen. Wil je ze erbij, lever dan rechtenvrije foto's aan.
11. **cordegraag.nl** draait als tweede site voor de Weekly Cor. Willen jullie die blog op termijn op deze site?
12. **Workshopprijzen** (IKIGAI vanaf € 1.077 en € 1.950) komen van de huidige site. Zijn die exclusief btw?
